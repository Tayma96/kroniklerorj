# Hanın içi, iki kadraj: blender -b --python han-ici.py -- <cikti kökü> <en> <ornek> <salon|sofra>
# Işık üç ayrı katmanda yazılır (ateş, kandil, gök): <kök>_{gece,gunduz}_{kis,har}.png. "kis" sönük, "har" parlak ateştir;
# ekran ikisini üst üste geçirerek ocağın titremesini duvara, halıya ve bakıra gerçekten düşürür (lib/online/han-mekan.tsx).
# HAN_KLASOR: Poly Haven dokuları (doku/), modelleri (model/), han-kilim.py çıktıları ve alev.png'nin durduğu klasör.
import bpy,math,random,sys,json,os
from mathutils import Vector
arg=sys.argv[sys.argv.index('--')+1:]
out=arg[0]; W=int(arg[1]); SAMP=int(arg[2]); KADRAJ=arg[3] if len(arg)>3 else 'salon'
R=os.path.join(os.environ.get('HAN_KLASOR','.'),'')
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
def img(p,data=False):
    i=bpy.data.images.load(R+p,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def tas(ad,t,olcek,ton=(1,1,1,1),koyu=1.0,bump=.6):
    m=bpy.data.materials.new(ad); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(olcek,)*3; l.new(tc.outputs['Object'],mp.inputs[0])
    def tx(f,d):
        x=n.new('ShaderNodeTexImage'); x.image=img(f'tex/{t}/{f}.jpg',d); x.projection='BOX'; x.projection_blend=.15; l.new(mp.outputs[0],x.inputs[0]); return x
    d=tx('diff',False); mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=tuple(c*koyu for c in ton[:3])+(1,)
    l.new(d.outputs[0],mx.inputs[6])
    # is ve nem lekesi
    no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.7; no.inputs['Detail'].default_value=6; l.new(tc.outputs['Object'],no.inputs[0])
    cr=n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.35; cr.color_ramp.elements[0].color=(.45,.42,.4,1); cr.color_ramp.elements[1].position=.65; l.new(no.outputs[0],cr.inputs[0])
    m2=n.new('ShaderNodeMix'); m2.data_type='RGBA'; m2.blend_type='MULTIPLY'; m2.inputs[0].default_value=.7; l.new(mx.outputs[2],m2.inputs[6]); l.new(cr.outputs[0],m2.inputs[7]); l.new(m2.outputs[2],b.inputs['Base Color'])
    l.new(tx('rough',True).outputs[0],b.inputs['Roughness'])
    bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.05; l.new(tx('disp',True).outputs[0],bu.inputs['Height']); l.new(bu.outputs[0],b.inputs['Normal'])
    return m
KES=tas('kesme','medieval_blocks_03',.42,(1.35,1.12,.86),1.25); TON=tas('tonoz','yellow_stone_wall',.4,(1,.86,.68),.8); ZEM=tas('zemin','red_sandstone_pavement',.4,(1.2,1.05,.9),1.2,.35); AH=tas('ahsap','weathered_brown_planks',.8,(.8,.6,.45),.8)
def duz(ad,c,r=.8,met=0,emi=0):
    m=bpy.data.materials.new(ad); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=met
    if emi: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emi
    return m
def metal(ad,c,koyu,r):   # dövme maden: çekiç izi, kararmış çukur, el değen yerde parlaklık
    m=duz(ad,c,r,1); n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord')
    v=n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=26; l.new(tc.outputs['Object'],v.inputs['Vector']); bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.22; bu.inputs['Distance'].default_value=.006; l.new(v.outputs['Distance'],bu.inputs['Height']); l.new(bu.outputs[0],b.inputs['Normal'])
    q=n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=7; q.inputs['Detail'].default_value=8; l.new(tc.outputs['Object'],q.inputs['Vector']); cr=n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.36; cr.color_ramp.elements[1].position=.62; cr.color_ramp.elements[0].color=(*koyu,1); cr.color_ramp.elements[1].color=(*c,1); l.new(q.outputs[0],cr.inputs[0]); l.new(cr.outputs[0],b.inputs['Base Color'])
    mr=n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7; mr.inputs['To Min'].default_value=r+.24; mr.inputs['To Max'].default_value=r-.06; l.new(q.outputs[0],mr.inputs[0]); l.new(mr.outputs[0],b.inputs['Roughness']); return m
BAKIR=metal('bakir',(.56,.27,.12),(.16,.075,.04),.3); PIRINC=metal('pirinc',(.62,.42,.16),(.2,.13,.05),.28); DEMIR=duz('demir',(.05,.045,.04),.6,.8); IS=duz('is',(.012,.01,.008),.95)
def dokuma(ad,f):
    m=bpy.data.materials.new(ad); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    x=n.new('ShaderNodeTexImage'); x.image=img(f'tex/{f}.png'); l.new(x.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; b.inputs['Sheen Weight'].default_value=.3
    bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.01; l.new(x.outputs[0],bu.inputs['Height']); l.new(bu.outputs[0],b.inputs['Normal']); return m
DOK={k:dokuma(k,k) for k in('hali','kilim1','kilim2','yastik1','yastik2')}
def mesh(ad,v,f,mat,smooth=False,uv=None):
    me=bpy.data.meshes.new(ad); me.from_pydata(v,[],f); me.materials.append(mat); me.update()
    if uv:
        u=me.uv_layers.new()
        for lo in me.loops: u.data[lo.index].uv=uv[lo.vertex_index]
    if smooth:
        for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new(ad,me); col.objects.link(o); return o
def kutu(x0,x1,y0,y1,z0,z1,mat,bev=.02):
    v=[(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)]
    o=mesh('k',v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],mat)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def sivri(a,z0,n=14,c=.25):
    k=c*a; RR=a+k; t=math.acos(k/RR)
    sol=[(k-RR*math.cos(t*i/n),z0+RR*math.sin(t*i/n)) for i in range(n+1)]
    return sol+[(-x,z) for x,z in reversed(sol[:-1])]
def serit(ic,dis,y0,y1,mat):   # iki profil arasında kalın bant (x-z düzleminde), y boyunca
    n=len(ic); v=[]
    for y in(y0,y1):
        v+=[(x,y,z) for x,z in ic]+[(x,y,z) for x,z in dis]
    f=[]; T=2*n
    for i in range(n-1):
        f+=[(i,i+1,n+i+1,n+i),(T+i+1,T+i,T+n+i,T+n+i+1),(i,T+i,T+i+1,i+1),(n+i,n+i+1,T+n+i+1,T+n+i)]
    f+=[(0,n,T+n,T),(n-1,T+n-1,T+2*n-1,2*n-1)]
    return mesh('serit',v,f,mat)
A=2.75; ZB=3.0; BOY=3.3; N=4; Y0=-2.2; D=Y0+BOY*N   # orta sahın
prof=sivri(A,ZB); genis=sivri(A+.35,ZB)
FEN=2   # aydınlık feneri olan açıklık
for i in range(N):
    y0=Y0+i*BOY; y1=y0+BOY
    if i==FEN:
        ya,yb=y0+.95,y1-.95
        serit(prof,genis,y0,ya,TON); serit(prof,genis,yb,y1,TON)
        sol=[p for p in prof[:15] if p[0]<-.55]; 
        for s in(1,-1):
            ic=[(p[0]*s,p[1]) for p in sol]; ds=[(q[0]*s,q[1]) for q in genis[:len(sol)]]
            o=serit(ic,ds,ya,yb,TON)
            kutu(*(sorted((.55*s,.8*s))),ya-.1,yb+.1,sol[-1][1]-.05,8.2,KES)
        kutu(-.8,.8,ya-.25,ya,5.95,8.2,KES); kutu(-.8,.8,yb,yb+.25,5.95,8.2,KES)
    else: serit(prof,genis,y0,y1,TON)
for i in range(N+1):   # kaburga kemer ve ayaklar
    y=Y0+i*BOY
    serit(sivri(A-.32,ZB,14),sivri(A+.05,ZB,14),y-.32,y+.32,KES)
    for s in(1,-1):
        kutu(*sorted((s*(A-.36),s*(A+.55))),y-.42,y+.42,-.1,ZB-.16,KES,.03)
        kutu(*sorted((s*(A-.46),s*(A+.55))),y-.5,y+.5,ZB-.18,ZB+.02,KES,.04)
def yankemer(s,y0,y1):   # ayaklar arası sivri kemerli duvar
    a=(y1-y0-.84)/2; m=(y0+y1)/2; p=sivri(a,1.45,12)
    n=len(p); v=[]
    for x in(s*(A-.1),s*(A+.45)):
        v+=[(x,m+q,z) for q,z in p]+[(x,m+q,3.6) for q,_ in p]
    T=2*n; f=[]
    for i in range(n-1): f+=[(i,i+1,n+i+1,n+i),(T+i+1,T+i,T+n+i,T+n+i+1),(i,T+i,T+i+1,i+1)]
    mesh('yk',v,f,KES)
for i in range(N):
    for s in(1,-1): yankemer(s,Y0+i*BOY,Y0+(i+1)*BOY)
# yan sahın: dış duvar ve tavan
for s in(1,-1):
    kutu(*sorted((s*5.6,s*6)),Y0,D,0,4.2,TON,0); kutu(*sorted((s*(A+.3),s*6)),Y0,D,3.7,4.1,TON,0)
kutu(-6.2,6.2,Y0-2,D+1,-.3,0,ZEM,0)
# sekiler (sedir yeri): ahşap alınlı taş yükselti, kilim ve minder
SX=1.62
for s in(1,-1):
    kutu(*sorted((s*SX,s*5.6)),Y0-.5,D-.9,0,.42,KES,.03); kutu(*sorted((s*(SX-.05),s*(SX+.16))),Y0-.5,D-.9,.38,.47,AH,.015)
def yaygi(x0,x1,y0,y1,z,mat,dal=.012,don=False):
    nx,ny=24,48; v=[];uv=[]
    for j in range(ny+1):
        for i in range(nx+1):
            u,w=i/nx,j/ny; v.append((x0+(x1-x0)*u+.012*math.sin(w*9),y0+(y1-y0)*w+.015*math.sin(u*7+1),z+dal*(math.sin(u*11+w*5)*math.sin(w*17+x0)+1))); uv.append((w,u) if don else (u,w))
    return mesh('yaygi',v,[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)],mat,True,uv)
yaygi(-1.12,1.12,1.0,7.6,.012,DOK['hali'])
for s in(1,-1):
    for i in range(N):
        y=Y0+i*BOY; yaygi(*sorted((s*(SX+.2),s*(A+1.5))),y+.5,y+BOY-.5,.435,DOK['kilim1' if (i+(s>0))%2 else 'kilim2'],.01,True)
def minder(x,y,z,gx,gy,gz,mat,rot=(0,0,0)):
    nu,nv=32,18; v=[];uv=[]; sg=lambda q,e:math.copysign(abs(q)**e,q)
    ince=min(range(3),key=lambda k:(gx,gy,gz)[k])
    for a in range(nv+1):
        t=-math.pi/2+math.pi*a/nv
        for b in range(nu+1):
            u=2*math.pi*b/nu; p=[0,0,0]; e=[k for k in range(3) if k!=ince]
            p[e[0]]=sg(math.cos(t),.5)*sg(math.cos(u),.38); p[e[1]]=sg(math.cos(t),.5)*sg(math.sin(u),.38); p[ince]=sg(math.sin(t),.8)*(.75+.25*(1-max(abs(p[e[0]]),abs(p[e[1]]))**2))
            v.append((p[0]*gx/2,p[1]*gy/2,p[2]*gz/2)); uv.append((p[e[0]]*.49+.5,p[e[1]]*.49+.5))
    f=[(a*(nu+1)+b,a*(nu+1)+b+1,(a+1)*(nu+1)+b+1,(a+1)*(nu+1)+b) for a in range(nv) for b in range(nu)]
    o=mesh('minder',v,f,mat,True,uv); o.location=(x,y,z); o.rotation_euler=rot; return o
for s in(1,-1):
    for i in range(N):
        y=Y0+i*BOY
        for k in range(3):
            yy=y+.85+k*.8
            minder(s*(A-.35),yy,.53,.62,.68,.2,DOK['yastik1' if (i+k)%2 else 'yastik2'],(0,0,random.uniform(-.08,.08)))
        # ayağa yaslı yastık
        minder(s*(A-.46),y+.02+BOY,.72,.2,.6,.5,DOK['yastik2' if i%2 else 'yastik1'],(0,s*.22,0))
# dip duvar ve ocak
oc=sivri(.95,1.05,14); n=len(oc)
ust=[(max(-5.9,min(5.9,x*6.4)),7) for x,_ in oc]
v=[];T=2*n
# dip duvarı: üç parça + kemer üstü
kutu(-6,-.95,D-.5,D+.4,0,7,KES,0); kutu(.95,6,D-.5,D+.4,0,7,KES,0)
v=[(x,D-.5,z) for x,z in oc]+[(x,D-.5,7) for x,_ in oc]+[(x,D+.4,z) for x,z in oc]+[(x,D+.4,7) for x,_ in oc]
f=[]
for i in range(n-1): f+=[(i,i+1,n+i+1,n+i),(i,T+i,T+i+1,i+1)]
mesh('ockemer',v,f,KES)
kutu(-1.2,1.2,D+.35,D+.6,-.1,3.2,IS,0)
serit(sivri(.97,1.05),sivri(1.24,1.05),D-.68,D-.45,KES)
for s in(1,-1): kutu(*sorted((s*.97,s*1.24)),D-.68,D-.45,0,1.05,KES,.02)
kutu(-1.45,1.45,D-1.25,D-.4,0,.2,KES,.03)
PEN=[]
CAMP=duz('gok',(.30,.42,.75),.9,0,1.1)
for q in(1,-1):
    p=sivri(.24,3.95,10); x0=q*2.05
    v=[(x0+a,D-.515,z) for a,z in p]+[(x0+.24,D-.515,3.35),(x0-.24,D-.515,3.35)]
    mesh('pencere',v,[tuple(range(len(v)))],CAMP)
    serit([(x0+a,z) for a,z in sivri(.24,3.95,10)],[(x0+a,z) for a,z in sivri(.36,3.95,10)],D-.62,D-.49,KES)
    for e in(1,-1): kutu(*sorted((x0+e*.24,x0+e*.36)),D-.62,D-.49,3.3,3.95,KES,.01)
    kutu(x0-.4,x0+.4,D-.66,D-.49,3.22,3.35,KES,.01)
    for k in(-.08,.08): kutu(x0+k-.012,x0+k+.012,D-.56,D-.53,3.35,4.2,DEMIR,0)
    kutu(x0-.24,x0+.24,D-.56,D-.53,3.72,3.745,DEMIR,0); PEN.append((x0,D-.52,3.8))
# yaşmak: konik davlumbaz
hv=[];hf=[];ns=20;kat=[(1.32,2.42,.62),(1.36,2.55,.66),(1.2,2.68,.58),(.55,4.3,.3),(.0,5.0,.02)]
for r,z,dy in kat:
    for k in range(ns+1):
        a=math.pi*k/ns; hv.append((-r*math.cos(a),D-.5-dy*math.sin(a),z))
for j in range(len(kat)-1):
    for k in range(ns): i=j*(ns+1)+k; hf.append((i,i+1,i+ns+2,i+ns+1))
mesh('yasmak',hv,hf,KES)
# odun, köz, alev
for k in range(7):
    bpy.ops.mesh.primitive_cylinder_add(radius=random.uniform(.05,.08),depth=random.uniform(.7,1.0),location=(random.uniform(-.25,.25),D-.12+random.uniform(-.1,.1),.3+k*.055),rotation=(random.uniform(-.2,.2),math.pi/2+random.uniform(-.35,.35),random.uniform(-.6,.6))); bpy.context.object.data.materials.append(AH if k>3 else IS)
KOZ=duz('koz',(1,.16,.02),.9,0,9)
for k in range(60):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(.02,.05),subdivisions=1,location=(random.gauss(0,.3),D-.12+random.gauss(0,.1),.23+random.random()*.05)); bpy.context.object.data.materials.append(KOZ if k%3 else IS)
def isik(ad,tip,loc,guc,renk,boy=.2,**k):
    d=bpy.data.lights.new(ad,tip); d.energy=guc; d.color=renk
    if tip=='AREA': d.size=boy
    else: d.shadow_soft_size=boy
    o=bpy.data.objects.new(ad,d); o.location=loc; col.objects.link(o); o.lightgroup=k.get('grup','kandil'); return o
isik('ocak','POINT',(0,D-.8,.7),430,(1,.42,.13),.2,grup='ates'); isik('ocak2','POINT',(0,D-.1,.8),90,(1,.4,.1),.25,grup='ates')
# kandiller: zincirli pirinç kâse, camda alev
KN=[]
def torna(pr,mat,loc,ns=28):
    v=[];f=[]
    for r,z in pr:
        for k in range(ns): a=2*math.pi*k/ns; v.append((loc[0]+r*math.cos(a),loc[1]+r*math.sin(a),loc[2]+z))
    for j in range(len(pr)-1):
        for k in range(ns): q=(k+1)%ns; f.append((j*ns+k,j*ns+q,(j+1)*ns+q,(j+1)*ns+k))
    return mesh('torna',v,f,mat,True)
CAM=duz('cam',(1,.62,.26),.3,0,5.5); FIT=duz('fitil',(1,.7,.3),.5,0,45)
def kandil(x,y,z,ust,guc=34,olc=1):
    torna([(.02*olc,-.2*olc),(.05*olc,-.19*olc),(.04*olc,-.15*olc),(.13*olc,-.08*olc),(.17*olc,0),(.16*olc,.015*olc),(.12*olc,-.06*olc)],PIRINC,(x,y,z))
    torna([(.07*olc,-.05*olc),(.115*olc,.02*olc),(.09*olc,.1*olc),(.13*olc,.2*olc)],CAM,(x,y,z))
    for k in range(3):
        a=2*math.pi*k/3+.3; p=Vector((x+.165*olc*math.cos(a),y+.165*olc*math.sin(a),z)); q=Vector((x,y,z+.75*olc)); yon=q-p
        bpy.ops.mesh.primitive_cylinder_add(radius=.006,depth=yon.length,location=(p+q)/2); o=bpy.context.object; o.rotation_euler=yon.to_track_quat('Z','Y').to_euler(); o.data.materials.append(DEMIR)
    bpy.ops.mesh.primitive_cylinder_add(radius=.009,depth=ust-z-.75*olc,location=(x,y,(ust+z+.75*olc)/2)); bpy.context.object.data.materials.append(DEMIR)
    isik('kan','POINT',(x,y,z+.32*olc),guc,(1,.6,.27),.06); isik('kan2','POINT',(x,y,z-.35*olc),guc*.35,(1,.6,.27),.1); KN.append((x,y,z+.08*olc))
kandil(-1.5,Y0+BOY*1.75,3.0,5.5,30); kandil(1.5,Y0+BOY*1.75,3.0,5.5,30)
kandil(-1.42,Y0+BOY*3.05,3.0,5.5,24); kandil(1.42,Y0+BOY*3.05,3.0,5.5,24)
for s in(1,-1):
    for i in(1,2,3): kandil(s*4.1,Y0+BOY*(i+.5),2.35,3.75,15,.9)
# modeller
def model(ad,loc,olc=1,rot=0):
    with bpy.data.libraries.load(R+f'model/{ad}/{ad}.blend') as (a,b): b.objects=[x for x in a.objects]
    obs=[o for o in b.objects if o and o.type=='MESH']; e=bpy.data.objects.new(ad,None); col.objects.link(e)
    for o in obs:
        col.objects.link(o)
        if o.parent is None or o.parent not in obs: o.parent=e
    bpy.context.view_layer.update(); mn=min((o.matrix_world@Vector(c)).z for o in obs for c in o.bound_box)
    e.location=(loc[0],loc[1],loc[2]-mn*olc); e.scale=(olc,)*3; e.rotation_euler=(0,0,rot); return e
# orta sofra: kasnak üstünde bakır sini
def sini(x,y,z,r):
    torna([(0,0),(r*.9,0),(r*.94,.012),(r,.04),(r*1.01,.04),(r*.95,.005),(0,-.006)],BAKIR,(x,y,z),48)
    torna([(r*.55,-.2),(r*.6,-.2),(r*.6,-.02),(r*.55,-.02)],AH,(x,y,z))
sini(0,4.4,.24,.55)
def dene(*a,**k):
    try: model(*a,**k)
    except Exception as e: print('MODEL',a[0],e)

def kase(x,y,z,o=1): torna([(.0,0),(.03*o,0),(.032*o,.012*o),(.07*o,.045*o),(.078*o,.07*o),(.072*o,.068*o),(.05*o,.035*o),(0,.022*o)],BAKIR,(x,y,z))
def ibrik(x,y,z,o=1):
    torna([(0,0),(.07*o,0),(.12*o,.07*o),(.125*o,.13*o),(.08*o,.21*o),(.035*o,.27*o),(.032*o,.36*o),(.055*o,.4*o),(.03*o,.43*o),(.012*o,.47*o),(0,.48*o)],BAKIR,(x,y,z))
    bpy.ops.mesh.primitive_torus_add(major_radius=.09*o,minor_radius=.011*o,location=(x+.1*o,y,z+.24*o),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(BAKIR)
ibrik(-.2,4.55,.25); [kase(x,yy,.25) for x,yy in(((.0,4.42),(.37,4.38),(-.36,4.33)) if KADRAJ=='sofra' else [(.12+.17*math.cos(a),4.32+.17*math.sin(a)) for a in(.2,1.7,3.6,5)])]
dene('brass_pot_01',(-1.02,D-1.5,.0),1.2); dene('brass_vase_01',(1.32,D-1.0,.2),1); torna([(0,0),(.1,0),(.19,.15),(.2,.28),(.13,.42),(.07,.48),(.09,.54),(.06,.54),(.05,.47)],duz('testi',(.36,.15,.07),.85),(-1.42,D-1.0,.2)); dene('wicker_basket_01',(1.95,D-1.6,.47),1); dene('brass_pan_01',(.95,D-1.45,0),1)
sini(-2.45,Y0+BOY*1.5+.3,.68,.34); sini(2.5,Y0+BOY*2.5,.68,.34); kase(-2.5,Y0+BOY*1.5+.3,.69); kase(-2.35,Y0+BOY*1.5+.2,.69); ibrik(2.5,Y0+BOY*2.5,.69,.8)
# sofra kadrajı: çevresinde altı minder, üstünde çanak, zarlar, hurma tabağı ve mum
SOF=(0,4.4); MIN=[(-.98,.50),(0,.98),(.98,.50),(-.80,-.56),(0,-.92),(.80,-.56)]
if KADRAJ=='sofra':
    for i,(x,yy) in enumerate(MIN): minder(SOF[0]+x,SOF[1]+yy,.085,.56,.56,.15,DOK['yastik1' if i%2 else 'yastik2'],(0,0,-math.atan2(x,yy)+(.05 if i%2 else -.04)))
    TOP=duz('toprak',(.33,.12,.055),.7); KEM=duz('kemik',(.78,.68,.5),.42); BEN=duz('benek',(.03,.018,.012),.6)
    torna([(0,.004),(.05,.004),(.055,.014),(.105,.05),(.125,.085),(.117,.087),(.095,.055),(.05,.025),(0,.02)],TOP,(.2,4.13,.25),40)
    def zar(x,y,z,a,ust):
        bpy.ops.mesh.primitive_cube_add(size=.046,location=(x,y,z),rotation=(0,0,a)); o=bpy.context.object; o.data.materials.append(KEM); q=o.modifiers.new('b','BEVEL'); q.width=.006; q.segments=3
        G={1:[(0,0)],3:[(-1,-1),(0,0),(1,1)],5:[(-1,-1),(-1,1),(0,0),(1,-1),(1,1)],4:[(-1,-1),(-1,1),(1,-1),(1,1)],6:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)]}
        def ben(p):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.0048,segments=10,ring_count=6,location=o.matrix_world@Vector(p)); bpy.context.object.data.materials.append(BEN)
        bpy.context.view_layer.update()
        for u,v_ in G[ust]: ben((u*.0125,v_*.0125,.0225))
        for u,v_ in G[7-ust] if 7-ust in G else G[3]: ben((u*.0125,-.0225,v_*.0125))
    zar(-.07,4.08,.275,.35,5); zar(.005,4.17,.275,-.5,6); zar(-.15,4.18,.275,.9,3)
    torna([(0,0),(.06,0),(.1,.012),(.135,.03),(.13,.032),(.09,.018),(0,.012)],BAKIR,(.24,4.63,.25),40); HUR=duz('hurma',(.09,.028,.012),.28)
    for k in range(17):
        a=k*2.4; rr=.025*math.sqrt(k); bpy.ops.mesh.primitive_uv_sphere_add(radius=.019,segments=14,ring_count=8,location=(.24+rr*math.cos(a),4.63+rr*math.sin(a),.283+.016*(k<6)),rotation=(random.random(),0,a)); bpy.context.object.scale=(1.6,1,.9); bpy.context.object.data.materials.append(HUR)
    torna([(0,0),(.075,0),(.08,.012),(.03,.03),(.018,.06),(.024,.1),(.016,.14),(.05,.165),(.045,.17),(.0,.165)],PIRINC,(-.02,4.72,.25),32); BAL=duz('balmumu',(.75,.56,.3),.5); BAL.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.4
    torna([(.021,.16),(.021,.235),(.017,.243),(.008,.238),(0,.238)],BAL,(-.02,4.72,.25),20); isik('mum','POINT',(-.02,4.70,.56),5.5,(1,.58,.24),.02)
# duvarda kilim ve alçak ışık
for s in(1,-1):
    o=yaygi(0,1.1,0,2.0,0,DOK['kilim1' if s>0 else 'kilim2'],.008); o.rotation_euler=(math.pi/2,0,0); o.location=(s*2.05-.55,D-.53,1.35)
# gök: pencerelerden ve aydınlık fenerinden inen soğuk ışık; gölgeleri o doldurur
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.30,.48,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55; w.lightgroup='gok'
ay=isik('ay','AREA',(0,Y0+BOY*2.5,8.6),420,(.55,.74,1),1.0,grup='gok'); ay.data.shape='RECTANGLE'; ay.data.size=1; ay.data.size_y=1.3; ay.data.spread=math.radians(46)
for x0,yy,z in PEN:
    o=isik('pen','AREA',(x0,D-.72,3.95),75,(.55,.74,1),.4,grup='gok'); o.data.spread=math.radians(42); o.rotation_euler=(Vector((x0*.18,D-5.2,0))-o.location).to_track_quat('-Z','Y').to_euler()
on=isik('on','AREA',(0,-1.6,5.0),34,(.42,.6,1),3,grup='gok'); on.rotation_euler=(math.radians(28),0,0)
for o in col.all_objects:
    if o.type=='MESH' and o.data.materials: o.lightgroup={'koz':'ates','cam':'kandil','fitil':'kandil','gok':'gok'}.get(o.data.materials[0].name,'')
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co; cam.sensor_fit='VERTICAL'; cam.sensor_height=36; cam.dof.use_dof=True
if KADRAJ=='sofra':
    co.location=(0,1.75,2.0); co.rotation_euler=(math.radians(90-45),0,0); cam.angle=math.radians(80); cam.dof.focus_distance=3.1; cam.dof.aperture_fstop=2.0
else:
    co.location=(0,-2.0,2.35); co.rotation_euler=(math.radians(90),0,0); cam.angle=math.radians(74); cam.shift_y=-.315; cam.dof.focus_distance=9; cam.dof.aperture_fstop=5.6
H=round(W*2.1); sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100
sc.render.engine='CYCLES'; sc.cycles.samples=SAMP; sc.cycles.use_denoising=False; sc.cycles.max_bounces=7; sc.cycles.sample_clamp_indirect=6; sc.cycles.use_light_tree=True
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update()
y=lambda p:[round(v,4) for v in((lambda q:(q.x,1-q.y,(1/q.z)))(wc(sc,co,Vector(p))))]
json.dump({'kandil':[y(p) for p in KN],'ocak':y((0,D-.2,.24)),'ocakUst':y((0,D-.2,1.3)),'pencere':[y(p) for p in PEN],'pencereYer':[y((p[0]*.18,D-5.2,0)) for p in PEN],'sofra':y((0,4.4,.25)),'mum':y((-.02,4.72,.52)),'ibrik':y((-.32,4.55,.6)),'minder':[y((x,4.4+q,.16)) for x,q in MIN]},open(out+'_nokta.json','w'))
vl=bpy.context.view_layer; vl.cycles.denoising_store_passes=True
for g in('ates','kandil','gok'): vl.lightgroups.add(name=g)
sc.use_nodes=True; nt=sc.node_tree; nt.nodes.clear(); rl=nt.nodes.new('CompositorNodeRLayers'); fo=nt.nodes.new('CompositorNodeOutputFile')
fo.base_path=os.path.dirname(os.path.abspath(out)); fo.format.file_format='OPEN_EXR'; fo.format.color_depth='16'; fo.file_slots.clear()
for g in('ates','kandil','gok'):
    dn=nt.nodes.new('CompositorNodeDenoise'); nt.links.new(rl.outputs['Combined_'+g],dn.inputs[0]); nt.links.new(rl.outputs['Denoising Normal'],dn.inputs[1]); nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs[2])
    fo.file_slots.new(os.path.basename(out)+'_'+g+'_'); nt.links.new(dn.outputs[0],fo.inputs[-1])
cp=nt.nodes.new('CompositorNodeComposite'); nt.links.new(rl.outputs[0],cp.inputs[0])
if len(arg)>4:   # yalnız bir köşeyi dene: x0,x1,y0,y1 (0..1, alttan)
    sc.render.use_border=True; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=map(float,arg[4].split(','))
sc.render.filepath=out+'_ham.png'; bpy.ops.render.render(write_still=True)
