"""Gece işi: dükkân sırası, iki küp, araba tekeri, demirli kapı. Işığı oyun içinde hesaplanır: üç kat pişer.
renk.png (yüzey rengi × köşe karanlığı), yon.png (R,G: yüzey yönü sağ/yukarı · B: derinlik), ay.png (ay ışığında sokak).
Kullanım: blender -t 4 -b --factory-startup --python-exit-code 1 --python sokak.py -- <cikti> <en> <ornek>"""
import bpy,sys,os,math,random,bmesh
import numpy as np
from mathutils import Vector,noise,Matrix
a=sys.argv[sys.argv.index('--')+1:]; yol,W,ORN=a[0],int(a[1]),int(a[2]); H=W*900//1760; rn=random.Random(5)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.shading_system=True
KOD="""
void hucre(point p,output float d1,output float d2,output float kim){ d1=9;d2=9; point k=floor(p); for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int l=-1;l<2;l++){ point c=k+vector(i,j,l); float d=distance(p,c+(vector)cellnoise(c+0.5)*.85+.07); if(d<d1){d2=d1;d1=d;kim=cellnoise(c);}else if(d<d2)d2=d; } }
float fb(point p){return noise("perlin",p)*.55+noise("perlin",p*2.1)*.28+noise("perlin",p*4.3)*.17;}
shader sok(vector Yer=0,int Tur=0,color Boya=.5,output color Renk=.5,output float Yuk=0,output float Puruz=.8,output float Metal=0){   // Yer m. 0 sıva+taş, 1 ahşap (boy x), 2 demir, 3 çömlek, 4 parke, 5 çuval, 6 ahşap (boy z)
  point p=(point)Yer; float d1,d2,kim;
  if(Tur==0){ point q=p*color(4.6,4.6,7.5); q+=.25*(vector)noise("perlin",p*3); hucre(q,d1,d2,kim); float derz=smoothstep(.02,.16,d2-d1); float tas=.5+.5*fb(p*14); float siva=smoothstep(-.10,.12,fb(p*1.5+3)+.35*fb(p*6)+.35*(p[2]-.95));
     color ct=mix(color(.20,.165,.13),color(.36,.30,.23),kim)*(.7+.6*tas); ct=mix(color(.11,.09,.07),ct,derz); color cs=color(.46,.38,.28)*(.80+.40*fb(p*3)+.22*fb(p*23)); float cat=(1-smoothstep(.0,.028,abs(noise("perlin",p*2.3+.4*noise("perlin",p*8)))))*smoothstep(.02,.22,noise("perlin",p*1.7+9));
     Renk=mix(ct,cs*(1-.4*cat),siva); Renk*=1-.45*smoothstep(.45,.0,p[2]+.15*fb(p*5)); Yuk=mix(derz*.55+.25*tas,1.15+.10*fb(p*30)+.12*fb(p*5)-.35*cat,siva); Puruz=.92; }
  if(Tur==1||Tur==6){ point g=Tur==1?point(p[0]*2.2,p[1]*60,p[2]*60):point(p[0]*60,p[1]*60,p[2]*2.2); g+=1.6*(vector)noise("perlin",p*4+Boya[0]*50); float halka=.5+.5*sin(g[0]*.55+g[2]*.55+g[1]*.5+4*noise("perlin",g*.13)); float lif=fb(g*color(Tur==1?.6:2.4,2.4,Tur==1?2.4:.6)); float yarik=1-smoothstep(.0,.07,abs(noise("perlin",g*.42)));
     Renk=Boya*(.62+.5*halka+.45*lif)*(1-.65*yarik)*(.8+.4*fb(p*7)); Yuk=.35*halka+.4*lif-1.1*yarik; Puruz=.72; }
  if(Tur==2){ float n=fb(p*26); Renk=mix(color(.10,.095,.09),color(.17,.075,.035),smoothstep(-.05,.3,n)); Yuk=.6*n+.2*fb(p*90); Puruz=.5; Metal=.2; }
  if(Tur==3){ float r=.5+.5*sin(p[2]*150+2*fb(p*9)); Renk=mix(color(.33,.15,.075),color(.42,.24,.13),.5+fb(p*7))*(.85+.2*r); Renk*=1-.4*smoothstep(.1,.4,fb(p*4+7)); Yuk=.35*r+.3*fb(p*30); Puruz=.8; }
  if(Tur==4){ point q=point(p[0]*6.2,p[1]*6.2,0); hucre(q,d1,d2,kim); float o=smoothstep(.03,.30,d2-d1); Renk=mix(color(.055,.045,.035),mix(color(.17,.15,.13),color(.29,.25,.20),kim),o)*(.75+.5*fb(p*17)); Yuk=pow(o,.5)*1.6+.2*fb(p*40); Puruz=.62; }
  if(Tur==5){ float u=sin(p[0]*900)*sin(p[2]*900); Renk=Boya*(.8+.25*u)*(.8+.5*fb(p*9)); Yuk=.5*u+.6*fb(p*12); Puruz=.95; }
}"""
tx=bpy.data.texts.new('sok.osl'); tx.write(KOD); MAL={}
def mal(tur,boya=(.5,.5,.5),kab=.004):
    k=(tur,boya,kab)
    if k in MAL: return MAL[k]
    m=bpy.data.materials.new('s%d'%tur); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; q=N.new('ShaderNodeScript'); q.mode='INTERNAL'; q.script=tx; t=N.new('ShaderNodeAttribute'); t.attribute_name='d_yer'; L.new(t.outputs['Vector'],q.inputs['Yer']); q.inputs['Tur'].default_value=tur; q.inputs['Boya'].default_value=(*boya,1)
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=1; b.inputs['Distance'].default_value=kab; L.new(q.outputs['Yuk'],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); L.new(q.outputs['Renk'],p.inputs['Base Color']); L.new(q.outputs['Puruz'],p.inputs['Roughness']); MAL[k]=m; return m
def nes(ad,V,Y,m,pah=0,yum=False,M=None,yer=None):
    me=bpy.data.meshes.new(ad); me.from_pydata([tuple(v) for v in V],[],Y); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(ad,me); S.collection.objects.link(o); k=rn.uniform(0,9)
    me.attributes.new('d_yer','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array(yer if yer is not None else [(v[0]+k,v[1],v[2]) for v in V],'f4').ravel()); me.materials.append(m)
    if yum: me.shade_smooth()
    if pah: b=o.modifiers.new('p','BEVEL'); b.width=pah; b.segments=2
    if M: o.matrix_world=M
    return o
def kutu(x0,x1,y0,y1,z0,z1,m,pah=.006,M=None): return nes('k',[(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,pah=pah,M=M)
def don(P,m,cx,cy,n=64,yatik=None):                         # döner yüzey: P (r,z)
    V=[(cx+r*math.cos(2*math.pi*j/n),cy+r*math.sin(2*math.pi*j/n),z) for r,z in P for j in range(n)]; Y=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)]; return nes('d',V,Y,m,yum=True,M=yatik)
KOYU=(.13,.075,.042); ORTA=(.21,.125,.065); ACIK=(.30,.19,.105); X1=3.6
# duvar: hafif eğri büğrü; kapı ve dükkân boşlukları önüne konan parçalarla kapanır
nx,nz=520,150; V=[(-.1+(X1+.2)*i/nx,.018*noise.noise(Vector((i/nx*9,j/nz*4,0)))+.010*noise.noise(Vector((i/nx*40,j/nz*17,3))),-.05+2.1*j/nz) for i in range(nx+1) for j in range(nz+1)]
nes('duvar',V,[(i*(nz+1)+j,(i+1)*(nz+1)+j,(i+1)*(nz+1)+j+1,i*(nz+1)+j+1) for i in range(nx) for j in range(nz)],mal(0,kab=.022),yum=True,yer=V)
nx,ny=420,70; V=[(-.1+(X1+.2)*i/nx,.05-1.3*j/ny,.012*noise.noise(Vector((i/nx*22,j/ny*8,1)))) for i in range(nx+1) for j in range(ny+1)]
nes('yer',V,[(i*(ny+1)+j,(i+1)*(ny+1)+j,(i+1)*(ny+1)+j+1,i*(ny+1)+j+1) for i in range(nx) for j in range(ny)],mal(4,kab=.018),yum=True,yer=V)
def dukkan(x,en,kap):                                       # ahşap kepenkli dükkân: tezgâh, dikme, saçak
    n=round(en/.105); w=en/n
    for i in range(n): kutu(x+i*w+.003,x+(i+1)*w-.003,-.045+rn.uniform(-.004,.004),-.005,.44,1.16+rn.uniform(-.004,.004),mal(6,(ORTA,KOYU,ACIK)[rn.randrange(3)],.0022),.004)
    for z in (.56,1.03): kutu(x+.02,x+en-.02,-.068,-.045,z,z+.052,mal(1,KOYU,.0022))
    kutu(x-.07,x+en+.07,-.19,.0,.385,.44,mal(1,ACIK,.0025),.007); kutu(x-.085,x-.015,-.075,.0,.0,1.24,mal(6,KOYU,.0025),.008); kutu(x+en+.015,x+en+.085,-.075,.0,.0,1.24,mal(6,KOYU,.0025),.008); kutu(x-.13,x+en+.13,-.09,.0,1.20,1.285,mal(1,KOYU,.0025),.008)
    for i in range(round((en+.3)/.075)): kutu(x-.15+i*.075+.002,x-.15+(i+1)*.075-.002,-.36,.02,-.010,.010,mal(6,(ORTA,KOYU)[rn.randrange(2)],.0022),.003,M=Matrix.Translation((0,0,1.36+rn.uniform(-.004,.004)))@Matrix.Rotation(.30,4,'X'))
    kutu(x+en*.5-.03,x+en*.5+.03,-.085,-.06,.72,.80,mal(2,kab=.0015),.008)
dukkan(.16,.62,1); dukkan(1.42,.74,2)
# küpler, çuvallar, teker
def kup(x,y,o): don([(r*o,z*o) for r,z in [(.0,.0),(.085,.0),(.12,.05),(.165,.15),(.185,.26),(.172,.37),(.125,.46),(.085,.50),(.082,.53),(.102,.555),(.104,.575),(.088,.578),(.070,.55),(.070,.50)]],mal(3,kab=.003),x,y)
kup(.99,-.24,.92); kup(1.21,-.30,.62)
def cuval(x,y,o,e):
    n1,n2=40,56; V=[]
    for i in range(n1):
        s=i/(n1-1); r=(.15*math.sin(min(1,s*1.25+.18)*math.pi*.62)**.6*(1-.62*max(0,(s-.70)/.30)**1.5) if s<.93 else .045+.035*(s-.93)/.07)*o
        for j in range(n2): q=2*math.pi*j/n2; rr=r*(1+.10*noise.noise(Vector((math.cos(q)*1.6+x,math.sin(q)*1.6,s*4)))+(.10*math.sin(q*9) if s>.80 else 0)); V.append((rr*math.cos(q)*1.08,rr*math.sin(q),s*.40*o))
    nes('cuval',V,[(i*n2+j,i*n2+(j+1)%n2,(i+1)*n2+(j+1)%n2,(i+1)*n2+j) for i in range(n1-1) for j in range(n2)],mal(5,(.34,.25,.15),.003),yum=True,M=Matrix.Translation((x,y,0))@Matrix.Rotation(e,4,'Y'))
cuval(2.33,-.17,1.0,.05); cuval(2.52,-.24,.80,-.12)
def halka(M,R,r,m,n=72):
    V=[((R+r*math.cos(2*math.pi*k/12))*math.cos(2*math.pi*j/n),r*1.3*math.sin(2*math.pi*k/12),(R+r*math.cos(2*math.pi*k/12))*math.sin(2*math.pi*j/n)) for j in range(n) for k in range(12)]; nes('h',V,[(j*12+k,((j+1)%n)*12+k,((j+1)%n)*12+(k+1)%12,j*12+(k+1)%12) for j in range(n) for k in range(12)],m,yum=True,M=M)
T=Matrix.Translation((.545,-.33,.262))@Matrix.Rotation(-.24,4,'X')@Matrix.Rotation(.1,4,'Z'); halka(T,.235,.024,mal(1,KOYU,.002)); halka(T@Matrix.Translation((0,0,0)),.258,.006,mal(2,kab=.001)); halka(T,.030,.028,mal(1,ORTA,.002))
for i in range(10): g=2*math.pi*i/10; kutu(-.011,.011,-.012,.012,.03,.225,mal(6,ORTA,.002),.004,M=T@Matrix.Rotation(g,4,'Y'))
# kapı: kemerli taş söve, iki kanat, demir kuşak, iri çiviler, halka
KX,KW,KH=2.93,.25,.92
for i in range(15):
    g=math.pi*i/14; r=KW+.075; x,z=KX+r*math.cos(g),KH+r*math.sin(g); kutu(-.072,.072,-.09-rn.uniform(0,.012),.02,-.037,.037,mal(0,kab=.010),.012,M=Matrix.Translation((x,0,z))@Matrix.Rotation(-g+math.pi/2+math.pi/2,4,'Y'))
for s in (-1,1):
    for i in range(6): kutu(-.075,.075,-.09-rn.uniform(0,.014),.02,.004,.148,mal(0,kab=.010),.012,M=Matrix.Translation((KX+s*(KW+.072),0,.004+i*.152)))
    for i in range(3): x0=KX+(s*KW if s<0 else 0)+i*KW/3; ust=KH+math.sqrt(max(0,KW**2-min(abs(x0-KX),abs(x0+KW/3-KX))**2)); kutu(x0+.002,x0+KW/3-.002,-.052,-.012,.0,ust,mal(6,(KOYU,(.10,.055,.032))[i%2],.0025),.004)
    for z in (.18,.52,.86): kutu(KX+(s*KW+.01 if s<0 else .012),KX+(s*KW-.01 if s>0 else -.012),-.064,-.05,z,z+.045,mal(2,kab=.0015),.004); [don([(0,0),(.011,0),(.009,.008),(0,.012)],mal(2,kab=.0008),0,0,18,yatik=Matrix.Translation((KX+s*(.035+k*.062),-.064,z+.022))@Matrix.Rotation(math.pi/2,4,'X')) for k in range(4)]
    halka(Matrix.Translation((KX+s*.045,-.082,.60)),.030,.0065,mal(2,kab=.0008),40)
kutu(KX-.030,KX+.030,-.098,-.064,.655,.725,mal(2,kab=.0015),.010); kutu(KX-.007,KX+.007,-.1,-.066,.675,.700,mal(2,(.1,.1,.1),.0001),.001)
kutu(KX-.36,KX+.36,-.30,.02,-.02,.055,mal(0,kab=.010),.014)
# asılı kandilsiz çengel, duvar dibinde testi ve kürek sapı
kup(.02,-.16,.70); kutu(-.014,.014,-.014,.014,0,1.05,mal(6,ACIK,.002),.006,M=Matrix.Translation((2.36,-.10,.02))@Matrix.Rotation(-.10,4,'X')@Matrix.Rotation(-.13,4,'Y'))
# ── kamera, ay ──
BOY=1.72; ORAN=1760/900; c=bpy.data.cameras.new('k'); c.type='ORTHO'; c.sensor_fit='VERTICAL'; c.ortho_scale=BOY; k=bpy.data.objects.new('k',c); S.collection.objects.link(k); S.camera=k; EG=math.radians(10); en=BOY*ORAN
hd=Vector((.06+en/2,-.1,.80)); k.location=hd+Vector((0,-3*math.cos(EG),3*math.sin(EG))); k.rotation_euler=(math.pi/2-EG,0,0)
l=bpy.data.lights.new('ay','SUN'); l.energy=1.15; l.angle=.03; l.color=(.50,.66,1); o=bpy.data.objects.new('ay',l); S.collection.objects.link(o); o.rotation_euler=(math.radians(52),0,math.radians(-34))
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; b=S.world.node_tree.nodes['Background']; b.inputs[0].default_value=(.10,.16,.30,1); b.inputs[1].default_value=.22
S.cycles.samples=ORN; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'
v=S.view_layers[0]; v.use_pass_diffuse_color=True; v.use_pass_normal=True; v.use_pass_z=True; v.use_pass_ambient_occlusion=True
S.use_nodes=True; T_=S.node_tree; N,L=T_.nodes,T_.links; N.clear(); r=N.new('CompositorNodeRLayers'); cm=N.new('CompositorNodeComposite'); L.new(r.outputs['Image'],cm.inputs[0])
def cik(ad,s):
    f=N.new('CompositorNodeOutputFile'); f.base_path=yol; f.file_slots[0].path=ad+'-'; f.format.file_format='OPEN_EXR'; f.format.color_depth='32'; L.new(s,f.inputs[0])
cik('renk',r.outputs['DiffCol']); cik('yon',r.outputs['Normal']); cik('der',r.outputs['Depth']); cik('ao',r.outputs['AO'])
S.render.filepath=f'{yol}/ay.png'; bpy.ops.render.render(write_still=True)
def oku(ad): i=bpy.data.images.load(f'{yol}/{ad}-0001.exr'); i.colorspace_settings.name='Non-Color'; p=np.empty(W*H*4,'f4'); i.pixels.foreach_get(p); return p.reshape(H,W,4)
R_,Y_,D_,A_=oku('renk'),oku('yon'),oku('der'),oku('ao'); n=Y_[...,:3]; yx=n[...,0]; yy=n[...,2]*math.cos(EG)+(-n[...,1])*(-math.sin(EG))*-1*0+n[...,1]*math.sin(EG); d=D_[...,0]; print('derinlik',d.min(),np.percentile(d,1),np.percentile(d,99),d.max())
d0,d1=2.35,3.15; dn=np.clip((d1-d)/(d1-d0),0,1)
def yaz(ad,x): i=bpy.data.images.new(ad,W,H,alpha=False); i.colorspace_settings.name='Non-Color'; q=np.ones((H,W,4),'f4'); q[...,:3]=x; i.pixels.foreach_set(q.ravel()); i.filepath_raw=f'{yol}/{ad}.png'; i.file_format='PNG'; i.save()
srgb=lambda x: np.where(x<.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
yaz('renk',np.clip(srgb(np.clip(R_[...,:3]*(.35+.65*A_[...,:1]),0,1)),0,1)); yaz('yon',np.stack([yx*.5+.5,yy*.5+.5,dn],-1)); print('SOKAK TAMAM')
