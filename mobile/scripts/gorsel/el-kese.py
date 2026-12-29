"""Yaşayan karar sahnelerinin ortak elleri: oyuncunun eli (yen, bilek, kese tutuşu; çocuk, yetişkin, yaşlı) ve karşıdaki kişinin avucu. Bütün kareler aynı kameradan, saydam zeminde, nötr ışıkta: rengi sahne verir.
Önce el-insan.py ile insan3.blend. Kullanım: blender -t 4 -b insan3.blend --python-exit-code 1 --python el-kese.py -- <Poly Haven klasörü> <çıktı klasörü> <en> <örnek> <kişi:is,is;kişi:is…>
kişi: yetiskin | yasli | cocuk. is: u0..u2 uzanan el (açık → kapanan; kesenin arkasında kalan parmak görünmez) · u4 keseyi tutan el · a0 karşıdaki açık avuç · a3 keseyi almış avuç · k yalnız kese
Kese parmağın geçtiği yerde içeri göçer, yanından taşar: el havada durmaz."""
import sys,os,math; H_=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H_,os.path.join(H_,'../../../scripts/gorsel/sahne3d')]
from el_deri import *
from mathutils import noise
from mathutils.bvhtree import BVHTree
import ortak as O
a=sys.argv[sys.argv.index('--')+1:]; PH_,yol,W,ORN,ISL=a[0],a[1],int(a[2]),int(a[3]),[(q.split(':')[0],q.split(':')[1].split(',')) for q in a[4].split(';')]
E_=lambda ad,v: eval(os.environ[ad]) if ad in os.environ else v
el='r'; KISI={'yetiskin':('middleage_caucasian_male',(.13,.098,.074)),'yasli':('old_caucasian_male',(.115,.105,.095)),'cocuk':('young_caucasian_male2',(.155,.115,.075))}
for ad in KISI:
    if ad not in [q[0] for q in ISL]: bpy.data.objects.remove(bpy.data.objects[ad]); bpy.data.objects.remove(bpy.data.objects[ad+'_rig'])
# ── kese: gövde sahne3d/kese.py ile aynı; boyun z=0,1005 ──
dr=O.doku('fabric_leather_02',3.2,uv=False,renk=(.40,.30,.23),kabart=1.0,kaba=.62,doygun=.70)
P=[(0,.0),(.045,.001),(.066,.012),(.077,.034),(.074,.058),(.056,.080),(.030,.094),(.0165,.1005),(.0165,.1045),(.027,.113),(.037,.124),(.040,.130)]
def prof(v):
    f=v*(len(P)-1); i=min(len(P)-2,int(f)); t=f-i; p=[P[max(0,min(len(P)-1,i+k))] for k in (-1,0,1,2)]
    return [.5*(2*p[1][k]+(p[2][k]-p[0][k])*t+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*t*t+(3*p[1][k]-p[0][k]-3*p[2][k]+p[3][k])*t**3) for k in (0,1)]
def kf(u,v):
    q=u*math.tau; r,z=prof(v); bz=max(0,min(1,(v-.40)/.28)); ust=max(0,(v-.72)/.28)
    r*=1+.16*bz*(math.sin(q*11+1.4*math.sin(q*2))*.7+math.sin(q*5+1)*.5)*(1-.35*ust); r+=.012*bz*(1-ust)*math.sin(q*3+.5)
    para=max(0,1-abs(v-.27)/.26); r+=.0035*para*O.fbm(math.cos(q)*5,math.sin(q)*5,z*70,2); r*=1+.07*(1-bz)*math.sin(q*2+.9)
    r*=1-.16*max(0,min(1,(z-.035)/.05))*(1-ust); return r*math.cos(q),r*math.sin(q),z*1.10+.004*ust*math.sin(q*7)
KB=.74; NU,NV=300,200; kese=O.izgara(NU,NV,kf,dr); so=kese.modifiers.new('s','SOLIDIFY'); so.thickness=.0016; so.offset=-1
sm=O.duz((.13,.088,.055),.8,puruz=.6,polcek=200); bz_=[kf(i/48,.682) for i in range(48)]; ALTK=[kese]
for dz in (0,.0042): ALTK.append(O.boru([(p[0]*1.1,p[1]*1.1,p[2]+dz) for p in bz_],.0024,sm,True))
y0=bz_[0][2]; ALTK.append(O.boru([(-.004,-.021,y0),(-.02,-.036,y0-.004),(-.036,-.056,y0-.03),(-.040,-.066,y0-.062),(-.044,-.070,y0-.098)],.0021,sm)); ALTK.append(O.boru([(-.004,-.021,y0),(.012,-.034,y0-.002),(.026,-.054,y0-.032),(.030,-.066,y0-.07),(.028,-.072,y0-.112)],.0021,sm))
for o in ALTK: # hepsi ağ olsun, köşeleri dünyada tutulsun
    if o.type!='MESH': bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); vl.objects.active=o; bpy.ops.object.convert(target='MESH')
HAM=[]
for o in ALTK: q=np.empty(len(o.data.vertices)*3,'f4'); o.data.vertices.foreach_get('co',q); HAM.append(q.reshape(-1,3).copy())
def bul(Q,s): # u'da kapalı, v'de açık ızgarada yumuşat
    k=int(3*s); g=np.exp(-.5*(np.arange(-k,k+1)/s)**2); g/=g.sum(); Q=sum(np.roll(Q,i-k,1)*g[i] for i in range(2*k+1)); T=np.pad(Q,((k,k),(0,0)),'edge'); return sum(T[i:i+Q.shape[0]]*g[i] for i in range(2*k+1))
def kese_koy(T,elo=None,hal='yer'):
    # yerde: dibi yassılır, yana yayılır · asılı: akçeler dibe çöker, gövde uzayıp daralır · avuçta: yerdekine yakın
    M=np.array(T@Matrix.Scale(KB,4)); en_,boy_=dict(yer=(1.05,.95),asili=(.93,1.09),avuc=(1.02,.95))[hal]; P_=[]
    for h in HAM:
        h=h.copy(); b=np.clip((.112-h[:,2])/.05,0,1)[:,None]; h[:,:2]*=1+(en_-1)*b; h[:,2]=.1105+(h[:,2]-.1105)*boy_
        if hal=='asili': a_=np.clip((h[:,2]-.112)/.028,0,1)[:,None]; h[:,:2]*=1-.42*a_; h[:,0]-=.016*a_[:,0]; h[:,2]-=.006*a_[:,0] # ağzı avucun altında büzülür
        if hal=='yer': y=.1105*(1-boy_); h[:,2]=np.maximum(h[:,2],y+.006+.25*(h[:,2]-y-.006))
        P_.append(h@M[:3,:3].T+M[:3,3])
    orta=Vector((M@np.array((0,0,.062,1)))[:3])
    if elo:
        dg=bpy.context.evaluated_depsgraph_get(); ev=elo.evaluated_get(dg); me=ev.to_mesh(); me.transform(elo.matrix_world); me.calc_loop_triangles(); bv=BVHTree.FromPolygons([v.co[:] for v in me.vertices],[t.vertices[:] for t in me.loop_triangles],epsilon=0); ev.to_mesh_clear()
        ek0=Vector(M[:3,3]); ek1=Vector((M[:3,:3]@np.array((0,0,1)))).normalized(); V=P_[0]; D_=np.zeros(len(V)); Y=np.zeros((len(V),3))
        for i,p in enumerate(V):
            p=Vector(p); e=ek0+ek1*(p-ek0).dot(ek1) if hal!='avuc' else orta; y=(e-p); L_=y.length; y=y/max(L_,1e-6); Y[i]=y; q=bv.find_nearest(p,.05)
            if q[0] is None or (p-q[0]).dot(q[1])>=0: continue
            t=0
            while t<L_*.86:
                t+=.0012; r=p+y*t; q=bv.find_nearest(r,.05)
                if q[0] is None or (r-q[0]).dot(q[1])>.0004: break
            D_[i]=t
        G=D_.reshape(NV+1,-1) if len(D_)==(NV+1)*(len(D_)//(NV+1)) else D_.reshape(NV,-1); y1=bul(G,3.2); y2=bul(G,15); tas=np.clip(y2*1.0-G,0,None)*1.0*(G<.0005)
        son=np.maximum(G,y1*1.02)-bul(tas,3)*(1-np.clip(y1/.004,0,1)); P_[0]=V+Y*son.reshape(-1,1); print('goc',round(float(G.max()*1000),1),'mm',int((G>0).sum()))
        from mathutils.kdtree import KDTree
        kd=KDTree(len(V)); [kd.insert(v,i) for i,v in enumerate(V)]; kd.balance(); it=Y*son.reshape(-1,1)
        for j in range(1,len(P_)): P_[j]=np.array([p+it[kd.find(p)[1]] for p in P_[j]])
    for o,p in zip(ALTK,P_): o.matrix_world=Matrix(); o.data.vertices.foreach_set('co',p.astype('f4').ravel()); o.data.update()
# ── el ──
def kavra(R,acilar,bas,bilek,yay=(6,1,-4,-9)):
    for p in R.pose.bones: p.matrix_basis=Matrix()
    for p in R.pose.bones:
        if p.name[-2:]=='_'+el and p.name.split('_')[0] in F: R.data.bones[p.name].inherit_scale='NONE'; p.scale=((1,1,1),(.96,1,.96),(.90,1,.89))[int(p.name[-3])-1]
    vl.update(); X,d,n,c=cerceve(R,el); don(R,'hand_'+el,n,math.radians(bilek[1])); don(R,'hand_'+el,d.cross(n),math.radians(bilek[0])); X,d,n,c=cerceve(R,el); ek=d.cross(n)
    for (f,ac),ya in zip(acilar.items(),yay):
        don(R,f'{f}_01_{el}',n,math.radians(ya)*(1 if X.cross(d).dot(n)>0 else -1)*-1)
        for i,v in enumerate(ac): don(R,f'{f}_0{i+1}_{el}',ek,math.radians(v))
    t=(w(R,'thumb_03_'+el,'tail')-w(R,'thumb_01_'+el)).normalized()
    for i,(k,yan,bur) in enumerate(bas): don(R,f'thumb_0{i+1}_{el}',(t.cross(n)).normalized(),math.radians(k)); don(R,f'thumb_0{i+1}_{el}',X,math.radians(yan)); don(R,f'thumb_0{i+1}_{el}',d,math.radians(bur))
    return X,d,n,c
YEN=None
def yen(R,renk,bol):
    """Kaba dokuma yen: bileğe oturan kıvrık ağız, içi de kumaş; dirseğe doğru bollaşır, kıvrımları kolun ekseni boyunca akar."""
    global YEN
    if YEN: bpy.data.objects.remove(YEN)
    a_,b_=w(R,'hand_'+el),w(R,'lowerarm_'+el); ek=(b_-a_).normalized(); X=cerceve(R,el)[0]; u=(X-ek*X.dot(ek)).normalized(); v=ek.cross(u); n1,n2=150,200; V=[]; L_=(b_-a_).length; bas=L_*.10; k0=L_/.245
    IC=10; Z=[bas+.018*k0*(1-i/IC) for i in range(IC)]+[bas+.40*k0*(i/(n1-IC-1))**1.15 for i in range(n1-IC)]
    for i,z in enumerate(Z):
        s_=max(0,(z-bas)/(.40*k0)); ic=i<IC; agiz=math.exp(-((z-bas)/(.010*k0))**2)
        for j in range(n2):
            q=j/(n2-1)*2*math.pi; cq,sq=math.cos(q),math.sin(q); nz=lambda f,g,o: noise.noise(Vector((cq*f+o,sq*f,z/k0*g)))
            kiv=.0052*(1-abs(nz(1.2,30,3)))**3*(1-agiz)+.0060*nz(1.0,17,9)*(1-.7*agiz)+.0022*nz(2.6,48,5)*(1-agiz)
            r_=k0*(.0335*(1+.18*cq*cq)+bol*min(1,s_*2.6)**.8+kiv+.0016*agiz*(1+.6*nz(3,0,1)))-(.0034*k0 if ic else 0); V.append(tuple(a_+ek*z+(u*cq+v*sq*.86)*r_))
    me=bpy.data.meshes.new('yen'); me.from_pydata(V,[],[(i*n2+j,i*n2+j+1,(i+1)*n2+j+1,(i+1)*n2+j) for i in range(n1-1) for j in range(n2-1)]); me.shade_smooth(); YEN=bpy.data.objects.new('yen',me); S.collection.objects.link(YEN)
    kumas(YEN,[(j/(n2-1)*230,(z-bas)*1000,(z-bas)*1000+1.5 if i>=IC else 99) for i,z in enumerate(Z) for j in range(n2)],renk,.00055)
R0={ad:bpy.data.objects[ad+'_rig'].matrix_world.copy() for ad,_ in ISL}
def oturt(R,X,d,o_,Xh,dh,yer):                            # elin çerçevesini (X: serçeden işarete, d: parmak yönü) dünyada istenen yöne getir
    dh=(dh-Xh*dh.dot(Xh)).normalized(); K=Matrix((X,d,X.cross(d))).transposed().to_4x4(); K.translation=o_; M=Matrix((Xh,dh,Xh.cross(dh))).transposed().to_4x4(); M.translation=yer
    R.matrix_world=M@K.inverted()@R.matrix_world; vl.update()
lp=lambda p,q,t:[x+(y-x)*t for x,y in zip(p,q)]
def uzan(ad,t):                                           # 0 açık, 1 kavramış
    R=bpy.data.objects[ad+'_rig']; R.matrix_world=R0[ad]; vl.update()
    AC0=E_('AC0',{'index':(4,16,8),'middle':(10,20,10),'ring':(14,22,12),'pinky':(16,26,14)}); AC1=E_('AC1',{'index':(38,46,26),'middle':(46,50,28),'ring':(50,52,30),'pinky':(50,54,30)}); B0=E_('B0',[(-8,8,0),(0,0,0),(4,0,0)]); B1=E_('B1',[(32,-15,0),(26,0,0),(20,0,0)])
    X,d,n,c=kavra(R,{f:lp(AC0[f],AC1[f],t) for f in F},[lp(p,q,t) for p,q in zip(B0,B1)],E_('BIL',(6,10)),lp((9,2,-5,-12),(5,1,-3,-7),t)); s=(c-w(R,'hand_'+el)).length/.095
    y=E_('YER',(0.0,.022,.046)); o_=c+X*y[0]*s+d*y[1]*s+n*y[2]*s                      # avucun içindeki kavrama merkezi: parmak kapanırken yerinde kalır
    oturt(R,X,d,o_,Vector(E_('XH',(-.42,-.62,.60))).normalized(),Vector(E_('DH',(-.60,.74,.05))),Vector(E_('KM',(0,.016,-.013) if ad!='cocuk' else (.004,.010,-.004)))); yen(R,KISI[ad][1],.020)
def avuc(ad,t):
    R=bpy.data.objects[ad+'_rig']; R.matrix_world=R0[ad]; vl.update(); AC={f:lp((9+3*i,14+2*i,9),(26+2*i,30,18),t) for i,f in enumerate(F)}
    X,d,n,c=kavra(R,AC,[lp((-8,6,0),(10,24,0),t),lp((2,0,0),(12,4,0),t),(8,0,0)],E_('ABIL',(-34,0)),(7,2,-4,-10)); o_=c+d*.018+n*.012
    oturt(R,X,d,o_,Vector(E_('AXH',(-.80,-.55,.10))).normalized(),Vector(E_('ADH',(.58,-.78,-.10))),Vector(E_('AYR',(.004,0,-.097)))); yen(R,(.14,.14,.14),.026); print('avuc yonu',[round(q,2) for q in cerceve(R,el)[2]])
# ── kamera, ışık: göz hizası biraz üstten. Kışın yatık güneşi arkadan sağdan kenarı çizer, gök üstten yumuşak dolar, önden zayıf dolgu ──
cycles(W,W,ORN); S.cycles.max_bounces=6; S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.view_settings.look='AgX - Medium High Contrast'
c=bpy.data.cameras.new('k'); c.lens=E_('LENS',150); k=bpy.data.objects.new('k',c); S.collection.objects.link(k); S.camera=k; c.clip_start=.01; KY=Vector(E_('KAM',(-.50,-1.42,.52))); HD=Vector(E_('HD',(.035,0,-.045))); k.location=KY; k.rotation_euler=(HD-KY).to_track_quat('-Z','Y').to_euler()
def isik(p,h,g,renk,b): l=bpy.data.lights.new('l','AREA'); l.energy=g; l.color=renk; l.size=b; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(h)-Vector(p)).to_track_quat('-Z','Y').to_euler()
isik((-.95,-.55,.75),(0,0,-.03),E_('I1',17),(1,.93,.85),.34); isik((.50,.95,.50),(0,0,0),E_('I2',24),(1,.90,.78),.16); isik((.2,-.3,1.3),(0,0,0),E_('I3',7),(.84,.92,1),.9)
S.world.node_tree.nodes['Background'].inputs[0].default_value=(.80,.90,1,1); S.world.node_tree.nodes['Background'].inputs[1].default_value=.10
hazir=set()
for ad,isl in ISL:
    if ad not in hazir: ten(ad,KISI[ad][0]); kalici(ad); kes(ad,el); kisalt(ad,el); deri(ad,el); hazir.add(ad)
    B=bpy.data.objects[ad]
    for i in isl:
        T=Matrix.Rotation(math.radians(5),4,'Y')@Matrix.Translation((0,0,-.1025*1.10*KB)); g=int(i[1:]) if len(i)>1 else 0
        if i[0]=='u': uzan(ad,(0,.36,.72,1,1)[g])
        elif i[0]=='a': avuc(ad,g/3)
        elde=i in ('u4','a3'); kese_koy(T,B if elde else None,'asili' if i=='u4' else 'avuc' if i=='a3' else 'yer')
        for o in ALTK: o.hide_render=i=='a0' or i=='u0'; o.is_holdout=i in ('u1','u2')
        for q in KISI:
            if q in bpy.data.objects: bpy.data.objects[q].hide_render=q!=ad or i[0]=='k'
        if YEN: YEN.hide_render=i[0]=='k'
        S.render.filepath=f'{yol}/{ad}-{i}.png'; bpy.ops.render.render(write_still=True)
print('EL TAMAM')
