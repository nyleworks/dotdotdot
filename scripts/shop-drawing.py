"""Lift the shop drawing off the cup label in reference/stickers-original/cold-latte.jpg
(the sharpest copy we have), as a black-on-transparent PNG used as a CSS mask in the footer.
Usage: python3 scripts/shop-drawing.py  ->  public/assets/shop.png"""
import numpy as np, pathlib
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
root = pathlib.Path(__file__).resolve().parents[1]
im = Image.open(root / 'reference/stickers-original/cold-latte.jpg').convert('L').crop((640, 1195, 1085, 1500))
S = 3
g = np.asarray(im).astype(np.float32)
bg = ndi.uniform_filter(ndi.grey_closing(g, size=(41, 41)), 31)  # the mustard label without the ink, lit unevenly
ink = np.clip((bg - g - 40) / 45, 0, 1)
m = Image.fromarray((ink * 255).astype(np.uint8)).resize((im.width * S, im.height * S), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
a = np.clip((np.asarray(m).astype(np.float32) / 255 - 0.5) / 0.25, 0, 1)
lab, n = ndi.label(a > 0.5)
sizes = ndi.sum(a > 0.5, lab, range(1, n + 1))
keep = ndi.binary_dilation(np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 60]), iterations=3)
a *= keep
out = Image.fromarray(np.dstack([np.zeros_like(a), np.zeros_like(a), np.zeros_like(a), a * 255]).astype(np.uint8), 'RGBA')
out = out.crop(out.getchannel('A').getbbox())
out.save(root / 'public/assets/shop.png', optimize=True)
print(out.size)
