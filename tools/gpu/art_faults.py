#!/usr/bin/env python3
"""Fault detectors: measurements of specific ways a picture looks wrong.

Each function answers one question about the pixels and returns a number where **higher is worse**. They are not
aesthetic scores. They exist because the quality metrics in `art_judge.py` are blind to several realistic faults: a
JPEG at quality 55 and a picture that was upscaled from half size both score well on `musiq`, and a warm grade is
preferred by the house palette. A detector has a stated failure mode, a fixed formula, and a bound taken from the
approved paintings, so a fault is "outside the range the house already contains" rather than "below the average".

Everything here is numpy and Pillow: no model, no GPU, milliseconds per frame. That is deliberate. A detector that
needs a GPU cannot run on every frame of every batch.

The bounds are **not** tuned to make a test pass. They are the 99th percentile of each detector over the approved
paintings, so the house defines its own envelope and a frame that leaves it is unusual by the house's own standard.
`art_next.py` records both the bound and the measurement of every holdout defect against it.
"""

import numpy as np
from PIL import Image, ImageFilter

# ---------------------------------------------------------------------------------------------------- pixel helpers

def gray(im):
    a = np.asarray(im.convert("RGB"), dtype=np.float32)
    return (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2])


def _lap(a):
    # A 4-neighbour Laplacian, without scipy.
    return np.abs(4 * a[1:-1, 1:-1] - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:])


def _grad(a):
    gx = np.abs(np.diff(a, axis=1))[:-1, :]
    gy = np.abs(np.diff(a, axis=0))[:, :-1]
    return np.hypot(gx, gy)


# ------------------------------------------------------------------------------------------------------ detectors

def blockiness(im):
    """JPEG blocking: the 8-pixel grid is a step the paint did not ask for.

    Ratio of the mean absolute difference across grid columns (x % 8 == 0) to the mean across all other columns. A
    clean painting is near 1. An 8×8 block boundary is 1.6–3.0 at quality 55.
    """
    a = gray(im)
    if a.shape[1] < 24:
        return 1.0
    dx = np.abs(np.diff(a, axis=1))
    cols = np.arange(dx.shape[1]) % 8 == 7
    on = float(dx[:, cols].mean()) if cols.any() else 1.0
    off = float(dx[:, ~cols].mean()) if (~cols).any() else 1.0
    dy = np.abs(np.diff(a, axis=0))
    rows = np.arange(dy.shape[0]) % 8 == 7
    on += float(dy[rows, :].mean()) if rows.any() else 1.0
    off += float(dy[~rows, :].mean()) if (~rows).any() else 1.0
    return round(on / max(off, 1e-6), 4)


def banding(im):
    """Posterisation and banding: long flat plateaus in an 8-bit histogram.

    Share of pixels that sit in histogram bins holding more than 2 % of the image. A painted sky has smooth gradients;
    a posterised one stacks thousands of pixels on one value.
    """
    a = np.clip(gray(im), 0, 255).astype(np.uint8)
    h = np.bincount(a.ravel(), minlength=256).astype(np.float64) / a.size
    return round(float(h[h > 0.02].sum()), 4)


def noise(im):
    """Sensor and resampling noise, measured only where the paint is flat.

    Median absolute Laplacian in low-gradient blocks, divided by 255. Paint has brush texture, so this is not zero;
    added noise raises it sharply in the flattest areas.
    """
    a = gray(im)
    if a.shape[0] < 16 or a.shape[1] < 16:
        return 0.0
    lap = _lap(a)  # (h-2, w-2)
    grad = _grad(a)[1:, 1:]  # aligned to the Laplacian, one pixel in from every edge
    flat = grad < 6.0
    if not flat.any():
        return 0.0
    return round(float(np.median(lap[flat])) / 255.0, 5)


def halo(im):
    """Oversharpening: a line that goes past the surface it borders.

    An unsharp mask overshoots on both sides of an edge, so a one-pixel line is brighter than everything two or three
    pixels to either side, or darker than both. Paint is crisp without doing that: a brush highlight spreads over several
    pixels, so its neighbours catch up. This counts the share of pixels that beat both of their two-or-three-pixel
    neighbours in both directions, in the bright sense or the dark one.

    The first version of this detector compared a pixel with its immediate neighbours and returned 0 on every image,
    holdout included, so it could never have caught anything; the holds on the crops showed that. This one is measured on
    a synthetic fringe as well as on the approved paintings.
    """
    a = gray(im)

    def ridge(axis):
        # A line is a ridge along the edge and flat across it, so each axis is measured on its own.
        spread = [np.roll(a, k, axis=axis) for k in (-3, -2, 2, 3)]
        hi = np.maximum.reduce(spread)
        lo = np.minimum.reduce(spread)
        return np.maximum(a - hi, lo - a)

    spike = np.maximum(ridge(1), ridge(0))
    # The rolled edges wrap; they are a few columns and would read as spikes, so they are zeroed before the share.
    spike[:, :4] = 0
    spike[:, -4:] = 0
    spike[:4, :] = 0
    spike[-4:, :] = 0
    return round(float((spike >= 8.0).mean()), 4)


def oversharp(im):
    """A sharpening filter pushed until the edges carry contrast the paint does not have.

    Ratio of fine-scale edge energy to the same energy one scale up: mean |Laplacian| of the frame divided by mean
    |Laplacian| of the same frame after a 2-pixel Gaussian blur. The blur removes what a sharpening pass added at the
    fine scale and keeps the edge itself, so a sharpened copy raises the numerator and barely moves the denominator.
    A painting with genuine fine texture raises both, which is why the value is read against the house bound rather
    than against a fixed number.

    It answers a different question from `halo`: halo counts the bright or dark line a filter leaves beside an edge,
    this measures the edge contrast the filter added. A light sharpen can raise this before it leaves a visible ridge.
    """
    a = gray(im)
    if a.shape[0] < 16 or a.shape[1] < 16:
        return 0.0
    fine = float(_lap(a).mean())
    soft = np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)),
                      dtype=np.float32)
    coarse = float(_lap(soft).mean())
    if coarse < 1e-4:  # no edge at any scale: nothing to sharpen, and the ratio would divide by noise
        return 0.0
    return round(fine / coarse, 4)


def clipping(im):
    """Pixels pushed to the ends of the range, where the paint is gone.

    Returns (high, low) shares. A blown lamp is fine; a burnt sky is not.
    """
    a = gray(im)
    return round(float((a >= 250).mean()), 4), round(float((a <= 5).mean()), 4)


def letterbox(im):
    """Near-uniform bars at the edge: the picture was padded, not painted.

    How far a bar reaches in from each edge: rows (or columns) are constant along their length, and the run stops at the
    first row that carries picture. Expressed as a share of the frame's perimeter so a 14-pixel bar on a 200-pixel frame
    is visible as a number.
    """
    a = np.asarray(im.convert("RGB"), dtype=np.float32)
    h, w = a.shape[:2]
    limit = max(2, min(h, w) // 4)

    def run_len(rows):
        n = 0
        for r in rows[:limit]:
            if float(r.reshape(-1).std()) < 3.0:
                n += 1
            else:
                break
        return n

    top = run_len(a[:limit])
    bottom = run_len(a[::-1][:limit])
    left = run_len(a[:, :limit].transpose(1, 0, 2))
    right = run_len(a[:, ::-1][:, :limit].transpose(1, 0, 2))
    return round((top + bottom + left + right) / (2.0 * (h + w)), 4)


def upscale_nearest(im):
    """Block replication: nearest-neighbour enlargement leaves exact duplicates.

    Share of adjacent horizontal pixel pairs that are identical (8-bit, all channels). Real paint is almost never
    exactly equal next to itself; a 2× nearest upscale is half.
    """
    a = np.asarray(im.convert("RGB"), dtype=np.uint8)
    d = np.abs(np.diff(a.astype(np.int16), axis=1)).sum(axis=2)
    return round(float((d == 0).mean()), 4)


def flatness(im):
    """Defocus: almost no fine detail anywhere.

    Median absolute Laplacian over the whole frame, divided by 255.
    """
    a = gray(im)
    if a.shape[0] < 8 or a.shape[1] < 8:
        return 0.0
    return round(float(np.median(_lap(a))) / 255.0, 5)


def corner_energy(im):
    """Visual distraction: edge energy in the corners against the centre.

    A painting puts its subject in the middle band and lets the corners settle. A high ratio means something is
    pulling the eye to an edge, which is where the game draws its caption and controls.
    """
    g = _grad(gray(im))
    h, w = g.shape
    cy, cx = h // 2, w // 2
    mid = g[h // 4 : 3 * h // 4, w // 4 : 3 * w // 4].mean()
    mask = np.ones_like(g, dtype=bool)
    mask[h // 5 : 4 * h // 5, w // 5 : 4 * w // 5] = False
    edge = g[mask].mean() if mask.any() else 0.0
    return round(float(edge / max(float(mid), 1e-6)), 4)


def washout(im):
    """A high-key frame: share of pixels above 0.75 luminance. Bloom and a white sky both raise it.

    This is also the glare measure: a painting with most of its area this bright fights the dark interface it sits in,
    and the eye never settles during a long session.
    """
    a = gray(im) / 255.0
    return round(float((a > 0.75).mean()), 4)


def identical_share(im):
    """Flat, textureless share of the frame: the artificial look of a smoothed render."""
    a = gray(im)
    g = _grad(a)
    return round(float((g < 1.5).mean()), 4)


DETECTORS = {
    "blockiness": blockiness,
    "banding": banding,
    "noise": noise,
    "halo": halo,
    "oversharp": oversharp,
    "letterbox": letterbox,
    "upscaleNearest": upscale_nearest,
    "flatness": flatness,
    "cornerEnergy": corner_energy,
    "identicalShare": identical_share,
    "washout": washout,
}

# Detectors where the fault is "too much"; flatness is "too little" detail and is handled separately.
HIGHER_IS_WORSE = ("blockiness", "banding", "noise", "halo", "oversharp", "letterbox", "upscaleNearest",
                   "cornerEnergy", "identicalShare", "washout")


def measure(path):
    """Every detector on one image, plus the clipping pair. Missing files raise: a silent zero is a false pass."""
    im = Image.open(path)
    out = {name: float(fn(im)) for name, fn in DETECTORS.items()}
    out["clipHigh"], out["clipLow"] = clipping(im)
    return out


def bounds(values_by_detector, q=0.99):
    """The house envelope: the q-quantile of each detector over approved paintings.

    `flatness` is inverted: the fault is *less* detail than the approved set ever shows, so its bound is the low
    quantile. Everything else uses the high one.
    """
    out = {}
    for name, vals in values_by_detector.items():
        v = sorted(x for x in vals if x is not None)
        if not v:
            continue
        if name == "flatness":
            out[name] = round(float(v[max(0, int((1 - q) * (len(v) - 1)))]), 5)
        else:
            out[name] = round(float(v[min(len(v) - 1, int(q * (len(v) - 1)))]), 5)
    return out


def faults(values, bound, margin=1.0):
    """Which bounds a frame is outside, and by how much.

    `margin` above 1 asks for a clear breach rather than a hair over the line, because a bound taken at the 99th
    percentile is passed by one approved painting in a hundred by construction.
    """
    out = {}
    for name, lim in bound.items():
        x = values.get(name)
        if x is None or lim is None:
            continue
        if name == "flatness":
            if x < lim / margin and lim > 0:
                out[name] = {"value": x, "bound": lim, "over": round(float(lim / max(x, 1e-9)), 2), "direction": "low"}
        elif x > lim * margin:
            out[name] = {"value": x, "bound": lim, "over": round(float(x / max(lim, 1e-9)), 2), "direction": "high"}
    return out
