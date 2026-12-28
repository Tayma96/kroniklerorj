"""Yaşayan karar sahnelerinin ortak elleri: birinci kişi sağ el (yen, bilek, kese tutuşu) ve karşıdaki kişinin avucu; bütün sahnelerde aynı kamera, saydam zemin. Önce evlat-insan.py ile insan.blend.
Kullanım: blender -t 4 -b insan.blend --python-exit-code 1 --python el-kese.py -- <Poly Haven klasörü> <çıktı klasörü> <en> <örnek> <is,…>
is: u0..u4 uzanan el (açık → kapalı, keseyle) · b0..b4 aynısı kesesiz (bırakırken) · k yalnız kese (asılı) · a0..a3 karşıdaki avuç (açık → keseyi saran; a0 boş)"""
import sys,os,math; H_=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H_,os.path.join(H_,'../../../scripts/gorsel/sahne3d')]
from el_ortak import *
from mathutils import noise
import ortak as O
a=sys.argv[sys.argv.index('--')+1:]; PH_,yol,W,ORN,ISL=a[0],a[1],int(a[2]),int(a[3]),a[4].split(',')
bpy.data.objects.remove(bpy.data.objects['bebek']); bpy.data.objects.remove(bpy.data.objects['bebek_rig'])
el='r'; ten('yetiskin','middleage_caucasian_male'); kalici('yetiskin'); kes('yetiskin',el); deri('yetiskin',el); R=bpy.data.objects['yetiskin_rig']; B=bpy.data.objects['yetiskin']
# ── kese (sahne3d/kese.py ile aynı gövde): boyun z=0,1005; merkezde asılı ──
dr=O.doku('fabric_leather_02',3.2,uv=False,renk=(.36,.25,.18),kabart=1.0,kaba=.58,doygun=.85)
P=[(0,.0),(.045,.001),(.066,.012),(.077,.034),(.074,.058),(.056,.080),(.030,.094),(.0165,.1005),(.0165,.1045),(.027,.113),(.037,.124),(.040,.130)]
def prof(v):
    f=v*(len(P)-1); i=min(len(P)-2,int(f)); t=f-i; p=[P[max(0,min(len(P)-1,i+k))] for k in (-1,0,1,2)]
    return [.5*(2*p[1][k]+(p[2][k]-p[0][k])*t+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*t*t+(3*p[1][k]-p[0][k]-3*p[2][k]+p[3][k])*t**3) for k in (0,1)]
def kf(u,v):
    q=u*math.tau; r,z=prof(v); bz=max(0,min(1,(v-.40)/.28)); ust=max(0,(v-.72)/.28)
    r*=1+.16*bz*(math.sin(q*11+1.4*math.sin(q*2))*.7+math.sin(q*5+1)*.5)*(1-.35*ust); r+=.012*bz*(1-ust)*math.sin(q*3+.5)
    para=max(0,1-abs(v-.27)/.26); r+=.0035*para*O.fbm(math.cos(q)*5,math.sin(q)*5,z*70,2); r*=1+.07*(1-bz)*math.sin(q*2+.9)
    # asılıyken akçeler dibe çöker: gövde aşağı doğru uzar, omuz daralır
    r*=1-.16*max(0,min(1,(z-.035)/.05))*(1-ust); return r*math.cos(q),r*math.sin(q),z*1.10+.004*ust*math.sin(q*7)
KB=.92; kese=O.izgara(300,200,kf,dr); so=kese.modifiers.new('s','SOLIDIFY'); so.thickness=.0016; so.offset=-1
sm=O.duz((.10,.055,.03),.75,puruz=.6,polcek=200); bz_=[kf(i/48,.682) for i in range(48)]; ALTK=[kese]
for dz in (0,.0042): ALTK.append(O.boru([(p[0]*1.1,p[1]*1.1,p[2]+dz) for p in bz_],.0024,sm,True))
y0=bz_[0][2]; ALTK.append(O.boru([(-.004,-.021,y0),(-.02,-.036,y0-.004),(-.036,-.056,y0-.03),(-.040,-.066,y0-.062),(-.044,-.070,y0-.098)],.0021,sm)); ALTK.append(O.boru([(-.004,-.021,y0),(.012,-.034,y0-.002),(.026,-.054,y0-.032),(.030,-.066,y0-.07),(.028,-.072,y0-.112)],.0021,sm))
def kese_koy(T):
    for o in ALTK: o.matrix_world=T@Matrix.Scale(KB,4)
# ── el ──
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
def cember(f,X,d,n):
    P=[w(R,f'{f}_0{i}_{el}') for i in (1,2,3)]+[w(R,f'{f}_03_{el}','tail')]; Q=[p-X*(p-P[0]).dot(X) for p in P]; A=np.array([[2*q.dot(d),2*q.dot(n),1] for q in Q]); b_=np.array([q.dot(d)**2+q.dot(n)**2 for q in Q]); s=np.linalg.lstsq(A,b_,rcond=None)[0]; return d*s[0]+n*s[1]+X*P[0].dot(X),math.sqrt(s[2]+s[0]**2+s[1]**2)
YEN=None
def yen(renk):
    global YEN
    if YEN: bpy.data.objects.remove(YEN)
    a_,b_=w(R,'hand_'+el),w(R,'lowerarm_'+el); ek=(b_-a_).normalized(); u=ek.orthogonal().normalized(); v=ek.cross(u); n1,n2=80,140; V=[]; bas=(b_-a_).length*.36
    for i in range(n1):
        s_=i/(n1-1); z=bas+s_*.36
        for j in range(n2):
            q=j/(n2-1)*2*math.pi; kv=.0040*math.sin(z*120+2.6*noise.noise(Vector((math.cos(q)*1.3,math.sin(q)*1.3,z*14)))*3)+.007*noise.noise(Vector((math.cos(q)*1.1+4,math.sin(q)*1.1,z*24)))
            r_=.046+.024*s_+kv-(.004 if s_<.03 else 0)*(1-s_/.03); V.append(tuple(a_+ek*z+(u*math.cos(q)+v*math.sin(q))*r_))
    me=bpy.data.meshes.new('yen'); me.from_pydata(V,[],[(i*n2+j,i*n2+j+1,(i+1)*n2+j+1,(i+1)*n2+j) for i in range(n1-1) for j in range(n2-1)]); me.shade_smooth(); YEN=bpy.data.objects.new('yen',me); S.collection.objects.link(YEN); kumas(YEN,[(j/(n2-1)*300,i/(n1-1)*360,i/(n1-1)*360) for i in range(n1) for j in range(n2)],renk,.0004)
R0=R.matrix_world.copy()
def oturt(X,d,n,o_,Xh,dh,yer):                            # elin çerçevesini (X: serçeden işarete, d: parmak yönü) dünyada istenen yöne getir
    dh=(dh-Xh*dh.dot(Xh)).normalized(); K=Matrix((X,d,X.cross(d))).transposed().to_4x4(); K.translation=o_; M=Matrix((Xh,dh,Xh.cross(dh))).transposed().to_4x4(); M.translation=yer
    R.matrix_world=M@K.inverted()@R.matrix_world; vl.update()
lp=lambda p,q,t:[x+(y-x)*t for x,y in zip(p,q)]
def uzan(t):                                              # 0 açık, 1 boynu kavramış
    R.matrix_world=R0; vl.update(); AC0={'index':(10,18,10),'middle':(14,20,12),'ring':(18,22,14),'pinky':(22,26,16)}; AC1={'index':(50,76,42),'middle':(56,80,46),'ring':(62,80,48),'pinky':(68,78,46)}
    X,d,n,c=kavra(AC1,[(38,-34,0),(44,4,0),(46,0,0)],18); (c1,r1),(c2,_)=cember('index',X,d,n),cember('pinky',X,d,n); print('yaricap',r1); o_=(c1*.62+c2*.38); eks=(c1-c2).normalized()
    if t<1: # kavrama merkezi sabit kalsın: açık elde de aynı nokta
        yerel=[(o_-w(R,'hand_'+el)).dot(q) for q in (X,d,n)]; R.matrix_world=R0; X,d,n,c=kavra({f:lp(AC0[f],AC1[f],t) for f in F},[lp(p,q,t) for p,q in zip([(-6,10,0),(4,2,0),(6,0,0)],[(38,-34,0),(44,4,0),(46,0,0)])],18); o_=w(R,'hand_'+el)+X*yerel[0]+d*yerel[1]+n*yerel[2]; eks=X
    Xh=Vector((.10,-.30,1)).normalized(); oturt(eks,(d-eks*d.dot(eks)).normalized(),n,o_,Xh,Vector((-.50,.84,.42)),Vector((0,0,0))); yen((.105,.075,.055))
def avuc(t):
    R.matrix_world=R0; vl.update(); AC={f:lp((9+3*i,14+2*i,9),(34+3*i,38,24),t) for i,f in enumerate(F)}
    X,d,n,c=kavra(AC,[lp((-8,6,0),(10,30,0),t),lp((2,0,0),(16,4,0),t),(8,0,0)],4); o_=c+d*.02+n*.012
    oturt(X,d,n,o_,Vector((-.97,.10,.10)).normalized() if X.cross(d).dot(n)>0 else Vector((.97,.10,.10)).normalized(),Vector((.16,-.96,.10)),Vector((0,.005,-.112*KB))); yen((.17,.135,.10))
    X,d,n,c=cerceve(R,el); print('avuc yonu',tuple(round(q,2) for q in n))
# ── kamera, ışık: göz hizası biraz üstten; sıcak ana ışık soldan ocaktan, soğuk kenar arkadan ──
cycles(W,W,ORN); S.cycles.max_bounces=6; S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'
c=bpy.data.cameras.new('k'); c.lens=float(os.environ.get('LENS','118')); k=bpy.data.objects.new('k',c); S.collection.objects.link(k); S.camera=k; c.clip_start=.01; KY=Vector(eval(os.environ.get('KAM','(-.95,-1.20,.42)'))); HD=Vector((.05,0,-.045)); k.location=KY; k.rotation_euler=(HD-KY).to_track_quat('-Z','Y').to_euler()
def isik(p,h,g,renk,b): l=bpy.data.lights.new('l','AREA'); l.energy=g; l.color=renk; l.size=b; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(h)-Vector(p)).to_track_quat('-Z','Y').to_euler()
isik((-1.0,-.25,.35),(0,0,-.03),11,(1,.66,.38),.22); isik((.55,.75,.55),(0,0,0),7.5,(.72,.82,1),.30); isik((-.2,-1.0,.6),(0,0,0),1.6,(1,.86,.72),.5)
for i in ISL:
    t=int(i[1:])/(4 if i[0]!='a' else 3) if len(i)>1 else 0
    kvar=i[0]=='k' or i=='u4' or (i[0]=='a' and i!='a0')
    kese_koy(Matrix.Rotation(math.radians(5),4,'Y')@Matrix.Translation((0,0,-.1025*1.10*KB)))
    if i[0] in 'ub': uzan(t)
    elif i[0]=='a': avuc(t)
    for o in ALTK: o.hide_render=not kvar
    for o in [B]+([YEN] if YEN else []): o.hide_render=i[0]=='k'
    S.render.filepath=f'{yol}/{i}.png'; bpy.ops.render.render(write_still=True)
print('EL TAMAM')
