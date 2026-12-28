"""Peştamal kuşanma: beldeki kuşaktan rulo hâlindeki peştamal açılıp dökülür, salınır, durulur.
Kullanım: blender -t 4 -b --factory-startup --python-exit-code 1 --python pestamal.py -- <cikti> <en> <ornek> <kare,kare,…>   (0..13)"""
import bpy,sys,os,math
import numpy as np
from mathutils import Vector,noise
a=sys.argv[sys.argv.index('--')+1:]; yol,W,ORN=a[0],int(a[1]),int(a[2]); KL=[int(x) for x in a[3].split(',')]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.shading_system=True; S.cycles.samples=ORN; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.max_bounces=5
S.render.resolution_x=W; S.render.resolution_y=W*6//5; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[1].default_value=0
KOD="""
shader bez(vector Uv=0,int Tur=0,output color Renk=.5,output float Yuk=0,output float Alfa=1){   // Uv mm. Tur 0 keten entari, 1 kuşak, 2 peştamal
  float a=Tur==2?1.5:Tur==1?1.7:1.15; float x=Uv[0]+.3*noise("perlin",Uv[0]*.2,Uv[1]*.5),y=Uv[1]+.3*noise("perlin",Uv[1]*.2+9,Uv[0]*.5); float i=floor(x/a),j=floor(y/a); float uu=abs(sin(M_PI*x/a)),vv=abs(sin(M_PI*y/a)); float ust=mod(i+j,2);
  Yuk=(ust>.5?pow(uu,.6)*(.55+.45*vv):pow(vv,.6)*(.55+.45*uu))*(.75+.5*(ust>.5?cellnoise(i):cellnoise(j+77)));
  color c=color(.34,.27,.18);
  if(Tur==1){ float s=mod(Uv[1]+400,16); c=s<9?color(.36,.045,.028):s<11?color(.60,.42,.14):s<14?color(.05,.055,.11):color(.60,.42,.14); }
  if(Tur==2){ float cx=abs(Uv[0]); c=color(.62,.52,.37); float kn=170-cx; // kenar bordürü ve ince yollar
    if(kn<34&&kn>8) c=(kn>13&&kn<16)||(kn>26&&kn<29)?color(.62,.52,.37):color(.40,.045,.03); else if(mod(cx,30)<3) c=color(.42,.06,.04); else if(mod(cx+15,30)<1.6) c=color(.06,.07,.14);
    float dz=430-Uv[1]; if(dz>40&&dz<96){ float m=mod(dz-40,56); c=(m>6&&m<10)||(m>46&&m<50)?color(.60,.42,.14):color(.40,.045,.03); float bx=abs(mod(Uv[0]+300,24)-12)+abs(dz-68); if(bx<4) c=color(.60,.42,.14); else if(bx<9) c=color(.06,.07,.14); }
    if(dz<32){ float f=abs(sin(M_PI*(Uv[0]+1.6*noise("perlin",Uv[1]*.12,Uv[0]*.3))/4.2)); Alfa=step(.42+.25*(1-dz/32),f)*step(4*cellnoise(floor(Uv[0]/4.2)),dz); if(dz>28) Alfa=1; } }
  float lek=noise("perlin",Uv/22),bi=ust>.5?cellnoise(i+3):cellnoise(j+177); Renk=c*(.62+.42*Yuk)*(.86+.28*bi)*(.88+.3*lek); }"""
tx=bpy.data.texts.new('bez.osl'); tx.write(KOD)
def bez(tur,kab):
    m=bpy.data.materials.new('bez%d'%tur); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; q=N.new('ShaderNodeScript'); q.mode='INTERNAL'; q.script=tx; t=N.new('ShaderNodeAttribute'); t.attribute_name='d_uv'; L.new(t.outputs['Vector'],q.inputs['Uv']); q.inputs['Tur'].default_value=tur
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=kab; L.new(q.outputs['Yuk'],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal']); L.new(q.outputs['Renk'],p.inputs['Base Color']); L.new(q.outputs['Alfa'],p.inputs['Alpha'])
    p.inputs['Roughness'].default_value=.93; p.inputs['Specular IOR Level'].default_value=.12; p.inputs['Sheen Weight'].default_value=.3; return m
def yuzey(ad,V,UV,n1,n2,mal):
    me=bpy.data.meshes.new(ad); me.from_pydata(V.reshape(-1,3).tolist(),[],[(i*n2+j,i*n2+j+1,(i+1)*n2+j+1,(i+1)*n2+j) for i in range(n1-1) for j in range(n2-1)]); me.shade_smooth(); me.attributes.new('d_uv','FLOAT_VECTOR','POINT').data.foreach_set('vector',UV.reshape(-1,3).astype('f4').ravel()); me.materials.append(mal); o=bpy.data.objects.new(ad,me); S.collection.objects.link(o); return o
def n3(x,y,z): return noise.noise(Vector((x,y,z)))
def govde(q,z):                                            # beden yüzeyi: q açı (0 ön), z yükseklik; beli dar, etek açılır
    b=math.exp(-(z/.055)**2); rx=.168-.018*b+.05*max(0,-z)*1.3+.05*max(0,z); ry=.112-.012*b+.045*max(0,-z)*1.2+.05*max(0,z)
    u=abs(z); ac=min(1,u/.09); kv=ac*(.0085*n3(q*4.2,z*1.6 if z<0 else z*2.4+5,0)+.0055*math.sin(q*17+3*n3(q*1.7,z*3,4)))+.0025*n3(q*9,z*22,2)*(1-ac*.5)
    r=1+kv/.12; return Vector((rx*r*math.sin(q),-ry*r*math.cos(q),z))
n1,n2=200,420; Z=np.linspace(-.46,.36,n1); Q=np.linspace(-2.4,2.4,n2)
V=np.array([[govde(q,z)[:] for q in Q] for z in Z]); UV=np.array([[(q*150,z*1000,0) for q in Q] for z in Z]); yuzey('entari',V,UV,n1,n2,bez(0,.00035))
# yaka açıklığı yerine göğüste çapraz kapanan kumaş kıvrımı
P=[]; n1b,n2b=90,14
for i in range(n1b):
    s=i/(n1b-1); z=.36-.33*s; q=-.30+.62*s
    P.append([(govde(q+(j/(n2b-1)-.5)*.13,z)+Vector((0,-.004-.0035*math.sin(math.pi*j/(n2b-1)),0)))[:] for j in range(n2b)])
yuzey('kapak',np.array(P),np.array([[(j*1.6,i*4,0) for j in range(n2b)] for i in range(n1b)]),n1b,n2b,bez(0,.0003))
# kuşak: üç dolam
n1k,n2k=46,420; P=[];U=[]
for i in range(n1k):
    s=i/(n1k-1); sat=[];us=[]
    for q in Q:
        z=-.036+.072*s+.006*math.sin(q*1.3)+.003*n3(q*3,s*3,7); v=govde(q,0); kat=.0105+.0055*abs(math.sin(s*math.pi*3.0+.5*math.sin(q*2)))+.0025*n3(q*6,s*14,1); m=1-.6*max(0,abs(s-.5)*2-.8)/.2; r=1+kat*m/.13; sat.append((v.x*r,v.y*r,z)); us.append((q*160,s*72+30*math.sin(q*.5)*.1,0))
    P.append(sat);U.append(us)
yuzey('kusak',np.array(P),np.array(U),n1k,n2k,bez(1,.0006))
# peştamal
L_,EN_=.43,.34; T_=.0024
def pest(U,sal,t):                                         # U: açılan boy 0..1 · sal: etek salınımı
    n1,n2=330,120; ac=max(.02,U)*L_; kalan=L_-ac; r0=.0045; V=np.zeros((n1,n2,3)); UVm=np.zeros((n1,n2,3)); Rr=math.sqrt(r0*r0+kalan*T_*1.55/math.pi)
    for j in range(n2):
        x=(j/(n2-1)-.5)*EN_; q0=x/.158; e=1-abs(x)/(EN_/2)
        for i in range(n1):
            s=i/(n1-1)*L_
            def duz(s_):
                z=-.012-s_; v=govde(q0*(1-.10*min(1,s_/.4)),min(z,0)*.9); f=s_/L_; pli=.010*f*math.sin(x*52+1.2*math.sin(s_*7))+.006*f*n3(x*16,s_*6,3)
                on=.020+.012*f*(1-abs(x)*1.8)+pli+sal*(f**1.6)*.115*(1+.25*math.sin(x*9+t)) - .012*sal*math.sin(f*math.pi)
                return Vector((v.x*1.02,v.y-on,z+abs(sal)*.05*f**2))
            if s<=ac or kalan<.004: p=duz(s)
            else:                                          # kalanı rulo: dıştan içe sarmal
                k=s-ac; u=k/max(kalan,1e-6); r=Rr*(1-u)+r0*u; ort=(Rr+r0)/2; th=k/max(ort,1e-4); b_=duz(ac); yer_=.0012*n3(x*20,t,1); p=Vector((b_.x,b_.y-Rr+math.cos(th)*r+yer_,b_.z-math.sin(th)*r-.003*math.sin(x*11+t)*(1-U)))
            V[i,j]=p; UVm[i,j]=(x*1000,s*1000,0)
    o=yuzey('pest',V,UVm,n1,n2,bpy.data.materials.get('bez2') or bez(2,.0005)); m=o.modifiers.new('k','SOLIDIFY'); m.thickness=.0012; return o
c=bpy.data.cameras.new('k'); c.lens=94; k=bpy.data.objects.new('k',c); S.collection.objects.link(k); S.camera=k; c.sensor_fit='HORIZONTAL'; p,h=Vector((-.12,-1.12,-.10)),Vector((.004,0,-.222)); k.location=p; k.rotation_euler=(h-p).to_track_quat('-Z','Y').to_euler(); c.dof.use_dof=True; c.dof.aperture_fstop=5.6; c.dof.focus_distance=.98
def isik(ad,p,h,g,renk,b): l=bpy.data.lights.new(ad,'AREA'); l.energy=g; l.color=renk; l.size=b; o=bpy.data.objects.new(ad,l); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(h)-Vector(p)).to_track_quat('-Z','Y').to_euler()
isik('kandil',(-.62,-.66,.22),(0,-.1,-.16),7,(1,.62,.34),.07); isik('dolgu',(.8,-.7,.3),(0,0,-.1),1.0,(.5,.64,1),.5); isik('kenar',(.55,.35,.35),(.1,0,-.05),6,(1,.68,.42),.15)
KARE=[(.05,0),(.09,0),(.17,.02),(.30,.05),(.47,.10),(.68,.18),(.90,.30),(1,.62),(1,.80),(1,.42),(1,-.02),(1,.16),(1,.05),(1,0)]
for i in KL:
    o=pest(*KARE[i],i*.5); S.render.filepath=f'{yol}/p{i:02d}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
print('PESTAMAL TAMAM')
