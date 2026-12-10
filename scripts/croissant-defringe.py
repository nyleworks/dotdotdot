"""Cleaner edges for the croissant's keyed video frames (stage-1, open, clean, seq sheets), applied identically
to all of them so the see-inside hand-off stays seamless: smooths stair-stepped alpha, chokes the edge a touch,
and replaces the light fringe colour on edge pixels with the croissant's own colour from just inside."""
import sys, numpy as np, cv2
from PIL import Image
def refine(rgba):
    a = rgba[..., 3].astype(np.float32) / 255; rgb = rgba[..., :3].astype(np.float32)
    obj = (a > 0.85).astype(np.uint8)
    zone = cv2.dilate(obj, np.ones((7, 7), np.uint8)).astype(bool)          # the croissant's edge, not its floor shadow
    sm = cv2.GaussianBlur(a, (0, 0), 0.8)
    edge_a = np.clip((sm - 0.55) * 1.7 + 0.5, 0, 1)
    shadow = np.minimum(a, 0.6)                      # the soft floor shadow stays exactly as it was
    a2 = np.where(zone, np.maximum(edge_a, shadow), a)
    inner = (a > 0.97).astype(np.float32)
    k = 2.2
    fill = cv2.GaussianBlur(rgb * inner[..., None], (0, 0), k) / np.maximum(cv2.GaussianBlur(inner, (0, 0), k)[..., None], 1e-4)
    edge = zone & (a <= 0.97) & (edge_a >= shadow)
    lighter = rgb.mean(-1) > fill.mean(-1)               # only a light fringe gets replaced; dark shadow-side edges stay
    rgb2 = np.where((edge & lighter)[..., None], fill, rgb)
    return np.dstack([np.clip(rgb2, 0, 255), a2 * 255]).round().astype(np.uint8)
for src, dst in zip(sys.argv[1::2], sys.argv[2::2]):
    im = np.array(Image.open(src).convert('RGBA'))
    Image.fromarray(refine(im)).save(dst, quality=90, method=6) if dst.endswith('.webp') else Image.fromarray(refine(im)).save(dst)
