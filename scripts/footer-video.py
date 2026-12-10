# Footer footage: reference/footer-original/spill.mp4 -> public/assets/footer/spill.mp4 (burned-in footer text painted out,
# so the real, clickable footer text sits on top) + spill-end.webp (last frame, for reduced motion).
# 1. ffmpeg -i reference/footer-original/spill.mp4 -vsync 0 f/%03d.png
# 2. mask = pixels bright (>95) in both the first and last frame inside x 480-800, y 370-615, dilated
# 3. this script (Telea inpaint + soft blur on the patch) -> g/*.png
# 4. ffmpeg -framerate 24 -i g/%03d.png -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart -an spill.mp4
import numpy as np, cv2, glob
mask=cv2.imread('mask.png',0)
mask=cv2.dilate(mask,np.ones((3,3),np.uint8))
for f in sorted(glob.glob('f/*.png')):
    im=cv2.imread(f)
    out=cv2.inpaint(im,mask,7,cv2.INPAINT_TELEA)
    # soften the patch so it doesn't read as a smear
    bl=cv2.GaussianBlur(out,(0,0),3)
    soft=cv2.GaussianBlur(mask.astype(np.float32)/255,(0,0),4)[...,None]
    out=(out*(1-soft*0.7)+bl*(soft*0.7)).astype(np.uint8)
    cv2.imwrite(f.replace('f/','g/'),out)
