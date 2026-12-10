"""Split the user's standing-cup photo (reference/cup-original/cup-standing.png, already transparent) into
public/assets/cup/cup-body.webp and cup-lid.webp (600x892, same frame) so the lid can pop off when the cup tips.
The lid's lower edge is an ellipse arc; the hidden top of the cup (walls, rim and coffee) is painted in under the lid.
Run: python3 scripts/cup-cut.py"""
from PIL import Image, ImageDraw
import numpy as np

src = Image.open('reference/cup-original/cup-standing.png').convert('RGBA')
a = np.array(src).astype(np.float32)
H, W = a.shape[:2]
cx, cy, ea, eb = 863, 760, 548, 141            # lid's lower edge
X = np.arange(W)
curve = cy + eb * np.sqrt(np.clip(1 - ((X - cx) / ea) ** 2, 0, 1)) + 3
Y = np.arange(H)[:, None]
edge = np.clip((Y - curve[None, :]) / 2 + 0.5, 0, 1)
lid = a.copy(); lid[..., 3] *= (1 - edge)
body = a.copy(); body[..., 3] *= edge
ra, rb, rcy = 478, 108, 772                    # cup rim, hidden behind the lid skirt
alpha = a[..., 3]
for x in range(cx - ra, cx + ra + 1):
    t = (x - cx) / ra; top = rcy - rb * np.sqrt(max(0, 1 - t * t))
    y0 = int(curve[x]) + 8
    if alpha[y0, x] < 200: continue
    for y in range(int(top), y0):
        body[y, x] = a[y0 + (y0 - y) % 6, x]; body[y, x, 3] = 255
bi = Image.fromarray(body.clip(0, 255).astype(np.uint8))
ImageDraw.Draw(bi).ellipse((cx - ra, rcy - rb, cx + ra, rcy + rb), fill=(244, 240, 231, 255))
ia, ib = ra - 22, rb - 12
cof = Image.new('RGBA', bi.size, (0, 0, 0, 0)); cd = ImageDraw.Draw(cof)
for i in range(ib * 2):
    yy = rcy - ib + i; f = i / (ib * 2)
    w = ia * np.sqrt(max(0, 1 - ((yy - rcy) / ib) ** 2))
    cd.line((cx - w, yy, cx + w, yy), fill=(int(48 + 30 * f), int(30 + 18 * f), int(22 + 10 * f), 255))
bi.alpha_composite(cof)
li = Image.fromarray(lid.clip(0, 255).astype(np.uint8))
ys, xs = np.where(alpha > 128); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
OW = 600; OH = round((box[3] - box[1]) * OW / (box[2] - box[0]))
for n, im in (('cup-body', bi), ('cup-lid', li)):
    im.crop(box).resize((OW, OH), Image.LANCZOS).save(f'public/assets/cup/{n}.webp', quality=90, method=6)
