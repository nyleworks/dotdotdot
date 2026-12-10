"""How far (as % of the bun's height) each bun must ride above its seat so its whole underside clears the box
front's top edge; the result goes into main.css as --lift per bun. Run: python3 scripts/bun-lift.py"""
from PIL import Image
import numpy as np
f = np.array(Image.open('public/assets/box/box-front.webp'))[..., 3] > 128
H, W = f.shape
rim = np.array([np.argmax(f[:, x]) if f[:, x].any() else H for x in range(W)])
slot_top, sw, sl = 0.44 * H, 0.72 * W, 0.15 * W   # .box__slot in main.css
sh = sw * 0.8
for s, seat in [('milk-bun', 0), ('salt-bread-anko-butter', 0), ('croissant', 0.04), ('pain-au-chocolat', 0),
                ('sausage-cheese-bun', 0), ('nori-bun', 0), ('chocolate-salt-roll', 0)]:
    c = np.array(Image.open(f'public/assets/buns/{s}/clean.webp'))[..., 3] > 128
    need = 0
    for x in range(0, c.shape[1], 4):
        ys = np.where(c[:, x])[0]
        if len(ys):
            need = max(need, slot_top + (ys.max() / c.shape[0] + seat) * sh - rim[min(W - 1, int(sl + x / c.shape[1] * sw))])
    print(f'{s}: --lift {np.ceil((need + 8) / sh * 100):.0f}%')
