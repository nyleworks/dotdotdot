"""Make the 480 and 720 px wide copies of each bun picture (whole, clean, croissant stage-1) used in srcset,
plus 240 px copies of the menu thumbnails (whole and croissant stage-1; the menu shows them about 80 px wide).
Run from the project root after changing any bun picture:  python3 scripts/bun-sizes.py"""
import glob
from PIL import Image

files = glob.glob('public/assets/buns/*/whole.webp') + glob.glob('public/assets/buns/*/clean.webp') + ['public/assets/buns/croissant/stage-1.webp']
for f in files:
    im = Image.open(f)
    for w in (480, 720) + ((240,) if 'clean' not in f else ()):
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f.replace('.webp', f'-{w}.webp'), 'WEBP', quality=82, method=6)
    print('sized', f)
