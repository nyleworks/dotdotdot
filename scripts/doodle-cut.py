"""Lift the white hand-drawn doodles (reference/doodles-original) off their photo backgrounds,
upscale them smoothly and recolour them espresso, so they read on the butter-yellow paper.
Usage: python3 scripts/doodle-cut.py  ->  public/assets/doodles/<name>.png"""
import numpy as np, pathlib
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
root = pathlib.Path(__file__).resolve().parents[1]
INK = (59, 42, 34)  # --espresso
S = 8
for name in ['beans', 'hearts']:
    im = Image.open(root / 'reference/doodles-original' / f'{name}.png').convert('RGB')
    g = np.asarray(im.convert('L')).astype(np.float32)
    sat = np.asarray(im.convert('HSV'))[..., 1].astype(np.float32)
    bg = ndi.median_filter(g, size=15)                    # local background brightness
    lift = np.clip((g - bg - 25) / 60, 0, 1) * (sat < 70)  # white, unsaturated strokes standing out from it
    m = Image.fromarray((lift * 255).astype(np.uint8)).resize((im.width * S, im.height * S), Image.BICUBIC)
    m = m.filter(ImageFilter.GaussianBlur(S * 0.45))
    a = np.asarray(m).astype(np.float32) / 255
    a = np.clip((a - 0.35) / 0.18, 0, 1)                  # crisp, slightly bold edge
    lab, n = ndi.label(a > 0.5)                          # drop specks
    sizes = ndi.sum(a > 0.5, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 0.04 * sizes.max()])
    keep = ndi.binary_dilation(keep, iterations=S)
    a = a * keep
    out = np.zeros((*a.shape, 4), np.uint8); out[..., :3] = INK; out[..., 3] = (a * 255).astype(np.uint8)
    img = Image.fromarray(out, 'RGBA'); img = img.crop(img.getchannel('A').getbbox())
    pad = Image.new('RGBA', (img.width + 2 * S, img.height + 2 * S)); pad.paste(img, (S, S))
    dst = root / 'public/assets/doodles' / f'{name}.png'
    pad.save(dst, optimize=True); print(name, pad.size, dst.stat().st_size)
