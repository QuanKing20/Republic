"""Rough 'composition sketch' used as the starting image for image-to-image generation, so every portrait gets the same framing and the same dark navy
backdrop by construction: a navy gradient, a head-sized ellipse in the canonical position, a neck and dark shoulders. The model repaints all of it
(strength about .8) but keeps the layout and the colour scheme. Usage: from layout import sketch; sketch(skin_rgb, hair_rgb, suit_rgb) -> PIL image 448x576"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 448, 576
SKIN = {0: (232, 190, 160), 1: (222, 178, 146), 2: (205, 158, 120), 3: (186, 135, 98), 4: (160, 110, 76), 5: (128, 86, 58), 6: (100, 66, 45), 7: (80, 52, 36)}
HAIR = {"black": (28, 24, 24), "brown": (86, 56, 38), "red": (130, 66, 40), "blond": (170, 140, 90), "grey": (190, 190, 190)}
def sketch(sk, hc, g, suit=(30, 34, 46), blur=5):
    y = np.linspace(0, 1, H)[:, None, None]; x = np.linspace(-1, 1, W)[None, :, None]
    top = np.array([52, 72, 112], np.float32); bot = np.array([16, 26, 46], np.float32)
    bg = ((top * (1 - y) + bot * y) * (1 - .35 * x * x)).astype(np.uint8)
    im = Image.fromarray(np.broadcast_to(bg, (H, W, 3)).copy()); d = ImageDraw.Draw(im)
    cx = W // 2; skin = SKIN[sk]; hair = HAIR[hc]
    d.polygon([(cx - 205, H), (cx - 190, int(H * .76)), (cx - 95, int(H * .66)), (cx + 95, int(H * .66)), (cx + 190, int(H * .76)), (cx + 205, H)], fill=suit)   # shoulders
    d.polygon([(cx - 60, int(H * .66)), (cx, int(H * .80)), (cx + 60, int(H * .66))], fill=(236, 236, 240))                                                          # shirt
    d.rectangle([cx - 38, int(H * .52), cx + 38, int(H * .68)], fill=skin)                                                                                          # neck
    hw, hh, hy = (100, 135, int(H * .39)) if g == 2 else (94, 132, int(H * .39))
    d.ellipse([cx - hw - 8, hy - hh - 26, cx + hw + 8, hy + hh // 2], fill=hair)                                                                                      # hair mass
    d.ellipse([cx - hw, hy - hh + 10, cx + hw, hy + hh], fill=skin)                                                                                                 # face
    im = im.filter(ImageFilter.GaussianBlur(blur))
    n = np.random.default_rng(7).normal(0, 9, (H, W, 1))   # fine grain, so the model paints texture instead of copying flat colour
    return Image.fromarray(np.clip(np.asarray(im).astype(np.float32) + n, 0, 255).astype(np.uint8))
if __name__ == "__main__":
    sketch(2, "brown", 2).save("/tmp/sd/sketch_test.png")
