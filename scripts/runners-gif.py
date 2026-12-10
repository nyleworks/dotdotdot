# Cuts the run-cycle strips from reference/runners-original/runners-run.gif. First save its 30 frames as
# /tmp/runners-gif/f000.png ... f029.png (Pillow ImageSequence), then run from the repo root. Needs numpy, scipy, Pillow.
import numpy as np
from PIL import Image
from scipy import ndimage as nd
N=30; S=1.5
frames=[np.asarray(Image.open(f'/tmp/runners-gif/f{i:03d}.png').convert('RGB')).astype(float) for i in range(N)]
wins=[(0,228),(192,428),(418,640)]
P='public/assets/runners/'
for r,(x0,x1) in enumerate(wins,1):
    als=[]; boxes=[]
    for f in frames:
        Y=f[:,x0:x1]@[.299,.587,.114]
        a=np.clip((212-Y)/(212-85),0,1)
        ink=a>0.4
        lab,n=nd.label(ink,structure=np.ones((3,3)))
        sz=nd.sum(ink,lab,range(1,n+1)); big=1+int(np.argmax(sz))
        # the figure: its biggest piece, plus any piece of decent size whose centre sits near it
        core=lab==big
        keep=core.copy()
        reg=nd.binary_dilation(core,iterations=5)
        for i in range(1,n+1):
            if i!=big and (sz[i-1]>0.08*sz[big-1] or (reg&(lab==i)).sum()>0.6*sz[i-1]) and (reg&(lab==i)).any(): keep|=lab==i
        reg=nd.binary_fill_holes(nd.binary_dilation(keep,iterations=3))
        a=a*reg
        als.append(a)
        ys,xs=np.nonzero(a>0.1); boxes.append((xs.min(),ys.min(),xs.max(),ys.max()))
    bx=np.array(boxes); X0,Y0=bx[:,0].min()-3,bx[:,1].min()-3; X1,Y1=bx[:,2].max()+4,bx[:,3].max()+4
    w,h=X1-X0,Y1-Y0; W2,H2=round(w*S),round(h*S)
    strip=Image.new('RGBA',(W2*N,H2))
    for k,a in enumerate(als):
        A=Image.fromarray((a[Y0:Y1,X0:X1]*255).astype(np.uint8)).resize((W2,H2),Image.LANCZOS)
        x=np.asarray(A).astype(float)/255; x=np.clip((x-0.1)/0.8,0,1); x=x*x*(3-2*x)
        rgba=np.zeros((H2,W2,4),np.uint8); rgba[...,0]=87; rgba[...,1]=52; rgba[...,2]=24; rgba[...,3]=(x*255).astype(np.uint8)
        strip.paste(Image.fromarray(rgba),(k*W2,0))
    strip.save(P+f'runner-{r}-run.webp',quality=82,method=6)
    
    print(r,'frame',W2,H2,'strip',strip.size)
