# Armağan sahnesinin nesneleri (sini, kapak, gülabdan): bütün biçim ve malzeme burada kurulur, dış görsel yok; ışığa isteğe bağlı HDRI.
# HDRI=<yol.hdr> blender -b --python armagan-sofra.py -- <sini|kapak|gulabdan> <çıktı.png> <örnek> <ölçek%>
# Kullanılan: gulabdan 72 100 · kapak 56 70 · sini 28 100. Sonra kırpılıp mobile/assets/armagan/*.webp yapılır; tutma noktaları
# mobile/lib/online/armagan-ciz.ts GULABDAN ve SINI'dedir (sini görselinin altında kapak durur).
import bpy,math,random,sys,os
import numpy as np
from mathutils import Vector,noise,Euler
ne,out,orn,olc=sys.argv[sys.argv.index('--')+1:][:4]
random.seed(7);np.random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;R=S.render;R.engine='CYCLES';S.cycles.samples=int(orn);S.cycles.use_denoising=True;S.cycles.device='CPU';S.cycles.max_bounces=8;S.cycles.transmission_bounces=6;R.film_transparent=True
R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';R.filepath=out;R.resolution_percentage=int(olc);R.threads_mode='FIXED';R.threads=3
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Punchy';S.view_settings.exposure=0.2
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True
hd=os.environ.get('HDRI')
nt=W.node_tree;bg=nt.nodes['Background']
if hd and os.path.exists(hd):
    e=nt.nodes.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(hd);m=nt.nodes.new('ShaderNodeHueSaturation');m.inputs['Saturation'].default_value=.35;nt.links.new(e.outputs[0],m.inputs['Color']);g=nt.nodes.new('ShaderNodeMixRGB');g.blend_type='MULTIPLY';g.inputs[0].default_value=1;g.inputs[2].default_value=(1,.80,.58,1);nt.links.new(m.outputs[0],g.inputs[1]);nt.links.new(g.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.30
else: bg.inputs[0].default_value=(.10,.06,.035,1)
def alan(ad,yer,boy,guc,renk,hedef=(0,0,0)):
    l=bpy.data.lights.new(ad,'AREA');l.size=boy;l.energy=guc;l.color=renk;o=bpy.data.objects.new(ad,l);o.location=yer;o.rotation_euler=(Vector(hedef)-Vector(yer)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o)
alan('ana',(-2.6,-1.2,3.4),1.1,150,(1,.80,.56));alan('arka',(1.6,3.2,2.2),1.8,130,(1,.62,.32));alan('dolgu',(2.8,-2.6,1.5),2.4,26,(1,.72,.5))

# ---- malzeme
def mal(ad,renk,rough=.5,metal=0,sss=0,sssr=(1,.4,.2),trans=0,coat=0,ior=1.45):
    m=bpy.data.materials.new(ad);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*renk,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['IOR'].default_value=ior
    if sss:b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=sssr;b.inputs['Subsurface Scale'].default_value=.03
    b.inputs['Transmission Weight'].default_value=trans;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12
    return m
def gur(m,olcek,c1,c2,p1=.35,p2=.65,bump=0,detay=6,bolcek=None,koor='Object'):
    n=m.node_tree;b=n.nodes['Principled BSDF'];t=n.nodes.new('ShaderNodeTexCoord');x=n.nodes.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=olcek;x.inputs['Detail'].default_value=detay;n.links.new(t.outputs[koor],x.inputs['Vector']);r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=p1;r.color_ramp.elements[1].position=p2;r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1);n.links.new(x.outputs['Fac'],r.inputs[0]);n.links.new(r.outputs[0],b.inputs['Base Color'])
    if bump:
        y=n.nodes.new('ShaderNodeTexNoise');y.inputs['Scale'].default_value=bolcek or olcek*3;y.inputs['Detail'].default_value=5;n.links.new(t.outputs[koor],y.inputs['Vector']);u=n.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.01;n.links.new(y.outputs['Fac'],u.inputs['Height']);n.links.new(u.outputs[0],b.inputs['Normal'])
    return m
def rastgele(m,c1,c2):
    n=m.node_tree;b=n.nodes['Principled BSDF'];i=n.nodes.new('ShaderNodeObjectInfo');r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1);n.links.new(i.outputs['Random'],r.inputs[0]);n.links.new(r.outputs[0],b.inputs['Base Color']);return m
# kazıma yükseklik haritası (u: çevre, v: profil boyu 0..1); kuşaklar: (v0,v1,tür)
def kazima(ad,kusak,N=4096,M=1024,adet=36):
    u=np.linspace(0,1,N,endpoint=False)[None,:]*adet;v=np.linspace(0,1,M)[:,None];h=np.ones((M,N),np.float32)
    f=(u%1)-.5
    for v0,v1,tur in kusak:
        y=(v-v0)/(v1-v0);ic=(y>0)&(y<1);yy=y-.5
        for s in (.03,.97): h=np.where(np.abs(y-s)<.030,0,h)
        if tur=='gecme':   # iç içe geçen iki dalga + göbek rozeti
            a=.30*np.cos(2*np.pi*f);k=.052
            h=np.where(ic&(np.abs(yy-a)<k),0,h);h=np.where(ic&(np.abs(yy+a)<k),0,h);d=np.hypot(f,yy*1.0)
            h=np.where(ic&(np.abs(d-.15)<.035),0,h);h=np.where(ic&(d<.055),0,h);d2=np.hypot(np.abs(f)-.5,yy);h=np.where(ic&(np.abs(d2-.15)<.035),0,h);h=np.where(ic&(d2<.055),0,h)
        elif tur=='yaprak': # rumi yaprak dizisi
            d=np.abs(f)/(.42*np.sqrt(np.clip(1-((yy)/.42)**2,0,1))*(1-yy*.9)+1e-3);h=np.where(ic&(np.abs(yy)<.42)&(np.abs(d-.9)<.16),0,h);h=np.where(ic&(np.abs(yy)<.36)&(np.abs(f)<.022),0,h)
            for q in(-.2,-.05,.1): h=np.where(ic&(np.abs(yy-q-np.abs(f)*.8)<.022)&(np.abs(f)<.24),0,h)
        elif tur=='zikzak':
            h=np.where(ic&(np.abs(yy-(np.abs(f)*1.4-.35))<.07),0,h);h=np.where(ic&(np.hypot(f,yy+.12)<.07),0,h)
        elif tur=='dilim':
            h=np.where(ic,np.minimum(h,np.clip(np.abs(np.abs(f)-.5)*7,0,1)),h)
    # yumuşat
    for _ in range(3): h=(h+np.roll(h,1,0)+np.roll(h,-1,0)+np.roll(h,1,1)+np.roll(h,-1,1))/5
    im=bpy.data.images.new(ad,N,M,float_buffer=True,is_data=True);px=np.ones((M,N,4),np.float32);px[...,:3]=h[...,None];im.pixels.foreach_set(px.ravel());return im
def maden(ad,renk,koyu,harita=None,rough=.24,dovme=.22,dolcek=16):
    m=mal(ad,renk,rough,1);n=m.node_tree;L=n.links;b=n.nodes['Principled BSDF'];t=n.nodes.new('ShaderNodeTexCoord')
    # dövme izi
    vo=n.nodes.new('ShaderNodeTexVoronoi');vo.feature='SMOOTH_F1';vo.inputs['Scale'].default_value=dolcek;vo.inputs['Smoothness'].default_value=.35;L.new(t.outputs['Object'],vo.inputs['Vector'])
    b1=n.nodes.new('ShaderNodeBump');b1.inputs['Strength'].default_value=dovme;b1.inputs['Distance'].default_value=.02;L.new(vo.outputs['Distance'],b1.inputs['Height'])
    ins=n.nodes.new('ShaderNodeTexNoise');ins.inputs['Scale'].default_value=4.5;ins.inputs['Detail'].default_value=9;L.new(t.outputs['Object'],ins.inputs['Vector'])
    r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.30;r.color_ramp.elements[1].position=.58;r.color_ramp.elements[0].color=(*koyu,1);r.color_ramp.elements[1].color=(*renk,1);L.new(ins.outputs['Fac'],r.inputs[0])
    rr=n.nodes.new('ShaderNodeMapRange');rr.inputs['From Min'].default_value=.3;rr.inputs['From Max'].default_value=.7;rr.inputs['To Min'].default_value=rough+.20;rr.inputs['To Max'].default_value=rough;L.new(ins.outputs['Fac'],rr.inputs['Value']);L.new(rr.outputs[0],b.inputs['Roughness'])
    son=b1;c=r.outputs[0]
    if harita:
        i=n.nodes.new('ShaderNodeTexImage');i.image=harita;L.new(t.outputs['UV'],i.inputs['Vector']);b2=n.nodes.new('ShaderNodeBump');b2.inputs['Strength'].default_value=.9;b2.inputs['Distance'].default_value=.008;L.new(i.outputs[0],b2.inputs['Height']);L.new(b1.outputs[0],b2.inputs['Normal']);son=b2
        x=n.nodes.new('ShaderNodeMixRGB');x.blend_type='MIX';x.inputs[1].default_value=(koyu[0]*.22,koyu[1]*.18,koyu[2]*.15,1);L.new(i.outputs[0],x.inputs[0]);L.new(c,x.inputs[2]);c=x.outputs[0]
    ao=n.nodes.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.12;x=n.nodes.new('ShaderNodeMixRGB');x.blend_type='MIX';x.inputs[1].default_value=(koyu[0]*.35,koyu[1]*.3,koyu[2]*.25,1);L.new(ao.outputs['AO'],x.inputs[0]);L.new(c,x.inputs[2]);L.new(x.outputs[0],b.inputs['Base Color']);L.new(son.outputs[0],b.inputs['Normal']);return m
# ---- biçim
def ekle(ad,v,f,m,uv=None,duz=True):
    me=bpy.data.meshes.new(ad);me.from_pydata(v,[],f);me.materials.append(m)
    if uv:
        l=me.uv_layers.new();
        for p in me.polygons:
            for k,li in enumerate(p.loop_indices): l.data[li].uv=uv[p.index][k]
    if duz: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.update();o=bpy.data.objects.new(ad,me);S.collection.objects.link(o);return o
def egri(pr,n=10):  # Catmull-Rom; üç aynı nokta sivri köşe
    P=[pr[0]]+list(pr)+[pr[-1]];r=[]
    for i in range(1,len(P)-2):
        a,b,c,d=[np.array(q,float) for q in P[i-1:i+3]]
        for k in range(n):
            t=k/n;r.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    r.append(tuple(pr[-1]));return r
def torna(ad,pr,m,N=160,puruz=0):
    L=[0]
    for i in range(1,len(pr)): L.append(L[-1]+math.hypot(pr[i][0]-pr[i-1][0],pr[i][1]-pr[i-1][1]))
    T=L[-1];v=[];f=[];uv=[]
    for r,z in pr:
        for j in range(N):
            a=2*math.pi*j/N;k=1+puruz*noise.noise(Vector((math.cos(a)*1.3,math.sin(a)*1.3,z*2+r)));v.append((max(r,1e-5)*k*math.cos(a),max(r,1e-5)*k*math.sin(a),z))
    for i in range(len(pr)-1):
        for j in range(N):
            q=(j+1)%N;f.append((i*N+j,i*N+q,(i+1)*N+q,(i+1)*N+j));uv.append(((j/N,L[i]/T),((j+1)/N,L[i]/T),((j+1)/N,L[i+1]/T),(j/N,L[i+1]/T)))
    o=ekle(ad,v,f,m,uv);return o
def kure(r=1,olc=(1,1,1),puruz=0,sik=1.5,bol=3,tohum=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=bol,radius=1);o=bpy.context.object;me=o.data
    for v in me.vertices:
        d=1+puruz*noise.fractal(v.co*sik+Vector((tohum*3.1,tohum,0)),1,2,4);v.co=Vector((v.co.x*olc[0],v.co.y*olc[1],v.co.z*olc[2]))*d*r
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return o
def koy(o,yer,don=(0,0,0),olc=1):
    n=bpy.data.objects.new(o.name,o.data);n.location=yer;n.rotation_euler=don;n.scale=(olc,)*3 if not isinstance(olc,tuple) else olc;S.collection.objects.link(n);return n
def sil(o): bpy.data.objects.remove(o)
rnd=lambda a,b:random.uniform(a,b)
BK=(.86,.40,.22);BKK=(.36,.13,.06)
def kamera(hedef,uz,aci,lens,rx,ry):
    c=bpy.data.cameras.new('k');c.lens=lens;o=bpy.data.objects.new('k',c);S.collection.objects.link(o);S.camera=o;o.location=(hedef[0],hedef[1]-uz*math.cos(aci),hedef[2]+uz*math.sin(aci));o.rotation_euler=(math.pi/2-aci,0,0);R.resolution_x=rx;R.resolution_y=ry
def kapak():
    pr=egri([(.44,0),(.46,.0),(.47,.012),(.455,.03),(.43,.035),(.42,.05),(.415,.09),(.385,.19),(.31,.295),(.19,.365),(.085,.392),(.04,.40),(.030,.412),(.036,.425),(.062,.445),(.070,.472),(.055,.50),(.024,.516),(.012,.530),(.0,.545)])
    return torna('kapak',pr,maden('kb',BK,BKK,kazima('kk',[(.145,.26,'gecme'),(.47,.56,'zikzak')],adet=24),dolcek=22),220)
if ne=='gulabdan':
    P=[(0,0),(.115,0),(.13,.008),(.132,.022),(.10,.045),(.055,.065),(.045,.085),(.06,.105),(.13,.15),(.175,.215),(.185,.285),(.165,.36),(.115,.425),(.062,.47),(.036,.51),(.030,.54),(.046,.556),(.050,.568),(.036,.582),(.024,.60),(.019,.68),(.0155,.78),(.013,.87),(.0125,.915),(.024,.925),(.024,.932),(.016,.940),(.030,.955),(.036,.972),(.032,.990),(.018,1.002),(0,1.006)]
    ALT=(.92,.62,.24)
    torna('g',egri(P),maden('p',ALT,(.40,.20,.06),kazima('gk',[(.265,.40,'yaprak'),(.215,.255,'zikzak'),(.41,.45,'zikzak'),(.475,.52,'dilim')],adet=18),rough=.17,dovme=.05,dolcek=30),220)
    d=kure(.0042,bol=2);d.data.materials.append(mal('dl',(.02,.01,.005),.9))
    for k,(z,r,n) in enumerate([(.955,.0295,10),(.972,.0355,12),(.988,.032,10),(1.0,.018,6)]):
        for j in range(n): a=2*math.pi*(j+.5*(k%2))/n;koy(d,(r*math.cos(a),r*math.sin(a),z))
    sil(d);kamera((0,0,.503),6,.10,170,420,1100)
elif ne=='kapak':
    kapak();kamera((0,0,.235),5.2,math.radians(31),150,900,720)
else:
    pr=egri([(0,.018),(.35,.018),(.62,.018),(.80,.020),(.845,.028),(.875,.055),(.905,.092),(.955,.104),(1.0,.108),(1.035,.112),(1.052,.104),(1.056,.088),(1.045,.075),(1.02,.070),(.97,.062),(.92,.028),(.88,.0),(.60,-.01),(0,-.01)])
    torna('tepsi',pr,maden('tb',BK,BKK,kazima('tk',[(.250,.372,'yaprak'),(.418,.476,'gecme')],N=8192,adet=56),dolcek=13),320)
    # küçük kâse / orta sahan
    kb=maden('kase',BK,BKK,kazima('kk2',[(.30,.44,'zikzak')],N=2048,adet=22),dolcek=26,dovme=.18)
    def kase(x,y,r,h=.52,z=.018):
        o=torna('kase',egri([(0,.02),(.40,.02),(.44,.0),(.50,.0),(.52,.04),(.70,.14),(.88,.33),(.965,.52),(1.0,.56),(1.02,.575),(1.0,.59),(.965,.575),(.93,.52),(.84,.34),(.66,.17),(.4,.09),(0,.08)]),kb,110);o.scale=(r,r,r*h/.58);o.location=(x,y,z);return z+r*h*.80
    # pilav
    zt=kase(0,-.02,.40,.36)
    pil=mal('pilav',(.95,.62,.14),.42,sss=.15,sssr=(1,.5,.12),coat=.2);rastgele(pil,(.80,.27,.012),(.95,.62,.16));
    pt=mal('ptaban',(.80,.42,.06),.6)
    def pz(x,y): q=math.hypot(x,y)/.365;return .185*max(0,1-q**2.3)**.9*(1+.10*noise.noise(Vector((x*7,y*7,2))))
    v=[];f=[];n=70
    for i in range(n+1):
        for j in range(n+1): a=(i/n*2-1)*.37;b=(j/n*2-1)*.37;v.append((a,b-.02,zt+pz(a,b)-.006 if math.hypot(a,b)<.365 else zt-.03))
    for i in range(n):
        for j in range(n):
            q=i*(n+1)+j
            if all(math.hypot(v[t][0],v[t][1]+.02)<.368 for t in (q,q+n+1,q+n+2,q+1)): f.append((q,q+n+1,q+n+2,q+1))
    ekle('pt',v,f,pt)
    tanes=[]
    for k in range(3):
        o=kure(.0068,(2.7,.82,.75),.10,1.2,2,k);
        for q in o.data.vertices:q.co.z+=(k-1)*3.0*q.co.x**2*3
        o.data.materials.append(pil);tanes.append(o)
    for i in range(9500):
        a=rnd(0,6.283);u=math.sqrt(random.random())*.355;x,y=u*math.cos(a),u*math.sin(a);e=.004
        nx=Vector((-(pz(x+e,y)-pz(x-e,y))/(2*e),-(pz(x,y+e)-pz(x,y-e))/(2*e),1)).normalized();q=nx.to_track_quat('Z','Y').to_euler();o=koy(random.choice(tanes),(x,y-.02,zt+pz(x,y)+rnd(-.003,.006)));o.rotation_euler=(nx.to_track_quat('Z','X')@Euler((rnd(-.35,.35),rnd(-.35,.35),rnd(0,6.28))).to_quaternion()).to_euler();s=rnd(.8,1.2);o.scale=(s,s,s)
    # et, badem, nar tanesi
    et=gur(mal('et',(.2,.07,.03),.36,coat=.45),9,(.035,.010,.004),(.22,.065,.020),.3,.7,.9,8,34)
    ets=[]
    for k in range(4): o=kure(1,(1,.78,.62),.42,1.3,4,k+3);o.data.materials.append(et);ets.append(o)
    for i in range(13):
        a=i*2.399;u=.040+.040*math.sqrt(i)*.95;x,y=u*math.cos(a),u*math.sin(a);koy(ets[i%4],(x,y-.02,zt+pz(x,y)+.018),(rnd(-.4,.4),rnd(-.4,.4),rnd(0,6)),rnd(.032,.046))
    bd=gur(mal('badem',(.8,.55,.3),.45),30,(.62,.33,.12),(.93,.74,.47),.35,.6,.2);b0=kure(.021,(1.45,.80,.34),0,1,3)
    for q in b0.data.vertices:q.co.y*=1-.36*(q.co.x/.03);
    b0.data.materials.append(bd)
    nar=mal('nar',(.60,.012,.03),.10,sss=.2,sssr=(1,.1,.1),trans=.45,coat=.7);n0=kure(.0125,(1.15,.85,.85),.16,1.4,3);n0.data.materials.append(nar)
    def sac(o,ad,rmin,rmax,s=(.9,1.1),dz=.010):
        for i in range(ad):
            a=rnd(0,6.283);u=math.sqrt(rnd(rmin**2,rmax**2));x,y=u*math.cos(a),u*math.sin(a);koy(o,(x,y-.02,zt+pz(x,y)+dz),(rnd(-.5,.5),rnd(-.5,.5),rnd(0,6)),rnd(*s))
    sac(b0,26,.05,.30);sac(n0,64,.02,.33)
    may=mal('nane',(.05,.16,.025),.5);m0=ekle('nane',[(-.016,0,0),(-.006,.007,.002),(.008,.006,.003),(.018,0,.001),(.008,-.006,.003),(-.006,-.007,.002),(0,0,-.002)],[(0,1,6),(1,2,6),(2,3,6),(3,4,6),(4,5,6),(5,0,6)],may)
    sac(m0,44,.03,.33,(.7,1.2),.012)
    # çevre kâseleri
    def sivi(x,y,r,z,m,tum=0):
        v=[];f=[];N=48;K=16
        for i in range(K+1):
            for j in range(N): a=2*math.pi*j/N;u=r*i/K;px,py=u*math.cos(a),u*math.sin(a);v.append((x+px,y+py,z+tum*(noise.fractal(Vector((px*16,py*16,x*9)),1,2,3)*.7+.5*math.sin(a*2+u/r*7)*(1-i/K))))
        for i in range(K):
            for j in range(N): q=(j+1)%N;f.append((i*N+j,i*N+q,(i+1)*N+q,(i+1)*N+j))
        ekle('sivi',v,f,m)
    def yer(aci,u=.695): a=math.radians(aci);return u*math.cos(a),u*math.sin(a)
    # mercimek çorbası (arka sol)
    x,y=yer(118);z=kase(x,y,.175,.62);sivi(x,y,.158,z-.006,gur(mal('corba',(.7,.28,.05),.16,coat=.7),7,(.42,.10,.008),(.70,.24,.03),.35,.7,.25,6,40),.004)
    for i in range(16): a=rnd(0,6.3);u=rnd(0,.11);koy(m0,(x+u*math.cos(a),y+u*math.sin(a),z+.001),(0,0,rnd(0,6)),rnd(.5,.9))
    ya=mal('yag',(.75,.10,.01),.05,coat=1);y0=kure(.013,(1,1,.10),.1,2,3);y0.data.materials.append(ya)
    for i in range(12): a=rnd(0,6.3);u=rnd(.01,.10);koy(y0,(x+u*math.cos(a),y+u*math.sin(a),z-.003),(0,0,rnd(0,6)),rnd(.4,1.4))
    # yoğurt (arka sağ)
    x,y=yer(64);z=kase(x,y,.165,.62);sivi(x,y,.150,z-.004,mal('yogurt',(.80,.74,.62),.32,sss=.5,sssr=(1,.9,.7),coat=.3),.013)
    for i in range(20): a=rnd(0,6.3);u=rnd(0,.10);koy(m0,(x+u*math.cos(a),y+u*math.sin(a),z+.013),(rnd(-.3,.3),0,rnd(0,6)),rnd(.6,1.1))
    # zeytin (sol)
    x,y=yer(176,.70);z=kase(x,y,.150,.60);zy=mal('zeytin',(.03,.02,.02),.16,coat=.8);rastgele(zy,(.022,.012,.018),(.11,.10,.018));zo=kure(.027,(1.28,1,1),.05,1,3);zo.data.materials.append(zy)
    for i in range(54):
        a=i*2.399;u=.118*math.sqrt((i%27)/27);koy(zo,(x+u*math.cos(a),y+u*math.sin(a),z-.022+(.030 if i>=27 else 0)-(u*.10 if i>=27 else 0)),(rnd(-1,1),rnd(-1,1),rnd(0,6)),rnd(.85,1.08))
    # kuru kayısı (sağ)
    x,y=yer(8,.70);z=kase(x,y,.155,.60);ky=mal('kayisi',(.8,.27,.03),.42,sss=.45,sssr=(1,.35,.08),coat=.2);rastgele(ky,(.50,.10,.008),(.85,.28,.025))
    kys=[]
    for k in range(3):
        o=kure(.040,(1,.86,.42),.34,1.5,4,k+11)
        for q in o.data.vertices: r2=math.hypot(q.co.x,q.co.y)/.04;q.co.z-=.016*math.exp(-(r2*2.1)**2)*(1 if q.co.z>0 else 0)
        o.data.materials.append(ky);kys.append(o)
    for i in range(24):
        a=i*2.399;u=.110*math.sqrt((i%12)/12);koy(kys[i%3],(x+u*math.cos(a),y+u*math.sin(a),z-.02+(.030 if i>=12 else 0)),(rnd(-.7,.7),rnd(-.7,.7),rnd(0,6)),rnd(.85,1.1))
    # üzüm salkımı (sağ ön)
    uz=mal('uzum',(.10,.012,.05),.22,sss=.35,sssr=(.8,.1,.25),coat=.25);n=uz.node_tree;b=n.nodes['Principled BSDF'];rastgele(uz,(.020,.003,.016),(.10,.010,.035))
    ug=kure(.036,(1,1,1.10),.02,1,4);ug.data.materials.append(uz)
    x,y=yer(-38,.66)
    for i in range(46):
        k=i/46;L=.36*k;w=.105*(1-k*.75);a=rnd(0,6.283);u=w*math.sqrt(random.random());bx=x-.13+L*.95;by=y+.02+L*.30
        h=math.sqrt(max(0,1-(u/(w+1e-4))**2))*w*.75;koy(ug,(bx+u*math.cos(a)*.6,by+u*math.sin(a),.052+h*random.random()),(rnd(-1,1),rnd(-1,1),0),rnd(.84,1.1))
    sp=gur(mal('sap',(.2,.12,.04),.8),20,(.10,.06,.02),(.26,.17,.06));cu=bpy.data.curves.new('sap','CURVE');cu.dimensions='3D';cu.bevel_depth=.0055;sl=cu.splines.new('NURBS');sl.points.add(4)
    for q,c in zip(sl.points,[(x-.10,y+.03,.10),(x-.16,y+.01,.125),(x-.20,y-.02,.115),(x-.235,y-.02,.13),(x-.255,y-.035,.12)]): q.co=(*c,1)
    sl.use_endpoint_u=True;cu.materials.append(sp);S.collection.objects.link(bpy.data.objects.new('sap',cu))
    # incir (sol ön)
    ic=gur(mal('incir',(.08,.02,.06),.46,coat=.08),5,(.016,.005,.018),(.085,.022,.055),.3,.72,.35,8,24);pi=egri([(0,0),(.030,.003),(.058,.022),(.069,.052),(.060,.083),(.037,.108),(.018,.126),(.011,.142),(.012,.152),(0,.153)])
    x,y=yer(-142,.66)
    for i,(dx,dy,rx,rz) in enumerate([(-.085,.035,.9,2.4),(.045,.075,.35,.6),(-.01,-.055,1.15,-.5),(.115,-.02,.85,.9)]):
        o=torna('incir',pi,ic,48,.10);o.location=(x+dx,y+dy,.035);o.rotation_euler=(rx,0,rz);o.scale=(1.04+.05*i%.1,)*3
    # nar: bir bütün, taneleri önünde
    nk=gur(mal('narkabuk',(.45,.05,.03),.34,coat=.3),4,(.13,.002,.012),(.30,.012,.020),.3,.75,.25,8,30);x,y=yer(-90,.665)
    o=torna('nar',egri([(0,0),(.05,.004),(.092,.035),(.108,.082),(.100,.130),(.070,.165),(.032,.180),(.024,.192),(.030,.212),(.040,.226),(.034,.224),(.020,.200),(0,.190)]),nk,90,.09);o.location=(x-.015,y+.05,.02);o.rotation_euler=(.62,.35,0);o.scale=(.92,)*3
    for i in range(38): a=rnd(3.4,6.0);u=rnd(.115,.21);koy(n0,(x-.01+u*math.cos(a)*1.25,y+.07+u*math.sin(a),.030),(rnd(-2,2),rnd(-2,2),rnd(0,6)),rnd(.95,1.25))
    # yufka ekmek (arka orta), dürülmüş iki kat
    ek=gur(mal('ekmek',(.8,.55,.3),.72,sss=.15),6.5,(.66,.40,.18),(.17,.06,.018),.50,.78,.6,9,22)
    for k,(x,y,z,s,rz) in enumerate([(-.02,.73,.035,.205,.3),(.03,.72,.062,.190,1.5)]):
        v=[];f=[];n=56
        for i in range(n+1):
            for j in range(n):
                a=2*math.pi*j/n;u=i/n;e=1+.10*noise.noise(Vector((math.cos(a)*1.2,math.sin(a)*1.2,k*4)));px,py=s*e*u*math.cos(a+rz)*1.15,s*e*u*math.sin(a+rz)*.80;v.append((x+px,y+py,z+.020*noise.fractal(Vector((px*13,py*13,k*7)),1,2,4)+.010*(1-u**8)-.012*u**8))
        for i in range(n):
            for j in range(n): q=(j+1)%n;f.append((i*n+j,i*n+q,(i+1)*n+q,(i+1)*n+j))
        ekle('ekmek',v,f,ek)
    for o in tanes+ets+kys+[b0,n0,m0,y0,zo,ug]: sil(o)
    kamera((0,0,.05),8.2,math.radians(31),118,1240,760)
bpy.ops.render.render(write_still=True);print('TAMAM',ne)
