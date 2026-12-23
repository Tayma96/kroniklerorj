import numpy as np
from PIL import Image, ImageFilter
S=__import__('sys').argv[1]+'/'  # klasör: muhur-ham.png (2048 kare kaynak) içinde; çıktı muhur/
N=1024
im=Image.open(S+'muhur-ham.png').convert('RGB').resize((N,N),Image.LANCZOS)
a=np.asarray(im).astype(float)/255
yy,xx=np.mgrid[0:N,0:N]
CX,CY,RX,RY=508,493,413,419
e=np.hypot((xx-CX)/RX,(yy-CY)/RY)
tas=np.clip((1.004-e)/.012,0,1)                       # tas maskesi (yumusak kenar)
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
L=a@[.3,.59,.11]
kor=np.clip((a[...,0]-a[...,2]-.30)/.30,0,1)*np.clip((L-.16)/.16,0,1)*tas   # yanan oyma
d0=np.hypot(xx-CX,yy-482); kor=np.maximum(kor,np.clip((L-.62)/.12,0,1)*(d0<140)*tas); kor=blur(kor,1.6)
yakin=blur(kor,14)                                   # tasa vuran isik
# SONUK: renksiz, serin tas; oyma karanlik, kul tozu
g=np.clip(L-.55*yakin*L,0,1)**.95
tasR=g[...,None]*np.array([.80,.76,.72])*1.5
oy=np.clip(.05+.05*L,0,1)[...,None]*np.array([1.0,.66,.50])
son=tasR*(1-kor[...,None])+oy*kor[...,None]
# RGBA: alev (orta) ve yildiz ayri kor katmanlari
d=np.hypot(xx-CX,(yy-482))
orta=np.clip((150-d)/16,0,1)
def rgba(rgb,al): return Image.fromarray((np.dstack([np.clip(rgb,0,1),np.clip(al,0,1)])*255).astype('uint8'),'RGBA')
rgba(son,tas).save(S+'muhur/sonuk.png')
hal=np.clip(kor*1.0+.75*yakin*tas,0,1)
rgba(a,hal*orta).save(S+'muhur/alev.png')
rgba(a,np.clip(np.maximum(hal*(1-orta),tas*.55*np.clip((e-.0),0,1)),0,1)*np.where(orta>0,1-orta,1)).save(S+'muhur/yildiz.png')
rgba(a,tas).save(S+'muhur/yanan.png')
BG=(14,10,6)
def bas(l,sz=N,f=1.0):
    c=Image.new('RGBA',(sz,sz),BG+(255,)); 
    for i in l:
        k=Image.open(S+'muhur/'+i).resize((int(sz*f),)*2,Image.LANCZOS); c.alpha_composite(k,((sz-k.width)//2,)*2)
    return c.convert('RGB')
c=Image.new('RGB',(2000,520),BG)
for i,l in enumerate([['sonuk.png'],['sonuk.png','alev.png'],['sonuk.png','alev.png','yildiz.png'],['yanan.png']]): c.paste(bas(l,500),(i*500,10))
c.save(S+'muhur/asama.jpg',quality=90)

import os

from PIL import ImageDraw
def hale(sz,guc,r=.36):
    y,x=np.mgrid[0:sz,0:sz]; q=np.hypot(x-sz/2,y-sz*.48)/(sz*r*1.75)
    g=np.clip(1-q,0,1)**2*guc
    b=np.array(BG)/255.; c=b[None,None]+g[...,None]*np.array([.62,.24,.05])
    n=(np.random.default_rng(3).random((sz,sz,1))-.5)/255*1.6
    return Image.fromarray((np.clip(c+n,0,1)*255).astype('uint8')).convert('RGBA')
def koy(zemin,l,f):
    c=zemin.copy(); k=Image.open(S+'muhur/'+l); b=k.getbbox(); k=k.crop((CX-RX-6,CY-RY-6,CX+RX+6,CY+RY+6))
    w=int(c.width*f); h=int(w*k.height/k.width); k=k.resize((w,h),Image.LANCZOS); c.alpha_composite(k,((c.width-w)//2,(c.height-h)//2)); return c
bos=lambda n:Image.new('RGBA',(n,n),(0,0,0,0))
koy(hale(1024,.9),'yanan.png',.80).convert('RGB').save(S+'muhur/icon.png',optimize=True)
koy(bos(1024),'yanan.png',.62).save(S+'muhur/android-icon-foreground.png',optimize=True)
hale(512,1.0).convert('RGB').save(S+'muhur/android-icon-background.png',optimize=True)
# tek renk: gercek simgeyle ayni motif, cizim
def mono(n=1024):
    q=n*2; m=Image.new('L',(q,q),0); d=ImageDraw.Draw(m); c=q/2; R=q*.31
    d.ellipse((c-R,c-R,c+R,c+R),fill=255)
    import math
    def kare(r,rot): return [(c+r*math.cos(math.radians(rot+90*i)),c+r*math.sin(math.radians(rot+90*i))) for i in range(4)]
    for rot in(0,45): d.polygon(kare(R*.86,rot),fill=0)
    for rot in(0,45): d.polygon(kare(R*.70,rot),fill=255)
    # alev
    k=Image.fromarray((np.clip(((a[...,0]>.86)&(a[...,1]>.36)&(d0<135)).astype(float),0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)).point(lambda v:255 if v>120 else 0).crop((CX-150,482-150,CX+150,482+150))
    w=int(R*1.12); k=k.resize((w,w),Image.LANCZOS); m.paste(0,(int(c-w/2),int(c-w/2)),k)
    o=Image.new('RGBA',(n,n),(255,255,255,0)); o.putalpha(m.resize((n,n),Image.LANCZOS)); return o
mono().save(S+'muhur/android-icon-monochrome.png',optimize=True)
koy(bos(1024),'sonuk.png',.80).save(S+'muhur/splash-icon.png',optimize=True)
koy(hale(1024,.9),'yanan.png',.94).convert('RGB').resize((96,96),Image.LANCZOS).save(S+'muhur/favicon.png',optimize=True)
c=Image.new('RGB',(2100,420),(90,90,96))
fg=Image.open(S+'muhur/android-icon-foreground.png'); bg=Image.open(S+'muhur/android-icon-background.png').convert('RGBA').resize((1024,1024)); t=bg.copy(); t.alpha_composite(fg)
p=int(1024*18/108); t=t.crop((p,p,1024-p,1024-p)).resize((400,400),Image.LANCZOS); m=Image.new('L',(400,400),0); ImageDraw.Draw(m).ellipse((0,0,400,400),fill=255)
c.paste(Image.open(S+'muhur/icon.png').resize((400,400)),(10,10)); c.paste(t.convert('RGB'),(420,10),m)
mo=Image.open(S+'muhur/android-icon-monochrome.png').crop((p,p,1024-p,1024-p)).resize((400,400)); z=Image.new('RGB',(400,400),(40,60,50)); z.paste((200,230,210),(0,0),mo.split()[3]); c.paste(z,(830,10),m)
z=Image.new('RGB',(400,400),BG); s2=Image.open(S+'muhur/splash-icon.png').resize((400,400)); z.paste(s2,(0,0),s2); c.paste(z,(1240,10))
for i,s3 in enumerate((96,64,48,36)): c.paste(t.convert('RGB').resize((s3,s3),Image.LANCZOS),(1660+i*105,10),m.resize((s3,s3)))
c.save(S+'muhur/set.jpg',quality=92)
# acilis katmanlari: sistem acilis resmiyle ayni kadraj (200 dp @3x)
for ad in('sonuk','alev','yildiz'):
    koy(bos(1024),ad+'.png',.80).resize((600,600),Image.LANCZOS).save(S+'muhur/a_'+ad+'.webp',quality=88,method=6)
