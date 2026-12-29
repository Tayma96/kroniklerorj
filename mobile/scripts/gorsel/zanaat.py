"""Ustalık anı: üç vuruş. Tek el kalıbı, dört alet: cekic (örs), tokmak (kündekâri), kirkit (kilim), davul. Gece işinin elde sallanan feneri de buradan (tur fener, is v9). Önce evlat-insan.py ile insan.blend.
Kullanım: blender -t 4 -b insan.blend --python-exit-code 1 --python zanaat.py -- <cikti> <en> <ornek> <tur> <is,is,…>   is: s0..s3 zemin hâli · k0..k3 soğuk demir, e0..e3 yalnız korun ışığı (cekic; ısı oyunda değişir) · v0..v9 alet karesi (saydam) · t ikisi bir arada (deneme)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from el_ortak import *
from mathutils import noise
import bmesh
a=sys.argv[sys.argv.index('--')+1:]; yol,W,ORN,TUR,ISL=a[0],int(a[1]),int(a[2]),a[3],a[4].split(',')
NF=10; bpy.data.objects.remove(bpy.data.objects['bebek']); bpy.data.objects.remove(bpy.data.objects['bebek_rig'])
el='r'; ten('yetiskin','middleage_caucasian_male'); kalici('yetiskin'); kes('yetiskin',el); deri('yetiskin',el); R=bpy.data.objects['yetiskin_rig']; B=bpy.data.objects['yetiskin']

# ── malzemeler ──
AHSAP="""
shader ahsap(vector Yer=0,color Koy=.2,color Acik=.5,float Desen=0,float Sik=1,output color Renk=.5,output float Yuk=0,output float Puruz=.5){
  point p=(point)(Yer*1000); point g=p*color(.035,1,1)*Sik; g+=.9*(vector)noise("perlin",p*.02)*3;
  float halka=.5+.5*sin(g[1]*1.15+g[2]*.8+5*noise("perlin",g*.12)+2*noise("perlin",g*.5)); float lif=noise("perlin",p*color(.06,2.4,2.4)*Sik); float goz=smoothstep(.35,.7,noise("perlin",p*color(.09,3.2,3.2)*Sik));
  float leke=.5+.5*noise("perlin",p*.03); color c=mix(Koy,Acik,clamp(halka*.62+.25+.25*lif,0,1))*(.75+.5*leke); c*=1-.45*goz;
  Yuk=.35*halka+.3*lif-.9*goz; Puruz=.52-.12*halka+.25*goz;
  if(Desen>.5){ // kündekâri: sekiz kollu yıldız kafesi
    float a=60,h=a/2/sqrt(2); float x=p[0]-a*floor(p[0]/a+.5),y=p[1]-a*floor(p[1]/a+.5); float d=min(max(abs(x),abs(y)),(abs(x)+abs(y))/sqrt(2))-h;   // yıldız ve haç
    float o=1-smoothstep(.45,1.15,abs(d)),o2=1-smoothstep(.2,.7,abs(abs(d)-4)); Yuk-=o*3.4+o2*1.1; c*=1-.8*o-.3*o2; if(d<0) c*=color(1.45,1.22,1.0); }
  Renk=c; }"""
DEMIR="""
shader demir(vector Yer=0,float Kor=0,color Boya=.2,output color Renk=.3,output float Yuk=0,output float Puruz=.4,output color Isi=0,output float Metal=1){
  point p=(point)(Yer*1000); float n=noise("perlin",p*.12),m=noise("perlin",p*.7),k=noise("perlin",p*2.6); float pas=smoothstep(.05,.45,n+.5*m); float ciz=pow(noise("uperlin",p*color(.4,7,7)),4);
  Renk=mix(Boya*(1+.5*m),color(.12,.065,.04),pas*.55); Puruz=.34+.25*pas+.15*m; Yuk=.4*m+.3*k+.5*ciz-.6*pas; Metal=1-.6*pas;
  if(Kor>0){ float s=Kor*(.25+.75*smoothstep(-100,5,p[0])); point q=p*color(.34,.62,.6)+.9*(vector)noise("perlin",p*.35); float pul=1e3,ic=0; // tufal: ince, kenarı çatlamış pullar; benek değil
    for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ float a=floor(q[0])+i,b=floor(q[1])+j; float d=hypot(q[0]-a-.1-.8*cellnoise(a,b),q[1]-b-.1-.8*cellnoise(b+17,a)); if(d<pul){ pul=d; ic=cellnoise(a+5,b+9); } }
    float tuf=(ic>.62?1:0)*(1-smoothstep(.16+.22*ic,.34+.22*ic,pul+.16*noise("perlin",p*1.9)))*(.45+.55*ic); float e=clamp(s*(1-.42*tuf)+.10*m-.05*smoothstep(.55,.8,pul),0,1.2);
    Isi=mix(color(.35,.012,.0),mix(color(1,.13,.012),color(1,.52,.12),smoothstep(.45,1,e)),smoothstep(.05,.55,e))*pow(e,2.4)*1.5; Renk*=.5; Metal=.2; Puruz=.75; Yuk=.75*tuf+.35*m; } }"""
ORSYUZ="""
shader orsyuz(vector Yer=0,output color Renk=.1,output float Yuk=0,output float Puruz=.4,output float Metal=1){ // dövülmüş koyu demir: örtüşen çekiç yuvaları, işin döndüğü yerde cilalı orta, kenara doğru mat ve isli
  point p=(point)(Yer*1000); float n=noise("perlin",p*.03),m=noise("perlin",p*.16),k=noise("perlin",p*1.4); float yuva=1e3;
  for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ float a=floor(p[0]/15)+i,b=floor(p[1]/15)+j; float d=hypot(p[0]-(a+.2+.6*cellnoise(a,b))*15,p[1]-(b+.2+.6*cellnoise(b+31,a))*15); yuva=min(yuva,d*d/170); }
  float cila=(1-smoothstep(30,120,abs(p[0]-10)*(1+.5*n)))*(1-smoothstep(22,46,abs(p[1]-2)*(1+.7*n))); float ciz=pow(noise("uperlin",p*color(.035,.8,.8)+2*n),5); float is=smoothstep(.0,.6,n+.4*m)*(1-.85*cila);
  Renk=mix(color(.060,.057,.057),color(.19,.186,.183),cila*(.7+.6*m))*(1-.30*is); Puruz=clamp(.46-.16*cila+.10*m+.12*is+.05*k,.24,.8); Yuk=.30*min(yuva,1)+.08*m+.10*k-.07*ciz*cila; Metal=1-.25*is; }"""
KILIM="""
shader kilim(vector Yer=0,output color Renk=.5,output float Yuk=0){
  point p=(point)(Yer*1000); float x=p[0],z=p[2]; float sat=floor(z/1.9),s2=mod(sat,2); float cx=x/5.0+.5*s2; float bx=abs(sin(M_PI*cx)),bz=abs(sin(M_PI*z/1.9));
  float X=floor(cx*2)/2*5.0; float dz=-z; color c=color(.42,.055,.03); // al zemin
  float uu=abs(mod(X+200,40)-20); float w=mod(dz,54);
  if(w<9) c=(mod(X+400+mod(floor(w/3),2)*5,10)<5)?color(.62,.52,.36):color(.045,.05,.10);
  else if(w<39){ float d=uu+abs(w-24)*1.05; if(d<4) c=color(.66,.40,.08); else if(d<9) c=color(.045,.06,.12); else if(d<13) c=color(.64,.54,.38); else if(d>19&&abs(w-24)>10) c=color(.10,.16,.11); }
  else if(w<43) c=color(.64,.54,.38); else if(w<48) c=color(.045,.05,.10);
  Yuk=pow(bx,.6)*(.4+.6*pow(bz,.5))+.25*noise("perlin",p*1.8); Renk=c*(.7+.35*Yuk)*(.8+.4*cellnoise(sat,floor(cx)))*(.9+.25*noise("perlin",p*.05)); }"""
POST="""
shader post(vector Yer=0,output color Renk=.5,output float Yuk=0,output float Puruz=.5){
  point p=(point)(Yer*1000); float r=hypot(p[0]-20,p[1]-70); float n=noise("perlin",p*.02),m=noise("perlin",p*.09),k=noise("perlin",p*.9);
  float damar=pow(1-abs(noise("perlin",p*.035+.5*noise("perlin",p*.1))),9); color c=mix(color(.50,.34,.20),color(.66,.50,.33),.5+n*.7+.3*m); c=mix(c,c*color(.55,.36,.24),.2*damar+smoothstep(140,200,r)*.6);
  float asi=1-smoothstep(12,62,hypot(p[0],p[1])*(1+.4*m)); c=mix(c,c*color(1.25,1.18,1.05),asi*.6); Renk=c*(.94+.1*k); Yuk=.5*m+.3*k+.6*damar; Puruz=.5+.15*m-.15*asi; }"""
def osl(ad,kod,**giris):
    tx=bpy.data.texts.get(ad+'.osl') or bpy.data.texts.new(ad+'.osl'); tx.clear(); tx.write(kod); m=bpy.data.materials.new(ad); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; q=N.new('ShaderNodeScript'); q.mode='INTERNAL'; q.script=tx
    kab=giris.pop('kab',.0002); at=N.new('ShaderNodeAttribute'); at.attribute_name='d_yer'; L.new(at.outputs['Vector'],q.inputs['Yer'])
    for k_,v_ in giris.items(): q.inputs[k_].default_value=(*v_,1) if isinstance(v_,tuple) else v_
    L.new(q.outputs['Renk'],p.inputs['Base Color']); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=kab; L.new(q.outputs['Yuk'],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal'])
    if 'Puruz' in q.outputs: L.new(q.outputs['Puruz'],p.inputs['Roughness'])
    else: p.inputs['Roughness'].default_value=.93; p.inputs['Specular IOR Level'].default_value=.15; p.inputs['Sheen Weight'].default_value=.3
    if 'Metal' in q.outputs: L.new(q.outputs['Metal'],p.inputs['Metallic'])
    if 'Isi' in q.outputs: L.new(q.outputs['Isi'],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=1
    return m
CEVIZ=lambda **k: osl('ceviz',AHSAP,Koy=(.055,.022,.010),Acik=(.20,.095,.042),**k)
SAP=osl('sap',AHSAP,Koy=(.16,.080,.035),Acik=(.42,.25,.12),kab=.00016); CELIK=osl('celik',DEMIR,Boya=(.33,.31,.29),kab=.00012); ORS=osl('orsyuz',ORSYUZ,kab=.0004)

# ── geometri ──
def nesne(ad,V,Y,mal,yum=True,sub=0,pah=0):
    me=bpy.data.meshes.new(ad); me.from_pydata([tuple(v) for v in V],[],Y); me.update(); o=bpy.data.objects.new(ad,me); S.collection.objects.link(o); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if pah: m=o.modifiers.new('p','BEVEL'); m.width=pah; m.segments=3; m.limit_method='ANGLE'
    if sub: m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=sub
    me.attributes.new('d_yer','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array([tuple(v) for v in V],'f4').ravel())
    me.materials.append(mal)
    if yum: me.shade_smooth() if not pah else me.shade_auto_smooth(angle=.6) if hasattr(me,'shade_auto_smooth') else me.shade_smooth()
    return o
def loft(ad,kes_,mal,N_=48,us=2.,**k):                    # kes_: (z, yarı x, yarı y, dx, dy); süperelips kesitler
    V=[];Y=[]
    for z,rx,ry,dx,dy in kes_:
        for j in range(N_):
            t=2*math.pi*j/N_; c,s=math.cos(t),math.sin(t); V.append((dx+rx*math.copysign(abs(c)**(2/us),c),dy+ry*math.copysign(abs(s)**(2/us),s),z))
    n=len(kes_); Y=[(i*N_+j,i*N_+(j+1)%N_,(i+1)*N_+(j+1)%N_,(i+1)*N_+j) for i in range(n-1) for j in range(N_)]; Y+=[tuple(range(N_)),tuple(range((n-1)*N_,n*N_))]
    return nesne(ad,V,Y,mal,**k)
def sap(r0,uz,kal=1.25):                                  # x boyunca, sapın ucu +x'te; hafif şişkin tutma yeri
    K=[]
    for i in range(41):
        s=i/40; r=r0*(1+.10*math.sin(s*5)+(.12 if s>.8 else 0)*math.sin((s-.8)/.2*math.pi)); K.append((s*uz-.012,r*kal,r,0,0))
    K=[(K[0][0]-.002,K[0][1]*.8,K[0][2]*.8,0,0)]+K+[(K[-1][0]+.003,K[-1][1]*.86,K[-1][2]*.86,0,0),(K[-1][0]+.0045,K[-1][1]*.5,K[-1][2]*.5,0,0)]
    o=loft('sap',K,SAP); V=o.data.vertices
    for v in V: x,y,z=v.co; v.co=(z,y,x)
    o.data.attributes['d_yer'].data.foreach_set('vector',np.array([v.co[:] for v in V],'f4').ravel()); o.data.update(); return o
ALET=[]; SAPZ={'cekic':.050,'tokmak':.062,'kirkit':.052,'davul':.020,'fener':.0}[TUR]; EL={'cekic':.165,'tokmak':.175,'kirkit':.135,'davul':.20,'fener':.055}[TUR]; SR={'cekic':.0125,'tokmak':.0135,'kirkit':.0125,'davul':.0095,'fener':.0105}[TUR]
o=sap(SR,EL+.085); o.location=(.024 if TUR=='kirkit' else 0,0,SAPZ); ALET.append(o)
if TUR=='cekic':
    ALET.append(loft('bas',[(0,.0125,.0125,0,0),(.0012,.0150,.0150,0,0),(.013,.0152,.0152,0,0),(.019,.0122,.0122,0,0),(.030,.0125,.0125,0,0),(.036,.0175,.0165,0,0),(.064,.0175,.0165,0,0),(.071,.0128,.0128,0,0),(.082,.0085,.0135,0,0),(.096,.0035,.0145,0,0),(.0985,.0022,.0135,0,0)],CELIK,us=3.4))
if TUR=='tokmak': ALET.append(loft('bas',[(0,.027,.034,0,0),(.0015,.0295,.0365,0,0),(.12,.034,.041,0,0),(.1225,.031,.038,0,0)],CEVIZ(Sik=.8,kab=.0003),us=7))
if TUR=='kirkit':
    ALET.append(loft('govde',[(.030,.046,.0085,-.028,0),(.032,.049,.0105,-.028,0),(.066,.049,.0115,-.028,0),(.070,.044,.0085,-.028,0)],CEVIZ(Sik=1.3),us=5))
    for i in range(15): ALET.append(loft('dis',[(0,.0009,.0016,-.074+i*.0066,0),(.012,.0013,.0028,-.074+i*.0066,0),(.034,.0015,.0034,-.074+i*.0066,0)],CELIK,N_=12))
if TUR=='davul':
    ALET.append(loft('bas',[(.0002+ .042*(1-math.cos(math.pi*i/16))/2,.0215*math.sin(math.pi*(i+.15)/16.3),.0215*math.sin(math.pi*(i+.15)/16.3),-.012,0) for i in range(17)],osl('deribas',POST,kab=.0004)))
if TUR=='fener':                                           # pirinç fener: delikli kubbe, sekiz boynuz cam, içinde mum
    PIR=osl('pirinc',DEMIR,Boya=(.42,.26,.095),kab=.00018); CAM=bpy.data.materials.new('cam'); CAM.use_nodes=True; N_,L_=CAM.node_tree.nodes,CAM.node_tree.links; e_=N_.new('ShaderNodeEmission'); g_=N_.new('ShaderNodeNewGeometry'); v_=N_.new('ShaderNodeVectorMath'); v_.operation='DISTANCE'; v_.inputs[1].default_value=(.052,0,-.165); L_.new(g_.outputs['Position'],v_.inputs[0]); r_=N_.new('ShaderNodeValToRGB'); r_.color_ramp.elements[0].position=.034; r_.color_ramp.elements[0].color=(1,.66,.25,1); r_.color_ramp.elements[1].position=.058; r_.color_ramp.elements[1].color=(.55,.13,.015,1); L_.new(v_.outputs['Value'],r_.inputs[0]); L_.new(r_.outputs[0],e_.inputs['Color']); e_.inputs['Strength'].default_value=.95; L_.new(e_.outputs[0],N_['Material Output'].inputs['Surface'])
    ox=EL-.003; O=lambda K,m,**k: ALET.append(loft('fn',[(z,r,r,ox,0) for z,r in K],m,N_=96,**k))
    O([(-.232,.030),(-.230,.044),(-.224,.047),(-.219,.044),(-.216,.040),(-.210,.041)],PIR); O([(-.211,.0355),(-.126,.0355)],CAM); O([(-.127,.041),(-.121,.046),(-.117,.046),(-.114,.041),(-.100,.037),(-.086,.027),(-.078,.015),(-.074,.009),(-.070,.010),(-.066,.007),(-.062,.0075),(-.060,.004)],PIR)
    for i in range(8): g=2*math.pi*(i+.5)/8; ALET.append(loft('dik',[(-.212,.0024,.0024,ox+.0385*math.cos(g),.0385*math.sin(g)),(-.120,.0024,.0024,ox+.0385*math.cos(g),.0385*math.sin(g))],PIR,N_=16))
    for z in (-.168,): ALET.append(loft('kus',[(z-.0022,.0392,.0392,ox,0),(z+.0022,.0392,.0392,ox,0)],PIR,N_=96))
    for i in range(14): g=2*math.pi*i/14; o=loft('goz',[(-.0012,.0034,.0034,0,0),(.0012,.0034,.0034,0,0)],CAM,N_=20); o.matrix_world=Matrix.Translation((ox+.0375*math.cos(g),.0375*math.sin(g),-.1005))@Vector((math.cos(g),math.sin(g),.55)).to_track_quat('Z','Y').to_matrix().to_4x4(); ALET.append(o)
    for s_ in (-1,1):                                        # tel kulp: tutma yerinden kubbeye iner
        cu=bpy.data.curves.new('kulp','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('POLY'); sp.points.add(24); [setattr(sp.points[i],'co',(ox+s_*(.071*(1-(i/24)**3*.45)-.0),0,-(i/24)*.118,1)) for i in range(25)]; cu.bevel_depth=.0016; cu.materials.append(PIR); q_=bpy.data.objects.new('kulp',cu); S.collection.objects.link(q_); ALET.append(q_)
ZEMIN={}                                                   # hâl -> nesneler; None: her hâlde
def ekle(h,*o): ZEMIN.setdefault(h,[]).extend(o)
def kutu(ad,x0,x1,y0,y1,z0,z1,mal,pah=.002,nx=1): 
    V=[];Y=[]
    for i in range(nx+1):
        x=x0+(x1-x0)*i/nx; V+=[(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1)]
    for i in range(nx): b=i*4; Y+=[(b+j,b+(j+1)%4,b+4+(j+1)%4,b+4+j) for j in range(4)]
    Y+=[(0,1,2,3),(nx*4+3,nx*4+2,nx*4+1,nx*4)]; return nesne(ad,V,Y,mal,pah=pah)
if TUR=='cekic':
    ekle(None,kutu('ors',-.30,.17,-.052,.060,-.20,-.006,ORS,pah=.0035,nx=24))
    KOR=osl('kor',DEMIR,Boya=(.09,.075,.07),Kor=1.0,kab=.0011)
    for s_ in range(4):                                    # külçe her vuruşta yassılır, son vuruşta bıçak ağzı olur
        kal=(.017,.0125,.0085,.006)[s_]; en=(.010,.0145,.019,.0215)[s_]; uc=(.030,.040,.052,.066)[s_]; K=[]
        for i in range(60):
            q=i/59; x=-.24+q*(.24+uc); u=max(0,(x+.055)/(uc+.055)); g=u**.6 if u<1 else 1; ye=.0095+(en-.0095)*min(1,g*1.4); ka=.018+(kal-.018)*min(1,g*1.3)
            siv=(1-max(0,(u-(.80,.74,.62,.48)[s_])/(1-(.80,.74,.62,.48)[s_]))**(2.6,2.4,2.1,1.7)[s_]); siv=max(siv,.02)**.7; dal=.0016*noise.noise(Vector((x*60,s_*3,0)))*(1 if u>0 else 0)
            K.append((x,ka/2*(.45+.55*siv),ye*siv+dal,-.006+ka/2,(.0 if s_<3 else .006*u*u)))
        o=loft('demir',K,KOR,N_=40,us=3.2); 
        for v in o.data.vertices: x,y,z=v.co; v.co=(z,y,x)
        o.data.attributes['d_yer'].data.foreach_set('vector',np.array([v.co[:] for v in o.data.vertices],'f4').ravel()); o.data.update(); ekle(s_,o)
if TUR=='tokmak':
    ekle(None,kutu('tahta',-.24,.24,-.115,.19,-.034,-.004,CEVIZ(Desen=1.,kab=.0009),pah=.002)); ekle(None,kutu('tezgah',-.5,.5,-.4,.5,-.09,-.0341,osl('tezgah',AHSAP,Koy=(.05,.026,.014),Acik=(.13,.075,.04),Sik=.6,kab=.0006),pah=.003))
    for s_ in range(4):
        h=(.0135,.009,.0045,.0006)[s_]; V=[];n=16
        for z in (-.03,-.004+h-.0012,-.004+h):
            for i in range(n):
                t=math.pi*2*i/n+math.pi/16*0; r=(.030 if i%2==0 else .0228)*(1 if z<-.004+h-.0005 else .965); V.append((r*math.cos(t),r*math.sin(t),z))
        Y=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(2) for i in range(n)]+[tuple(range(2*n,3*n))]
        o=nesne('yildiz',V,Y,osl('yildiz%d'%s_,AHSAP,Koy=(.24,.125,.05),Acik=(.56,.35,.16),Sik=1.2,kab=.0003),pah=0); o.data.shade_flat(); o.rotation_euler=(math.radians((5,-3,1.5,0)[s_]),math.radians((-4,3,-1,0)[s_]),0); ekle(s_,o)
        import random; rn=random.Random(3)
    for i in range(16):                                    # yonga: kıvrık talaş
        n=26;V=[]; r=rn.uniform(.004,.008);y=rn.uniform(.006,.011); d_=rn.uniform(1.2,2.6)
        for j in range(n):
            t=j/(n-1)*math.pi*d_; V+=[(r*(1+.05*t)*math.cos(t),0,r*(1+.05*t)*math.sin(t)),(r*(1+.05*t)*math.cos(t)+.001*t,y,r*(1+.05*t)*math.sin(t))]
        o=nesne('yonga',V,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(n-1)],SAP); t=rn.uniform(0,6.3); rr=rn.uniform(.055,.13); o.location=(rr*math.cos(t)*1.2,rr*math.sin(t)*.8+.01,.003); o.rotation_euler=(rn.uniform(-.4,.4),rn.uniform(-.4,.4),rn.uniform(0,6)); ekle(None,o)
if TUR=='kirkit':
    KIL=osl('kilim',KILIM,kab=.0012); IP=bpy.data.materials.new('ip'); IP.use_nodes=True; IP.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.52,.44,.32,1); IP.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.95
    for s_ in range(4):                                    # her vuruşta atkı sıkışır: iki yeni sıra
        ust=(-.0095,-.0065,-.0035,-.0002)[s_]; nx,nz=240,90; V=[];Y=[]
        for i in range(nx+1):
            for j in range(nz+1):
                x=-.22+.44*i/nx; z=ust-.30*(1-j/nz)+(.0011*noise.noise(Vector((x*70,s_,0))) if j==nz else 0); V.append((x,.0035*noise.noise(Vector((x*9,z*9,2)))+.012,z))
        Y=[(i*(nz+1)+j,(i+1)*(nz+1)+j,(i+1)*(nz+1)+j+1,i*(nz+1)+j+1) for i in range(nx) for j in range(nz)]; ekle(s_,nesne('kilim',V,Y,KIL))
        P=[(-.22+.44*i/160,.010+.0032*math.cos(i*1.41),ust+.0052*(1 if s_<3 else .25)+(.0045 if s_<3 else .0005)*abs(math.sin(i*.11+s_))+.0008*math.sin(i*.7)) for i in range(161)]  # gevşek atkı ipi
        cu=bpy.data.curves.new('atki','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('POLY'); sp.points.add(160); [setattr(sp.points[i],'co',(*p,1)) for i,p in enumerate(P)]; cu.bevel_depth=.0011; m=bpy.data.materials.new('al'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.46,.06,.03,1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.95; cu.materials.append(m); o=bpy.data.objects.new('atki',cu); S.collection.objects.link(o); ekle(s_,o)
    for i in range(88): # çözgü
        x=-.2175+i*.005; cu=bpy.data.curves.new('cozgu','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('POLY'); sp.points.add(1); sp.points[0].co=(x,.012,-.02,1); sp.points[1].co=(x+.0004*math.sin(i*3),.012+(.012 if i%2 else -.004),.34,1); cu.bevel_depth=.00075; cu.materials.append(IP); o=bpy.data.objects.new('cozgu',cu); S.collection.objects.link(o); ekle(None,o)
if TUR=='davul':
    n=160; RD=.205; cx,cy=.02,.07; V=[(cx,cy,0)];Y=[]
    hal=[(i/40*RD,-.0006*(1-i/40)) for i in range(1,41)]+[(RD+.006,-.004),(RD+.0085,-.014),(RD+.007,-.030)]
    for r,z in hal: V+=[(cx+r*math.cos(2*math.pi*j/n),cy+r*math.sin(2*math.pi*j/n),z) for j in range(n)]
    Y=[(0,1+j,1+(j+1)%n) for j in range(n)]+[(1+i*n+j,1+(i+1)*n+j,1+(i+1)*n+(j+1)%n,1+i*n+(j+1)%n) for i in range(len(hal)-1) for j in range(n)]; ekle(None,nesne('post',V,Y,osl('post',POST,kab=.0005)))
    o=loft('kasnak',[(-.20,RD-.004,RD-.004,cx,cy),(-.020,RD,RD,cx,cy)],CEVIZ(Sik=.7,kab=.0004),N_=160); ekle(None,o)
    def halat(P,r,mal):
        cu=bpy.data.curves.new('halat','CURVE'); cu.dimensions='3D'
        for f in range(3):
            sp=cu.splines.new('POLY'); sp.points.add(len(P)*6-7)
            for i in range(len(sp.points)):
                k=i/6; q=min(int(k),len(P)-2); p=Vector(P[q]).lerp(Vector(P[q+1]),k-q); t=(Vector(P[q+1])-Vector(P[q])).normalized(); u=t.cross(Vector((.3,.5,.8))).normalized(); v=t.cross(u); g=i*.55+f*2.094; p+=(u*math.cos(g)+v*math.sin(g))*r*.55; sp.points[i].co=(*p,1)
        cu.bevel_depth=r*.62; cu.materials.append(mal); o=bpy.data.objects.new('halat',cu); S.collection.objects.link(o); return o
    IP=osl('ip',DOKUMA,Boya=(.42,.32,.20),kab=.0002) if 0 else bpy.data.materials.new('ip'); IP.use_nodes=True; IP.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.40,.29,.17,1); IP.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.95
    ekle(None,halat([(cx+(RD+.010)*math.cos(2*math.pi*j/220),cy+(RD+.010)*math.sin(2*math.pi*j/220),-.022) for j in range(221)],.0055,IP))
    for j in range(26):
        g=2*math.pi*j/26; P=[(cx+(RD+.011)*math.cos(g+(s_ if s_<1 else 2-s_)*0+s_*.12),cy+(RD+.011)*math.sin(g+s_*.12),-.022-.17*abs(1-abs(s_-1))) for s_ in np.linspace(0,2,21)]; ekle(None,halat(P,.0032,IP))

# ── el: sapı kavrar ──
def kavra(acilar,bas,bilek):
    for p in R.pose.bones: p.matrix_basis=Matrix()
    for p in R.pose.bones:
        if p.name[-2:]=='_'+el and p.name.split('_')[0] in F: R.data.bones[p.name].inherit_scale='NONE'; p.scale=((1,1,1),(.96,1,.96),(.90,1,.89))[int(p.name[-3])-1]
    vl.update(); X,d,n,c=cerceve(R,el); don(R,'hand_'+el,n,math.radians(bilek)); X,d,n,c=cerceve(R,el); ek=d.cross(n)
    for f,ac in acilar.items():
        for i,v in enumerate(ac): don(R,f'{f}_0{i+1}_{el}',ek,math.radians(v))
    t=(w(R,'thumb_03_'+el,'tail')-w(R,'thumb_01_'+el)).normalized()
    for i,(k,yan,bur) in enumerate(bas): don(R,f'thumb_0{i+1}_{el}',(t.cross(n)).normalized(),math.radians(k)); don(R,f'thumb_0{i+1}_{el}',X,math.radians(yan)); don(R,f'thumb_0{i+1}_{el}',d,math.radians(bur))
    return X,d,n,c
sik=1+(.0125-SR)*18
AC=eval(os.environ.get('AC','None')) or {'index':(52*sik,82*sik,46),'middle':(60*sik,84*sik,48),'ring':(66*sik,84*sik,50),'pinky':(72*sik,82*sik,48)}
BS=eval(os.environ.get('BS','None')) or TUR=='fener' and [(38,-34,0),(44,4,0),(46,0,0)] or [(8,38,0),(22,8,0),(30,0,0)]
X,d,n,c=kavra(AC,BS,float(os.environ.get('BILEK','28')))
def cember(f):                                             # parmağın sardığı dairenin ortası
    P=[w(R,f'{f}_0{i}_{el}') for i in (1,2,3)]+[w(R,f'{f}_03_{el}','tail')]; e1=X; Q=[p-e1*(p-P[0]).dot(e1) for p in P]; u=d; v=n; A=np.array([[2*q.dot(u),2*q.dot(v),1] for q in Q]); b_=np.array([q.dot(u)**2+q.dot(v)**2 for q in Q]); s=np.linalg.lstsq(A,b_,rcond=None)[0]; r=math.sqrt(s[2]+s[0]**2+s[1]**2); return u*s[0]+v*s[1]+e1*P[0].dot(e1),r
(c1,r1),(c2,r2)=cember('index'),cember('pinky'); print('kavrama yaricap',r1,r2)
eks=(c1-c2).normalized(); f=(d-eks*d.dot(eks)).normalized(); o_=(c1+c2)/2; Tc=Matrix((eks,(-f).cross(eks),-f)).transposed().to_4x4(); Tc.translation=o_
# alet ekseni: x sapın ucuna (ele) doğru artar, baş x=0'da; vuruş -z
YON=math.radians({'cekic':-24,'tokmak':-26,'kirkit':0,'davul':-34,'fener':-12}[TUR]) ; EG=math.radians({'cekic':-4,'tokmak':-5,'kirkit':-3,'davul':-9,'fener':0}[TUR])
T0=Matrix.Rotation(YON,4,'Z')@Matrix.Rotation(EG,4,'Y')     # sahnede aletin duruşu
hed=T0@Matrix.Translation((EL,0,SAPZ))@Matrix.Rotation(math.pi,4,'Z')
R.matrix_world=hed@Tc.inverted()@R.matrix_world; vl.update()
for o in ALET: o.matrix_world=T0@o.matrix_world
# yen
def yen():
    a_,b_=w(R,'hand_'+el),w(R,'lowerarm_'+el); ek=(b_-a_).normalized(); u=ek.orthogonal().normalized(); v=ek.cross(u); n1,n2=80,140; V=[]; bas=(b_-a_).length*float(os.environ.get('YEN','.42'))
    for i in range(n1):
        s_=i/(n1-1); z=bas+s_*.20
        for j in range(n2):
            q=j/(n2-1)*2*math.pi; kv=.0035*math.sin(z*150+2.6*noise.noise(Vector((math.cos(q)*1.3,math.sin(q)*1.3,z*14)))*3)+.006*noise.noise(Vector((math.cos(q)*1.1+4,math.sin(q)*1.1,z*24)))
            r_=.043+.018*s_+kv-(.004 if s_<.03 else 0)*(1-s_/.03); V.append(tuple(a_+ek*z+(u*math.cos(q)+v*math.sin(q))*r_))
    me=bpy.data.meshes.new('yen'); me.from_pydata(V,[],[(i*n2+j,i*n2+j+1,(i+1)*n2+j+1,(i+1)*n2+j) for i in range(n1-1) for j in range(n2-1)]); me.shade_smooth(); o=bpy.data.objects.new('yen',me); S.collection.objects.link(o); kumas(o,[(j/(n2-1)*300,i/(n1-1)*200,i/(n1-1)*200) for i in range(n1) for j in range(n2)],(.20,.13,.085),.0004); return o
ALET.append(yen())
piv=w(R,'lowerarm_'+el); kol=bpy.data.objects.new('kol',None); S.collection.objects.link(kol); kol.location=piv; vl.update(); eksen=(T0.to_3x3()@Vector((0,1,0))).normalized(); print('dirsek',piv)
for o in ALET+[R]: mw=o.matrix_world.copy(); o.parent=kol; o.matrix_world=mw
if B.parent is not R: mw=B.matrix_world.copy(); B.parent=R; B.matrix_world=mw
kol.rotation_mode='AXIS_ANGLE'; TH=math.radians(float(os.environ.get('KALK',{'cekic':'25','tokmak':'23','kirkit':'13','davul':'24','fener':'1'}[TUR])))
for i in range(-1,NF+2):
    q=max(0,min(1,i/(NF-1))); ac=TH*(1-q**1.9); kol.rotation_axis_angle=(ac,*eksen); kol.keyframe_insert('rotation_axis_angle',frame=i+1)
for fc in kol.animation_data.action.fcurves:
    for k in fc.keyframe_points: k.interpolation='LINEAR'
# ── kamera, ışık ──
H=W*6//5; cycles(W,H,ORN); S.cycles.max_bounces=6
KAM={'cekic':((-.10,-.62,.44),(.058,.0,.048),84),'tokmak':((-.08,-.56,.52),(.064,.005,.018),84),'kirkit':((-.05,-.78,.20),(.052,0,.020),94),'davul':((-.08,-.62,.50),(.075,.005,.012),80),'fener':((.09,-1.15,.03),(.09,0,.01),95)}[TUR]
c=bpy.data.cameras.new('k'); c.lens=KAM[2]; c.sensor_fit='HORIZONTAL'; k=bpy.data.objects.new('k',c); S.collection.objects.link(k); S.camera=k; c.clip_start=.01; k.location=KAM[0]; k.rotation_euler=(Vector(KAM[1])-Vector(KAM[0])).to_track_quat('-Z','Y').to_euler(); c.dof.use_dof=True; c.dof.aperture_fstop=5.6; c.dof.focus_distance=(Vector(KAM[0])-Vector((.01,-.01,.012))).length
def isik(ad,p,h,g,renk,b): l=bpy.data.lights.new(ad,'AREA'); l.energy=g; l.color=renk; l.size=b; o=bpy.data.objects.new(ad,l); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(h)-Vector(p)).to_track_quat('-Z','Y').to_euler(); return o
KIS=float(os.environ.get('GUC','1'))
isik('kandil',(.035,-.115,-.115) if TUR=='fener' else (-.42,-.02,.36) if TUR!='kirkit' else (-.40,-.34,.34),(.07,0,.06) if TUR=='fener' else (.02,0,.03),{'cekic':2.6,'tokmak':3.6,'kirkit':4.2,'davul':3.4,'fener':.42}[TUR]*KIS,(1,.62,.34),.05)
isik('dolgu',(.5,-.5,.5),(.05,0,.05),.55*KIS*(3 if TUR=='fener' else 1),(.50,.64,1),.4); isik('kenar',(.30,.45,.32),(.08,0,.08),1.3*KIS,(1,.70,.45),.12)
if TUR=='cekic': isik('korisi',(0,-.004,.022),(.12,-.05,.25),.05,(1,.32,.08),.05)
S.render.use_motion_blur=True; S.render.motion_blur_shutter=.55; S.render.motion_blur_position='START'
TUM=[o for v in ZEMIN.values() for o in v]
def goster(hal,alet,golge):
    for o in ALET+[B]: o.hide_render=not alet
    for h_,L_ in ZEMIN.items():
        for o in L_: o.hide_render=not(h_ is None or h_==hal); o.is_shadow_catcher=golge
    S.render.film_transparent=golge
S.render.image_settings.color_mode='RGBA'
for i in ISL:
    if i[0]=='s': S.frame_set(1); goster(int(i[1:]),False,False)
    elif i[0] in 'ke':
        S.frame_set(1); goster(int(i[1:]),False,False); KOR.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=float(i[0]=='e')
        for o in S.objects:
            if o.type=='LIGHT': o.hide_render=(o.name.startswith('korisi'))!=(i[0]=='e')
    elif i[0]=='v': S.frame_set(int(i[1:])+1); goster(1,True,True)
    else: h_,f_=i[1:].split('.'); S.frame_set(int(f_)+1); goster(int(h_),True,False)   # t<hal>.<kare>
    S.render.filepath=f'{yol}/{TUR}-{i}.png'; bpy.ops.render.render(write_still=True)
print('ZANAAT TAMAM')
