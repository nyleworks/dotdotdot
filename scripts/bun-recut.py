"""Re-cut a hero bun at full photo resolution, keeping the old (Vision) silhouette and placement.
old clean.webp alpha -> aligned onto the original photo -> narrow trimap -> closed-form matting +
foreground estimation (removes the white fringe) -> back onto the same 960x768 canvas."""
import sys, numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
from pymatting import estimate_alpha_cf, estimate_foreground_ml
P='/mnt/project-files/dotdotdot/'
name, slug = sys.argv[1], sys.argv[2]
img = np.array(Image.open(f'{P}reference/buns-original/{name}.jpg').convert('RGB'))
H, W = img.shape[:2]
oldc = np.array(Image.open(f'{P}public/assets/buns/{slug}/clean.webp').convert('RGBA'))
oa = oldc[..., 3].astype(np.float32) / 255
CW, CH = oa.shape[1], oa.shape[0]

# rough subject mask in the photo (saturated or dark = bun), for the first guess of scale/offset
hsv = cv2.cvtColor(img, cv2.COLOR_RGB2HSV)
rough = ((hsv[..., 1] > 60) | (hsv[..., 2] < 90)).astype(np.uint8)
rough = cv2.morphologyEx(rough, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(rough)
rough = ndi.binary_fill_holes(lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
rx, ry, rw, rh = cv2.boundingRect(rough)
rough[ry + int(rh * 0.62):] = 0  # the photo's floor shadow hugs the bottom: score on the upper part only
ox, oy, ow, ohh = cv2.boundingRect((oa > 0.5).astype(np.uint8))
best = None
for s in np.linspace(rw / ow * 0.94, rw / ow * 1.06, 25):   # photo px per canvas px
    m = cv2.resize(oa, None, fx=s, fy=s, interpolation=cv2.INTER_LINEAR)
    tx0, ty0 = rx - ox * s, ry - oy * s
    for dx in range(-24, 25, 4):
        for dy in range(-24, 25, 4):
            tx, ty = int(round(tx0 + dx)), int(round(ty0 + dy))
            canvas = np.zeros((H, W), np.float32)
            x0, y0 = max(0, tx), max(0, ty); x1, y1 = min(W, tx + m.shape[1]), min(H, ty + m.shape[0])
            canvas[y0:y1, x0:x1] = m[y0 - ty:y1 - ty, x0 - tx:x1 - tx]
            canvas[ry + int(rh * 0.62):] = 0
            # score: agreement on the bun's top/left/right (the photo's shadow only spoils the bottom)
            iou = (np.minimum(canvas, rough).sum()) / (np.maximum(canvas, rough).sum() + 1)
            if best is None or iou > best[0]: best = (iou, s, tx, ty)
iou, s, tx, ty = best
# fine shift search at 1px
for _ in range(2):
    m = cv2.resize(oa, None, fx=s, fy=s, interpolation=cv2.INTER_LINEAR)
    base = best
    for dx in range(-4, 5):
        for dy in range(-4, 5):
            ttx, tty = base[2] + dx, base[3] + dy
            canvas = np.zeros((H, W), np.float32)
            x0, y0 = max(0, ttx), max(0, tty); x1, y1 = min(W, ttx + m.shape[1]), min(H, tty + m.shape[0])
            canvas[y0:y1, x0:x1] = m[y0 - tty:y1 - tty, x0 - ttx:x1 - ttx]
            canvas[ry + int(rh * 0.62):] = 0
            iou = (np.minimum(canvas, rough).sum()) / (np.maximum(canvas, rough).sum() + 1)
            if iou > best[0]: best = (iou, s, ttx, tty)
iou, s, tx, ty = best
print(name, 'align iou', round(iou, 3), 'scale', round(s, 4), tx, ty)

# old silhouette in photo coordinates
m = cv2.resize(oa, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
M = np.zeros((H, W), np.float32)
x0, y0 = max(0, tx), max(0, ty); x1, y1 = min(W, tx + m.shape[1]), min(H, ty + m.shape[0])
M[y0:y1, x0:x1] = m[y0 - ty:y1 - ty, x0 - tx:x1 - tx]
M = (M > 0.5).astype(np.uint8)
band = max(3, int(round(2.5 * s)))
fg = cv2.erode(M, np.ones((2 * band + 1,) * 2, np.uint8))
bgm = 1 - cv2.dilate(M, np.ones((2 * band + 1,) * 2, np.uint8))
tri = np.where(fg > 0, 1.0, np.where(bgm > 0, 0.0, 0.5))
bx, by, bw, bh = cv2.boundingRect(M); p = 20
cx0, cy0, cx1, cy1 = max(0, bx - p), max(0, by - p), min(W, bx + bw + p), min(H, by + bh + p)
im = img[cy0:cy1, cx0:cx1] / 255.0
A = np.clip(estimate_alpha_cf(im, tri[cy0:cy1, cx0:cx1]), 0, 1)
# never let the matte grow past the old silhouette's outer band (keeps the photo's floor shadow out)
A *= cv2.GaussianBlur(cv2.dilate(M, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.0)[cy0:cy1, cx0:cx1]
# the photo's grey floor shadow can sneak in under the bun: drop neutral grey pixels in the bottom third
chsv = cv2.cvtColor(img[cy0:cy1, cx0:cx1], cv2.COLOR_RGB2HSV)
cs, cv = chsv[..., 1] / 255.0, chsv[..., 2] / 255.0
rows = np.arange(cy1 - cy0)[:, None]
grey = (cs < 0.2) & (cv > 0.3) & (cv < 0.93) & (rows > (by - cy0) + bh * 0.7)
grey = cv2.morphologyEx(grey.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
A *= 1 - cv2.GaussianBlur(grey.astype(np.float32), (0, 0), 0.8)
# keep only the bun itself (no loose crumbs)
n, lab, st, _ = cv2.connectedComponentsWithStats((A > 0.3).astype(np.uint8))
keep = np.zeros_like(A)
big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
keep[lab == big] = 1
keep = cv2.GaussianBlur(cv2.dilate(keep, np.ones((5, 5), np.uint8)), (0, 0), 1.0)
A *= np.clip(keep, 0, 1)
F = np.clip(estimate_foreground_ml(im, A), 0, 1)

# back onto the canvas: same scale and offset as the old cut
full = np.zeros((H, W, 4), np.float32)
full[cy0:cy1, cx0:cx1, :3] = F * A[..., None]; full[cy0:cy1, cx0:cx1, 3] = A   # premultiplied
# canvas pixel (u,v) <- photo (tx + u*s, ty + v*s)
Mx = np.float32([[s, 0, tx], [0, s, ty]])
inv = cv2.invertAffineTransform(Mx)
blur = cv2.GaussianBlur(full, (0, 0), max(0.01, 0.42 * s))   # anti-alias before shrinking
out = cv2.warpAffine(blur, inv, (CW, CH), flags=cv2.INTER_LINEAR, borderValue=0)
a = np.clip(out[..., 3], 0, 1)
rgb = np.where(a[..., None] > 1e-4, out[..., :3] / np.maximum(a[..., None], 1e-4), 0)
clean = np.dstack([np.clip(rgb, 0, 1) * 255, a * 255]).round().astype(np.uint8)
Image.fromarray(clean).save(f'/home/user/cut/out/{slug}-clean.png')

# whole = soft floor shadow (same recipe as scripts/cutout.swift) + the bun
ys, xs = np.where(a > 0.02)
bwc = xs.max() - xs.min() + 1
sw, sh = bwc * 0.78, max(bwc * 0.07, 18)
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
cyE = CH * 0.84 - 0.45 * sh + sh / 2
ell = (((xx - CW / 2) / (sw / 2)) ** 2 + ((yy - cyE) / (sh / 2)) ** 2 <= 1).astype(np.float32)
sa = cv2.GaussianBlur(ell, (0, 0), 14) * 0.42
sh_rgb = np.array([59, 42, 34], np.float32) / 255
outa = a + sa * (1 - a)
outrgb = (rgb * a[..., None] + sh_rgb * (sa * (1 - a))[..., None]) / np.maximum(outa[..., None], 1e-4)
whole = np.dstack([np.clip(outrgb, 0, 1) * 255, outa * 255]).round().astype(np.uint8)
Image.fromarray(whole).save(f'/home/user/cut/out/{slug}-whole.png')
