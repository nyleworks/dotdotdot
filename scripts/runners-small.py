"""Make the phone-sized runner strips (160 px a frame instead of 286) used by src/runners.js below 768 px.
Run from the project root after changing a runner strip:  python3 scripts/runners-small.py"""
from PIL import Image

FRAMES, FRAME_W = 30, 160
for i in (1, 2, 3):
    f = f'public/assets/runners/runner-{i}-run.webp'
    im = Image.open(f)
    h = round(im.height * FRAME_W / (im.width // FRAMES))
    im.resize((FRAMES * FRAME_W, h), Image.LANCZOS).save(f.replace('.webp', '-sm.webp'), 'WEBP', quality=70, method=6, alpha_quality=80)
    print('made', f.replace('.webp', '-sm.webp'))
