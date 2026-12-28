import random,math
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
random.seed(4)
K=(128,28,22);L=(26,38,66);F=(206,184,142);O=(176,112,40);S=(34,22,18);Y=(62,72,44)
def kilim(w,h,zemin,yol,name,gobek=True):
    # düşük çözünürlüklü "ilmek" ızgarası: basamaklı motifler dokuma gibi durur
    im=Image.new('RGB',(w,h),zemin);d=ImageDraw.Draw(im)
    b=int(w*.17)
    d.rectangle([0,0,w-1,h-1],fill=S);d.rectangle([2,2,w-3,h-3],fill=yol)
    # kenar suyu: basamaklı üçgen ve kanca
    st=12
    for y in range(4,h-4,st):
        for x0,s in((3,1),(w-4,-1)):
            for k in range(6): d.line([x0+s*k,y+k,x0+s*k,y+st-2-k],fill=F if (y//st)%2 else O)
            cx=x0+s*(b-9)
            for k in range(4): d.line([cx-s*k,y+2+k,cx-s*k,y+9-k],fill=K if yol!=K else F)
    for x in range(b,w-b,st):
        for y0,s in((3,1),(h-4,-1)):
            for k in range(6): d.line([x+k,y0+s*k,x+st-2-k,y0+s*k],fill=F if (x//st)%2 else O)
    d.rectangle([b-2,b-2,w-b+1,h-b+1],fill=F);d.rectangle([b,b,w-b-1,h-b-1],fill=zemin)
    # göbekler: iç içe basamaklı sekizgen
    iw=w-2*b;cx=w//2;R=iw//2-3
    n=max(1,round((h-2*b)/(2*R+6)));adim=(h-2*b)/n
    for i in range(n):
        cy=int(b+adim*(i+.5))
        for r,c in((R,F),(R-2,L if zemin!=L else K),(int(R*.72),O),(int(R*.72)-2,zemin),(int(R*.45),F),(int(R*.45)-2,Y),(int(R*.2),O)):
            for yy in range(-r,r+1):
                q=(abs(yy)//3)*3; x=min(r, int(r*1.45)-q)
                if x>0: d.line([cx-x,cy+yy,cx+x,cy+yy],fill=c)
        for sx in(-1,1):   # koç boynuzu
            for sy in(-1,1):
                px=cx+sx*int(R*.55);py=cy+sy*int(R*.55)
                for a,bb in((0,0),(1,0),(2,0),(2,1),(2,2),(1,2),(-1,0),(-2,0),(-2,1)): d.rectangle([px+a*2,py+bb*2*sy,px+a*2+1,py+bb*2*sy+1],fill=F)
        for x in(b+4,w-b-5):
            y=int(b+adim*i)
            if i:
                for k in range(5): d.line([x-4+k,y-k,x+4-k,y-k],fill=O);d.line([x-4+k,y+k,x+4-k,y+k],fill=O)
    a=np.asarray(im).astype(float);rg=np.random.default_rng(3)
    a*=(1+rg.normal(0,.10,(h,w,1))); 
    ab=np.repeat(np.clip(np.cumsum(rg.normal(0,.03,h))*0+rg.normal(1,.06,h),.8,1.2)[:,None,None],w,1); a*=ab  # abraj
    big=Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((w*6,h*6),Image.NEAREST)
    g=np.asarray(big).astype(float); yy,xx=np.mgrid[0:h*6,0:w*6]
    g*=(.86+.14*np.sin(xx*math.pi/3)**2)[...,None]*(.9+.1*np.sin(yy*math.pi/3)**2)[...,None]
    Image.fromarray(np.clip(g,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)).save(f'tex/{name}.png')
kilim(150,420,K,L,'hali');kilim(120,300,L,K,'kilim1');kilim(120,300,K,Y,'kilim2');kilim(110,110,K,L,'yastik1');kilim(110,110,L,K,'yastik2')
