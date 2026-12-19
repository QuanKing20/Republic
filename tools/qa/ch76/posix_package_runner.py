"""Run an unmodified historical package.py with POSIX path ordering on every host.

The pinned CH71/CH73 packagers sort Path objects directly. pathlib sorts WindowsPath case-insensitively while
PosixPath sorts case-sensitively, so the same tree produces a different ZIP entry order (and checksum line order)
on Windows. This wrapper keeps the pinned builder bytes untouched and supplies the canonical POSIX relative-path
ordering so Windows and Linux produce byte-identical historical packages. Usage:
  python tools/qa/ch76/posix_package_runner.py tools/qa/ch71/package.py
"""
import builtins
import pathlib
import runpy
import sys

if len(sys.argv) < 2:
    raise SystemExit("usage: posix_package_runner.py <package.py>")
target = sys.argv[1]
sys.argv = [target] + sys.argv[2:]
_original_sorted = builtins.sorted


def _posix_sorted(iterable, *args, **kwargs):
    items = list(iterable)
    if not args and not kwargs and items and all(isinstance(x, pathlib.PurePath) for x in items):
        return _original_sorted(items, key=lambda p: p.as_posix())
    return _original_sorted(items, *args, **kwargs)


builtins.sorted = _posix_sorted
runpy.run_path(target, run_name="__main__")
