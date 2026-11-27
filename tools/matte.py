# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Pull a clean alpha matte from a clip shot on black (or any flat key colour) into WebP frames with alpha.

  uv run tools/matte.py <frames_in_dir> <out_dir> [--key 000000] [--lo 0.05] [--hi 0.30] [--q 76]

A plain colour key punches holes wherever the subject's own shadows get close to the key colour (the dark side of
a lemon on black). So the matte is built from two parts:
  body  : pixels clearly away from the key, closed and hole-filled, small specks dropped, edge feathered 1.5 px;
  wisps : a soft ramp on the distance from the key (bubbles, splashes, hair) so they stay half-transparent.
alpha = max(body, wisps). Colours are un-premultiplied (rgb / alpha), which removes the dark fringe a black
background leaves on semi-transparent edges. For an AI clip on magenta pass --key ff00ff.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

args = sys.argv[1:]
src, out = Path(args[0]), Path(args[1])
opt = {a: args[i + 1] for i, a in enumerate(args) if a.startswith("--")}
key = np.array([int(opt.get("--key", "000000")[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
lo, hi, q = float(opt.get("--lo", 0.05)), float(opt.get("--hi", 0.30)), int(opt.get("--q", 76))
out.mkdir(parents=True, exist_ok=True)

files = sorted(src.glob("*.png"))
for f in files:
    rgb = np.asarray(Image.open(f).convert("RGB"), float) / 255
    dist = np.sqrt(((rgb - key) ** 2).sum(-1)) / np.sqrt(3)          # 0 at the key colour, 1 at its opposite
    wisps = np.clip((dist - lo) / (hi - lo), 0, 1)
    if "--body" in opt:   # body picked by hue: e.g. --body yellow (fruit), skips grey bubbles and splashes
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        solid = (r > 0.16) & (r - b > 0.10) & (g - b > 0.04)
    else:
        solid = dist > lo * 1.6
    solid = ndi.binary_opening(solid, structure=np.ones((3, 3)), iterations=1)
    solid = ndi.binary_closing(solid, structure=np.ones((3, 3)), iterations=4)
    solid = ndi.binary_fill_holes(solid)
    lab, n = ndi.label(solid)
    if n:
        sizes = ndi.sum(solid, lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.flatnonzero(sizes > 0.012 * solid.size))
    else:
        keep = solid
    body = ndi.gaussian_filter(keep.astype(float), 1.5)
    a = np.maximum(body, wisps)
    col = np.clip((rgb - key * (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0, 1)   # un-premultiply
    img = np.dstack([col, a]) * 255
    Image.fromarray(img.round().astype(np.uint8), "RGBA").save(out / (f.stem + ".webp"), quality=q, method=6, exact=False)
print(len(files), "frames ->", out)
