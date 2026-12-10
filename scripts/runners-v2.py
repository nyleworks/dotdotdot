import numpy as np
from PIL import Image
from scipy import ndimage as nd
src=np.asarray(Image.open('reference/runners-original/runners-v2.jpg').convert('RGB')).astype(float)
H,W,_=src.shape; s=W/2408
Y=src@[.299,.587,.114]
a=np.clip((215-Y)/(215-70),0,1)
lab,n=nd.label(a>0.35,structure=np.ones((3,3)))
objs=nd.find_objects(lab)
kill=np.zeros(n+1,bool)
for i,o in enumerate(objs,1):
    h=o[0].stop-o[0].start; w=o[1].stop-o[1].start
    if w>3*h and h<16*s and w>25*s: kill[i]=True            # horizontal speed lines
    cy=(o[0].start+o[0].stop)/2/s; cx=(o[1].start+o[1].stop)/2/s
    if 1360<cx<1520 and 440<cy<510: kill[i]=True              # sparkle marks over the croissant
    if (o[0].stop-o[0].start)*(o[1].stop-o[1].start)<30: kill[i]=True   # specks
dead=nd.binary_dilation(kill[lab],iterations=3)
a[dead]=0
P='public/assets/runners/'
for i,(x0,x1) in enumerate([(90,790),(790,1530),(1620,2340)],1):
    X0,X1=int(x0*s),int(x1*s)
    al=a[:,X0:X1]
    ys,xs=np.nonzero(al>0.05); y0,y1=ys.min()-6,ys.max()+7; xa,xb=xs.min()-6,xs.max()+7
    al=al[y0:y1,xa:xb]
    rgba=np.zeros(al.shape+(4,),np.uint8); rgba[...,:3]=(87,52,24); rgba[...,3]=(al*255).astype(np.uint8)
    im=Image.fromarray(rgba)
    tw=560; im=im.resize((tw,round(im.height*tw/im.width)),Image.LANCZOS)
    im.save(P+f'runner-{i}.webp',quality=90,method=6); im.save(f'/tmp/runners-r{i}.png')
    print(i,im.size)
