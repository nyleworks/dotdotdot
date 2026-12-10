import numpy as np, cv2, sys
from PIL import Image
from scipy import ndimage as ndi
B='/mnt/project-files/dotdotdot/public/assets/buns/'
for slug in ['croissant','chocolate-salt-roll','milk-bun','nori-bun','pain-au-chocolat','salt-bread-anko-butter','sausage-cheese-bun']:
    src=B+slug+('/stage-1.webp' if slug=='croissant' else '/whole.avif')
    im=np.array(Image.open(src).convert('RGBA')).astype(np.float32)
    a=im[...,3]
    obj=a>215
    obj=ndi.binary_opening(obj,iterations=2)
    lab,n=ndi.label(obj); sz=ndi.sum(obj,lab,range(1,n+1))
    obj=np.isin(lab,1+np.where(sz>0.05*sz.max())[0])
    obj=ndi.binary_fill_holes(obj)
    # soft edge: keep the original alpha within a 2px band around the object
    band=cv2.dilate(obj.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)
    soft=cv2.GaussianBlur(obj.astype(np.float32),(0,0),1.2)
    na=np.where(obj,a,np.where(band,np.minimum(a,soft*255),0))
    im[...,3]=na
    Image.fromarray(im.clip(0,255).astype(np.uint8)).save(f'/home/user/clean/{slug}.webp',quality=86,method=6)
    print(slug,n)
