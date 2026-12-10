# Cuts the three runners out of reference/runners-original/runners.png (two passes, run from the repo root:
#   python3 scripts/runners.py). Needs numpy, scipy, Pillow. Polygons split the overlapping figures;
# scripts/runners-repairs.json redraws the few strokes hidden behind another runner.
import numpy as np, sys, json
from PIL import Image, ImageDraw
from scipy import ndimage as nd
src=np.asarray(Image.open('reference/runners-original/runners.png').convert('RGB')).astype(float)
H,W,_=src.shape
Y=src@[.299,.587,.114]
inkc=np.array([92,61,32])
a=np.clip((205-Y)/(205-75),0,1)
def poly(ps):
    m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    for p in ps: d.polygon(p,fill=255)
    return np.asarray(m)>0
def rect(*bs): return poly([[(b[0],b[1]),(b[2],b[1]),(b[2],b[3]),(b[0],b[3])] for b in bs])
a[rect((0,0,W,229),(535,228,602,254),(160,316,266,380),(618,508,684,544))]=0
Wp=[(170,237),(358,237),(358,292),(437,292),(437,320),(434.5,360),(432,395),(426,406),(412,413),(395,416),(345,416),(345,512),(425,512),(425,552),(170,552)]
Rp=[(600,237),(773,237),(773,552),(600,552),(590,505),(548,505),(540,500),(515,490),(515,455),(540,445),(585,440),(585,308),(600,300)]
Mshoe=rect((312,452,336,508))
woman=poly([Wp])
right=poly([Rp])
middle=~woman&~right&rect((300,237,610,556))
# zones where thick fill and thin lines cross: woman's leg vs middle's thigh; cup corner vs shorts
dark=a>0.5
def thick(z,r):
    st=nd.generate_binary_structure(2,1)
    t=nd.binary_opening(dark&z,structure=st,iterations=r)
    return nd.binary_dilation(t,structure=st,iterations=1)&z
Z1=rect((305,416,400,512))
from scipy.signal import medfilt
e=np.zeros(H)
for y in range(416,512):
    x=330 if y<452 else 341
    while x<399 and a[y,x]<=0.3: x+=1
    while x<399 and a[y,x]>0.3: x+=1
    e[y]=x
es=medfilt(e[416:512],15); es=medfilt(es,7)
leg=np.zeros_like(woman)
for i,y in enumerate(range(416,512)):
    r=int(round(es[i])); l=r-2
    while l>305 and a[y,l]>0.3: l-=1
    leg[y,l:r+1]=True
leg=nd.binary_opening(leg&dark,structure=np.ones((5,5)))
near=nd.binary_dilation(leg,iterations=2)
leg=(leg|(nd.binary_dilation(leg,iterations=1)&(a<0.6)))&Z1
woman=(woman&~Z1)|leg; middle=(middle&~Z1)|(Z1&~near)
np.save('/tmp/runners-alpha.npy',a)
for name,mk in [('woman',woman),('middle',middle),('right',right)]:
    np.save(f'/tmp/runners-mask_{name}.npy',mk)
import numpy as np, json, sys
from PIL import Image, ImageDraw
a=np.load('/tmp/runners-alpha.npy'); H,W=a.shape
inkc=(92,61,32)
repairs=json.load(open('scripts/runners-repairs.json'))
for name in ('woman','middle','right'):
    mk=np.load(f'/tmp/runners-mask_{name}.npy')
    from scipy import ndimage as nd
    lab,n=nd.label((a*mk)>0.25,structure=np.ones((3,3)))
    sz=nd.sum(np.ones_like(a),lab,range(1,n+1))
    small=np.isin(lab,1+np.nonzero(sz<40)[0])
    prot=np.zeros_like(mk)
    for x0,y0,x1,y1 in [(325,250,365,305),(475,245,535,305),(625,235,700,295),(530,250,610,310)]: prot[y0:y1,x0:x1]=True
    small&=~prot
    small=nd.binary_dilation(small,iterations=2)
    mk=mk&~small
    al=(a*mk*255).astype(np.uint8)
    L=Image.fromarray(al); S=4
    big=L.resize((W*S,H*S),Image.LANCZOS); d=ImageDraw.Draw(big)
    for line in repairs.get(name,[]):
        line=[line[0]]+[tuple(p) for p in line[1:]]
        w=line[0]; pts=[(x*S,y*S) for x,y in line[1:]]
        d.line(pts,fill=255,width=int(w*S),joint='curve')
        for x,y in pts: r=w*S/2; d.ellipse((x-r,y-r,x+r,y+r),fill=255)
    al=np.asarray(big.resize((W,H),Image.LANCZOS))
    ys,xs=np.nonzero(al>12); x0,x1,y0,y1=xs.min()-4,xs.max()+5,ys.min()-4,ys.max()+5
    rgba=np.zeros((H,W,4),np.uint8); rgba[...,:3]=inkc; rgba[...,3]=al
    Image.fromarray(rgba[y0:y1,x0:x1]).save(f'/tmp/runners-{name}.png')
    print(name,(x0,y0,x1,y1))
ims=[Image.open(f'/tmp/runners-{n}.png') for n in ('woman','middle','right')]
Wd=sum(i.width for i in ims)+80; Hd=max(i.height for i in ims)+40
o=Image.new('RGBA',(Wd*2,Hd*2),(251,231,158,255)); x=20
for i in ims:
    o.alpha_composite(i.resize((i.width*2,i.height*2)),(x*2,40)); x+=i.width+20
o.save('/tmp/runners-check.png')
# then: 2x upscale + WebP export to public/assets/runners/runner-{1,2,3}.webp (see thread notes)
