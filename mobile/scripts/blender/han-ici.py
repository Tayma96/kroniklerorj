# Hanın içi (assets/arka/han_ic.webp): blender -b --python han-ici.py -- <cikti.png> <en> <ornek> 0
# HAN_KLASOR: Poly Haven dokuları (doku/), modelleri (model/), han-kilim.py çıktıları ve alev.png'nin durduğu klasör.
import bpy,math,random,sys,json,os
from mathutils import Vector
arg=sys.argv[sys.argv.index('--')+1:]
out=arg[0]; W=int(arg[1]); SAMP=int(arg[2])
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
BAKIR=duz('bakir',(.52,.25,.11),.33,1); PIRINC=duz('pirinc',(.62,.42,.16),.3,1); DEMIR=duz('demir',(.05,.045,.04),.6,.8); IS=duz('is',(.012,.01,.008),.95)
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
AL=bpy.data.materials.new('alev'); AL.use_nodes=True; nn=AL.node_tree.nodes; ll=AL.node_tree.links; nn.clear()
o_=nn.new('ShaderNodeOutputMaterial'); mix=nn.new('ShaderNodeMixShader'); tr=nn.new('ShaderNodeBsdfTransparent'); em=nn.new('ShaderNodeEmission'); em.inputs[1].default_value=7
ti=nn.new('ShaderNodeTexImage'); ti.image=bpy.data.images.load(R+'alev.png'); ll.new(ti.outputs[0],em.inputs[0]); ll.new(ti.outputs[1],mix.inputs[0]); ll.new(tr.outputs[0],mix.inputs[1]); ll.new(em.outputs[0],mix.inputs[2]); ll.new(mix.outputs[0],o_.inputs[0])
for x,y,w,h in((-.02,D-.2,.8,1.05),(-.27,D-.1,.55,.7),(.27,D-.12,.55,.78)):
    mesh('alev',[(x-w/2,y,.27),(x+w/2,y,.27),(x+w/2,y,.27+h),(x-w/2,y,.27+h)],[(0,1,2,3)],AL,False,[(0,0),(1,0),(1,1),(0,1)])
def isik(ad,tip,loc,guc,renk,boy=.2,**k):
    d=bpy.data.lights.new(ad,tip); d.energy=guc; d.color=renk
    if tip=='AREA': d.size=boy
    else: d.shadow_soft_size=boy
    o=bpy.data.objects.new(ad,d); o.location=loc; col.objects.link(o); return o
isik('ocak','POINT',(0,D-.75,.75),330,(1,.45,.14),.28); isik('ocak2','POINT',(0,D-.1,.8),90,(1,.4,.1),.25)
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
kandil(-1.5,Y0+BOY*1.75,3.0,5.5,60); kandil(1.5,Y0+BOY*1.75,3.0,5.5,60)
kandil(-1.42,Y0+BOY*3.05,3.0,5.5,50); kandil(1.42,Y0+BOY*3.05,3.0,5.5,50)
for s in(1,-1):
    for i in(1,2,3): kandil(s*4.1,Y0+BOY*(i+.5),2.35,3.75,42,.9)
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
ibrik(-.2,4.55,.25); [kase(.12+.17*math.cos(a),4.32+.17*math.sin(a),.25) for a in(.2,1.7,3.6,5)]
dene('brass_pot_01',(-1.02,D-1.5,.0),1.2); dene('brass_vase_01',(1.32,D-1.0,.2),1); torna([(0,0),(.1,0),(.19,.15),(.2,.28),(.13,.42),(.07,.48),(.09,.54),(.06,.54),(.05,.47)],duz('testi',(.36,.15,.07),.85),(-1.42,D-1.0,.2)); dene('wicker_basket_01',(1.95,D-1.6,.47),1); dene('brass_pan_01',(.95,D-1.45,0),1)
sini(-2.45,Y0+BOY*1.5+.3,.68,.34); sini(2.5,Y0+BOY*2.5,.68,.34); kase(-2.5,Y0+BOY*1.5+.3,.69); kase(-2.35,Y0+BOY*1.5+.2,.69); ibrik(2.5,Y0+BOY*2.5,.69,.8)
# duvarda kilim ve alçak ışık
for s in(1,-1):
    o=yaygi(0,1.1,0,2.0,0,DOK['kilim1' if s>0 else 'kilim2'],.008); o.rotation_euler=(math.pi/2,0,0); o.location=(s*2.05-.55,D-.53,1.35)
# gece: fenerden süzülen soğuk ışık
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.16,.24,.42,1); w.node_tree.nodes['Background'].inputs[1].default_value=.5
ay=isik('ay','AREA',(0,Y0+BOY*2.5,8.6),130,(.62,.76,1),1.0); ay.data.shape='RECTANGLE'; ay.data.size=1; ay.data.size_y=1.3; ay.data.spread=math.radians(50)
isik('dolgu','AREA',(0,-1.0,4.3),26,(1,.72,.45),2.5)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); co.location=(0,-2.0,2.35); co.rotation_euler=(math.radians(90),0,0)
cam.sensor_fit='VERTICAL'; cam.sensor_height=36; cam.angle=math.radians(74); cam.shift_y=-.315; sc.camera=co
cam.dof.use_dof=True; cam.dof.focus_distance=9; cam.dof.aperture_fstop=5.6
H=round(W*2.1); sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100
sc.render.engine='CYCLES'; sc.cycles.samples=SAMP; sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=7; sc.cycles.sample_clamp_indirect=6; sc.cycles.use_light_tree=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(arg[3]) if len(arg)>3 else 0
sc.render.image_settings.file_format='PNG'; sc.render.filepath=out
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update()
y=lambda p:[round(v,4) for v in((lambda q:(q.x,1-q.y,(1/q.z)))(wc(sc,co,Vector(p))))]
json.dump({'kandil':[y(p) for p in KN],'ocak':y((0,D-.2,.6)),'fener':y((0,Y0+BOY*2.5,6)),'fenerAlt':y((0,Y0+BOY*2.5,0)),'yasmak':y((0,D-.6,2.5)),'pencere':[y(p) for p in PEN],'sofra':y((0,4.4,.25))},open(R+'nokta.json','w'))
if len(arg)>4: bpy.ops.wm.save_as_mainfile(filepath=arg[4])
bpy.ops.render.render(write_still=True)
