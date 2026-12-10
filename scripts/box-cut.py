# Box (right three-quarter view): reference/packaging-original/box-3q-right.jpg -> public/assets/box/box-{back,front}.webp
# back = the whole box; front = the front walls from their top edge down (drawn again over the bun). Part 1 cuts the box out (GrabCut), part 2 makes the layers.
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
src='/mnt/project-files/dotdotdot/reference/packaging-original/box-3q-right.jpg'
im=np.array(Image.open(src).convert('RGB'))
h,w=im.shape[:2]
s=0.5; sm=cv2.resize(im,(int(w*s),int(h*s)),interpolation=cv2.INTER_AREA)
mask=np.zeros(sm.shape[:2],np.uint8)
rect=(int(380*s),int(80*s),int((1640-380)*s),int((1420-80)*s))
bg=np.zeros((1,65),np.float64); fg=np.zeros((1,65),np.float64)
cv2.grabCut(cv2.cvtColor(sm,cv2.COLOR_RGB2BGR),mask,rect,bg,fg,6,cv2.GC_INIT_WITH_RECT)
m=((mask==1)|(mask==3)).astype(np.uint8)
m=cv2.resize(m,(w,h),interpolation=cv2.INTER_LINEAR)
m=ndi.binary_fill_holes(ndi.binary_opening(m>0,iterations=3))
yy,xx=np.mgrid[0:h,0:w]
x1,y1,x2,y2=888,1372,1500,1160
below=(yy-y1)-(y2-y1)/(x2-x1)*(xx-x1) > 3
m=m&~(below&(xx>870))
lx1,ly1,lx2,ly2=572,1132,888,1372
below2=(yy-ly1)-(ly2-ly1)/(lx2-lx1)*(xx-lx1) > 3
m=m&~(below2&(xx<=890))&~((xx<560)&(yy>1000))
m=ndi.binary_opening(m,iterations=2)
lab,n=ndi.label(m); sz=ndi.sum(m,lab,range(1,n+1)); m=lab==(1+np.argmax(sz))
a=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.0)
Image.fromarray(np.dstack([im,(a*255).astype(np.uint8)])).save('cut.png')
ys,xs=np.nonzero(m); print(xs.min(),xs.max(),ys.min(),ys.max())
import numpy as np, cv2
from PIL import Image, ImageDraw
im=Image.open('cut.png')
X0,Y0,X1,Y1=442,126,1585,1383
pts=[(440,820),(490,835),(880,1078),(900,1084),(920,1077),(940,1073),(960,1069),(980,1063),(1000,1056),(1020,1051),(1040,1044),(1060,1040),(1080,1034),(1100,1026),(1112,1050),(1120,1078),(1140,1067),(1160,1024),(1180,1004),(1200,992),(1220,991),(1240,983),(1260,978),(1280,969),(1300,970),(1320,982),(1340,1014),(1352,990),(1360,950),(1380,941),(1400,936),(1420,928),(1440,921),(1460,915),(1480,909),(1500,901),(1520,893),(1560,880),(1600,870)]
W,H=im.size
m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
d.polygon(pts+[(1600,H),(440,H)],fill=255)
m=m.filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(0.8))
a=np.array(im)[...,3].astype(np.float32)*np.array(m).astype(np.float32)/255
front=np.array(im).copy(); front[...,3]=a.astype(np.uint8)
back=im.crop((X0,Y0,X1,Y1)); front=Image.fromarray(front).crop((X0,Y0,X1,Y1))
cw=880; ch=round((Y1-Y0)*cw/(X1-X0))
back=back.resize((cw,ch),Image.LANCZOS); front=front.resize((cw,ch),Image.LANCZOS)
back.save('box-back.webp',quality=86,method=6); front.save('box-front.webp',quality=86,method=6)
print(cw,ch)
