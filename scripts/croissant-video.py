"""Croissant see-inside from the user's video (reference/croissant-original/croissant-split.mp4).
1. ffmpeg -i reference/croissant-original/croissant-split.mp4 -vsync 0 f/%03d.png   (1280x720, 24 fps, 240 frames)
2. key_parts(): white backdrop out (Lab chroma > 22 = croissant; a polynomial backdrop plate gives the shadow as darkening).
   shadow(): soft ramp, blurred (filled under crumbs), then averaged over 5 video frames so it does not flicker.
3. build: frames 56..164 every 2nd (55), scaled 0.8 and moved (-39, 73) onto the 960x768 bun canvas;
   stage-1.webp = first frame, open.webp = last frame, seq-N.webp = 0.75-size frames, 4x5 per sheet.
NOTE: the live assets were made with the earlier key (plain per-frame shadow, a_sh=(dark-0.035)*1.7 with falloff);
the smoothed/averaged shadow below was tried and the user preferred the earlier look.
Then scripts/bun-clean.py makes clean.webp from stage-1.webp.
"""
# ===== key.py =====
import numpy as np, cv2, sys
from PIL import Image
from scipy import ndimage as ndi
def plate_fit(img, bgmask, deg=3):
    h,w=bgmask.shape; s=8
    ys,xs=np.nonzero(bgmask[::s,::s]); ys=ys*s; xs=xs*s
    X=xs/w*2-1; Y=ys/h*2-1
    terms=lambda X,Y:[X**i*Y**j for i in range(deg+1) for j in range(deg+1-i)]
    A=np.stack(terms(X,Y),1)
    gy,gx=np.mgrid[0:h,0:w]; GX=gx/w*2-1; GY=gy/h*2-1
    G=np.stack([t.ravel() for t in terms(GX,GY)],1)
    out=np.zeros((h,w,3),np.float32)
    for c in range(3):
        coef,*_=np.linalg.lstsq(A,img[ys,xs,c],rcond=None)
        out[...,c]=(G@coef).reshape(h,w)
    return out
CH=22
def key_parts(path):
    im=np.array(Image.open(path).convert('RGB')).astype(np.float32)
    lab=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_RGB2LAB).astype(np.float32)
    ch=np.hypot(lab[...,1]-128,lab[...,2]-128)
    L=lab[...,0]
    core=ch>CH
    core=ndi.binary_opening(core,iterations=1)
    lab_,n=ndi.label(core); sz=ndi.sum(core,lab_,range(1,n+1))
    keep=np.isin(lab_,1+np.where(sz>=10)[0])
    big=np.isin(lab_,1+np.where(sz>=3000)[0])
    bigf=ndi.binary_fill_holes(ndi.binary_closing(big,iterations=3))
    obj=bigf|keep
    d=ndi.distance_transform_edt(~obj)
    plate=plate_fit(im,d>90)
    # object alpha: soft chroma ramp near the edge, solid inside
    a_obj=np.clip((ch-(CH-8))/8,0,1)
    a_obj=np.where(ndi.binary_erosion(obj,iterations=1),1,a_obj)
    a_obj=np.where(d<1.5,a_obj,0)
    a_obj=cv2.GaussianBlur(a_obj.astype(np.float32),(0,0),0.6)
    # shadow: darkening against the plate, outside the object (smoothed later, see shadow())
    pl=cv2.cvtColor(plate.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2LAB)[...,0].astype(np.float32)
    dark=np.clip(1-L/np.maximum(pl,1),0,1)
    ao=np.maximum(a_obj,1e-3)[...,None]
    col=(im-(1-a_obj[...,None])*plate)/ao
    return col, a_obj, dark, d
def shadow(dark, a_obj, d):
    t=np.clip((dark-0.015)/0.075,0,1); s=t*t*(3-2*t)*0.58
    valid=(cv2.dilate((a_obj>0.05).astype(np.uint8),np.ones((5,5),np.uint8))==0).astype(np.float32)
    num=cv2.GaussianBlur(s*valid,(0,0),5); den=cv2.GaussianBlur(valid,(0,0),5)
    s=num/np.maximum(den,1e-3)
    return s*np.clip(1-(d-40)/100,0,1)
def compose(col, a_obj, sh):
    a=np.maximum(a_obj,sh*(1-a_obj))
    c=np.where((a_obj>0.02)[...,None],col,np.array([52,38,28],np.float32))
    return np.dstack([c.clip(0,255),a*255]).astype(np.uint8)
def key(path):
    col,a_obj,dark,d=key_parts(path)
    return compose(col,a_obj,shadow(dark,a_obj,d))
if __name__=='__main__':
    for p in sys.argv[1:]:
        out=key(p)
        Image.fromarray(out).save(p.replace('.png','.k.png'))

# ===== build.py =====
# import numpy as np, cv2, sys
# sys.path.insert(0,'/home/user/vid/scr')
# from key import key_parts, shadow, compose
# from PIL import Image
# OUT='/home/user/vid/out'; import os; os.makedirs(OUT,exist_ok=True)
# S=0.8; TX=-39; TY=73
# M=np.float32([[S,0,TX],[0,S,TY]])
# def place(rgba, scale=1.0):
#     a=rgba[...,3:4].astype(np.float32)/255
#     pre=np.dstack([rgba[...,:3]*a, a*255]).astype(np.float32)
#     m=M*scale
#     w=cv2.warpAffine(pre,m,(int(960*scale),int(768*scale)),flags=cv2.INTER_AREA if scale<1 else cv2.INTER_LINEAR,borderValue=0)
#     al=w[...,3:4]/255
#     rgb=np.where(al>1e-3,w[...,:3]/np.maximum(al,1e-3),0)
#     return np.dstack([rgb,w[...,3:4]]).clip(0,255).astype(np.uint8)
# FR=list(range(56,165,2))
# print(len(FR),'frames')
# cache={}
# def parts(n):
#     if n not in cache: cache[n]=key_parts(f'/home/user/vid/f/{n:03d}.png')
#     return cache[n]
# def frame(n):
#     # the shadow is averaged over neighbouring video frames so it doesn't boil; the croissant itself isn't
#     col,a_obj,dark,d=parts(n)
#     shs=[]
#     for m in (n-2,n-1,n,n+1,n+2):
#         c2,a2,k2,d2=parts(m); shs.append(shadow(k2,a2,d2))
#     for m in list(cache):
#         if m<n-2: del cache[m]
#     return compose(col,a_obj,np.mean(shs,0))
# Image.fromarray(place(frame(FR[0]))).save(f'{OUT}/stage-1.webp',quality=90,alpha_quality=100,method=6)
# SC=0.75; X0,Y0,X1,Y1=[int(v*SC) for v in (24,56,936,656)]
# fw,fh=X1-X0,Y1-Y0; cols,rows=4,5; per=cols*rows
# sheets=[]
# for i,n in enumerate(FR):
#     k=frame(n)
#     if n==FR[-1]: Image.fromarray(place(k)).save(f'{OUT}/open.webp',quality=90,alpha_quality=100,method=6)
#     fr=place(k,SC)[Y0:Y1,X0:X1]
#     if i%per==0: sheets.append(np.zeros((fh*rows,fw*cols,4),np.uint8))
#     j=i%per; sheets[-1][(j//cols)*fh:(j//cols+1)*fh,(j%cols)*fw:(j%cols+1)*fw]=fr
# for k,sh in enumerate(sheets):
#     Image.fromarray(sh).save(f'{OUT}/seq-{k}.webp',quality=86,alpha_quality=100,method=6)
# print('frame',fw,fh,'offset',X0,Y0,'sheets',len(sheets),'cols',cols,'rows',rows)
