"""Cut the two sticker images (reference/stickers-original) off their white background.
The sticker body (photo + its coloured outline) is the largest non-white shape, filled solid;
the hand-lettered text keeps its own soft edges, and the white inside letters turns transparent.
Usage: python3 scripts/sticker-cut.py  ->  public/assets/stickers/<name>.webp"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import pathlib
root = pathlib.Path(__file__).resolve().parents[1]
for name in ['sesame-shiopan', 'grapefruit-espresso', 'cold-latte', 'warm-shiopan']:
    im = np.asarray(Image.open(root / 'reference/stickers-original' / f'{name}.jpg').convert('RGB')).astype(np.float32)
    dist = (255 - im).max(axis=2)                      # how far from white
    solid = dist > 22
    lab, n = ndi.label(solid)
    sizes = ndi.sum(solid, lab, range(1, n + 1))
    body = lab == (1 + int(np.argmax(sizes)))
    body = ndi.binary_fill_holes(ndi.binary_closing(body, iterations=3))
    soft = np.clip((dist - 10) / 40, 0, 1)             # anti-aliased edges for text and the outline's rim
    inner = ndi.binary_erosion(body, iterations=2)
    alpha = np.where(inner, 1.0, soft)
    # un-premultiply against white so the soft edges don't keep a white fringe
    a = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((im - 255 * (1 - a)) / a, 0, 255)
    rgb = np.where(alpha[..., None] > 0.999, im, rgb)
    out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
    out = out.crop(out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    out.thumbnail((900, 900), Image.LANCZOS)
    dst = root / 'public/assets/stickers' / f'{name}.webp'
    out.save(dst, 'WEBP', quality=88, method=6)
    print(name, out.size, dst.stat().st_size)
