"""Split public/assets/logo.png into its three hand-drawn o's and the 'dotdotdot' word, each on the
full logo canvas (so the pieces stack exactly), for the hopping o's in the hero logo.
Usage: python3 scripts/logo-split.py  ->  public/assets/logo-o1.png, -o2, -o3, logo-word.png"""
import numpy as np, pathlib
from PIL import Image
from scipy import ndimage as ndi
root = pathlib.Path(__file__).resolve().parents[1]
im = np.asarray(Image.open(root / 'public/assets/logo.png').convert('RGBA'))
a = im[..., 3]
lab, n = ndi.label(a > 0, structure=np.ones((3, 3)))
objs = ndi.find_objects(lab)
top = [(sl[1].start, i + 1) for i, sl in enumerate(objs) if sl[0].stop < 160 and (lab[sl] == i + 1).sum() > 500]
top.sort()
assert len(top) == 3, top
def save(mask, name):
    out = im.copy(); out[..., 3] = np.where(mask, a, 0)
    Image.fromarray(out, 'RGBA').save(root / 'public/assets' / name, optimize=True)
os_ = np.zeros_like(a, bool)
for k, (_, lid) in enumerate(top, 1):
    m = ndi.binary_dilation(lab == lid, iterations=2) & (a > 0)
    os_ |= m
    save(m, f'logo-o{k}.png')
save((a > 0) & ~os_, 'logo-word.png')
print('ok', [t[0] for t in top])
