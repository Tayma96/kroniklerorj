"""İlk evlat anı: bebeğin eli yetişkin parmağını kavrar. Önce evlat-insan.py ile insan.blend kurulur (Blender 4.2 + MPFB).
Kullanım: blender -t 4 -b insan.blend --python-exit-code 1 --python evlat-eli.py -- <cikti> <en> <ornek> <q,q,...>   (q: 0 açık, 1 kavramış)"""
import bpy,sys,os,math
import numpy as np
from mathutils import Matrix,Vector,Quaternion
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
a=sys.argv[sys.argv.index('--')+1:]; yol,W,ORN=a[0],int(a[1]),int(a[2]); QL=[float(x) for x in a[3].split(',')]; KL=[0] if len(a)<5 else range(len(a[4].split(';'))); LAM=os.environ.get('LAMBA','.075,.195,.05').split(';')
S=bpy.context.scene; D=LocationService.get_user_data(); vl=bpy.context.view_layer
F=['index','middle','ring','pinky']
def ten(ad,skin):
    HumanService.set_character_skin(D+"/skins/"+skin+"/"+skin+".mhmat",bpy.data.objects[ad],skin_type="ENHANCED_SSS")
ten('bebek','young_caucasian_male'); ten('yetiskin','middleage_caucasian_male')
OSL="""
float cizgi(float x,float en){return exp(-(x/en)*(x/en));}
void hucre(point p,output float d1,output float d2){ d1=9;d2=9; point k=floor(p); for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int l=-1;l<2;l++){ point c=k+vector(i,j,l); float d=distance(p,c+cellnoise(c)*0.0+(vector)cellnoise(c+0.5)); if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d; } }
shader deri(vector Yer=0,vector Eklem=0,float Sirt=0,float Tirnak=0,float Uc=1,color Doku=.5,float Bebek=0,float Kir=0,output color Renk=.5,output float Yuk=0,output float Puruz=.5,output float Sss=.1){
  point mm=(point)(Yer*1000); float sirt=smoothstep(-.15,.45,Sirt), kes=1-(1-Bebek)*smoothstep(.0118,.0126,Uc+.0004*noise("perlin",(point)(Yer*600))), t=smoothstep(.62,.86,Tirnak)*kes, dip=clamp(4*t*(1-t)+(1-Bebek)*cizgi(Uc*1000-12.6,.7)*step(.5,Tirnak),0,1);
  float eg=(noise("perlin",mm/3.0)*1.1+noise("perlin",mm/1.1)*.35);
  float h=0,kiz=0;
  for(int i=0;i<3;i++){ float x=Eklem[i]*1000+eg*(1+.5*i*.5), z=cizgi(x,i==0?7:4.6);
    float ince=0; for(int n=-3;n<4;n++){ float o=n*1.05+noise("perlin",point(n*3.1,i*7.7,mm[0]*.2))*.45*(.6+.4*abs(n)); ince+=cizgi(x-o,.20)*(1-.11*abs(n)); }
    float ic=cizgi(x-.5,.42)+.65*cizgi(x+1.5,.34);
    h-=(i==0?.35:1)*mix(ic*1.15,ince*mix(.50,.30,Bebek),sirt)*mix(1,.8,Bebek);
    kiz+=z*mix(.35,.9,sirt); }
  float d1,d2; hucre(mm/(Bebek>.5?.42:.62),d1,d2); float goz=smoothstep(0,.32,d2-d1);
  float d3,d4; hucre(mm/1.7+.4*noise("perlin",mm/2),d3,d4); float ag=smoothstep(0,.16,d4-d3);
  h+=(goz-1)*mix(.19,.10,Bebek)+(ag-1)*mix(.15,.05,Bebek)+noise("perlin",mm/.9)*.18;
  float alaca=.5+.5*noise("perlin",mm/7.0)+.22*noise("perlin",mm/2.2);
  float uc=1-smoothstep(.002,.013,Uc); kiz=clamp(kiz*.55+uc*.75,0,1)*(.55+.6*alaca)+dip*.55;
  float g=luminance(Doku); color d=mix(color(g),Doku,.82);
  color c=d*mix(color(1.02,.97,.93),color(1.16,1.05,1.0),Bebek);
  c=mix(c,c*color(1.12,.66,.58),clamp(kiz*mix(.72,.95,Bebek),0,1)); c*=.86+.28*alaca; c*=1-.12*(1-goz)*(1-Bebek*.6);
  c*=1-.22*clamp(-h*.45,0,1);
  color tr=mix(color(.70,.44,.35),color(.78,.50,.42),Bebek)*(1-.10*noise("perlin",mm/.5)); 
  float ay=smoothstep(.0098,.0104,Uc)*(1-Bebek), kn=1-smoothstep(.0012,.0030,Uc+.0004*noise("perlin",mm/2)); // tırnak ayı ve serbest kenar
  tr=mix(tr,color(.80,.62,.53),max(ay*.55,kn*mix(.75,.4,Bebek)));
  Renk=mix(c,tr,t); Renk=mix(Renk,Renk*color(.80,.52,.46),dip*.6); Yuk=mix(h,.05*noise("perlin",mm/2.5),t)*(1-dip*.3)-dip*.5;
  Puruz=mix(mix(.62,.58,Bebek)+.12*alaca-.06*uc,.36,t); Sss=mix(mix(.16,.26,Bebek),.05,t);
}"""
DOKUMA="""
shader dokuma(vector Uv=0,color Boya=.5,output color Renk=.5,output float Yuk=0){   // Uv mm: çözgü/atkı, 6 mm'de dikişli kenar
  float x=Uv[0]+.25*noise("perlin",Uv[0]*.2,Uv[1]*.6), y=Uv[1]+.25*noise("perlin",Uv[1]*.2+9,Uv[0]*.6), a=1.05; float i=floor(x/a),j=floor(y/a);
  float uu=abs(sin(M_PI*x/a)),vv=abs(sin(M_PI*y/a)); float ust=mod(i+j,2); float kal=.75+.5*cellnoise(ust>.5?i:j+77);
  Yuk=(ust>.5?pow(uu,.6)*(.55+.45*vv):pow(vv,.6)*(.55+.45*uu))*kal;
  float lek=noise("perlin",Uv/9); float bi=cellnoise(ust>.5?i:j+177); float dik=exp(-pow((Uv[2]-7)/.35,2))*step(.42,mod(Uv[1]/2.6,1)); float kiv=exp(-pow((Uv[2]-7)/.8,2)); Yuk+=dik*1.6-kiv*.9;
  Renk=Boya*(.62+.42*Yuk)*(.86+.28*bi)*(1+.35*dik)*(.92+.2*lek);
}"""
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.shading_system=True; tx=bpy.data.texts.new('deri.osl'); tx.write(OSL)
def deri(ad,el):                                          # gözenek, boğum çizgisi, tırnak dibi, kızarıklık: köşe özniteliklerinden
    b,r=bpy.data.objects[ad],bpy.data.objects[ad+'_rig']; me=b.data; g={v.index:v.name for v in b.vertex_groups}; T=b.matrix_world.inverted()@r.matrix_world; n=len(me.vertices)
    bs=lambda ad_,u='head_local': T@getattr(r.data.bones[ad_],u)
    par={f:([bs(f'{f}_0{i}_{el}') for i in (1,2,3)],bs(f'{f}_03_{el}','tail_local')) for f in F+['thumb']}
    ix,pk,mo=bs('index_01_'+el),bs('pinky_01_'+el),bs('middle_01_'+el); d=(bs('middle_03_'+el,'tail_local')-mo).normalized(); X=(ix-pk); X=(X-d*X.dot(d)).normalized(); av=d.cross(X).normalized()
    if (bs('thumb_03_'+el,'tail_local')-(ix+pk)/2).dot(av)<0: av=-av
    ek=np.full((n,3),-.05,'f4'); st=np.zeros(n,'f4'); ti=np.zeros(n,'f4'); uc=np.full(n,.05,'f4'); yer=np.zeros((n,3),'f4'); ol=b.matrix_world.to_scale()[0]
    for v in me.vertices:
        w_={g[x.group]:x.weight for x in v.groups}; ti[v.index]=1. if w_.get('fingernails',0)>.3 else 0.; yer[v.index]=v.co*ol; st[v.index]=-v.normal.dot(av)
        top={f:sum(w_.get(f'{f}_0{i}_{el}',0) for i in (1,2,3)) for f in par}; f=max(top,key=top.get)
        if f=='thumb': st[v.index]=v.normal.dot((X-av*.2).normalized())
        if top[f]<.3: continue
        J,u=par[f]; ax=[(J[1]-J[0]).normalized(),((J[2]-J[0])).normalized(),(u-J[1]).normalized()]
        for i in range(3): ek[v.index,i]=(v.co-J[i]).dot(ax[i])*ol
        if f=='thumb': ek[v.index,0]=-.05
        uc[v.index]=(u-v.co).length*ol
    print(ad,'tirnak kose',int(ti.sum()),'uc araligi',uc[ti>0].min(),uc[ti>0].max())
    for a_,t_,v_ in (('d_ek','FLOAT_VECTOR',ek),('d_yer','FLOAT_VECTOR',yer),('d_st','FLOAT',st),('d_ti','FLOAT',ti),('d_uc','FLOAT',uc)):
        me.attributes.new(a_,t_,'POINT').data.foreach_set('vector' if t_!='FLOAT' else 'value',v_.ravel())
    im=next(q.image for q in next(q for q in b.material_slots[0].material.node_tree.nodes if q.type=='GROUP').node_tree.nodes if q.type=='TEX_IMAGE' and q.name=='DiffuseTexture')
    m=bpy.data.materials.new('deri_'+ad); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; o=N.new('ShaderNodeScript'); o.mode='INTERNAL'; o.script=tx; o.update() if hasattr(o,'update') else None
    for a_,k_,s_ in (('d_ek','Eklem','Vector'),('d_yer','Yer','Vector'),('d_st','Sirt','Fac'),('d_ti','Tirnak','Fac'),('d_uc','Uc','Fac')):
        q=N.new('ShaderNodeAttribute'); q.attribute_name=a_; L.new(q.outputs[s_],o.inputs[k_])
    q=N.new('ShaderNodeTexImage'); q.image=im; L.new(q.outputs[0],o.inputs['Doku']); bb=ad=='bebek'; o.inputs['Bebek'].default_value=float(bb)
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=float(os.environ.get('KABART','.00026'))*(.75 if bb else 1); L.new(o.outputs['Yuk'],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal'])
    L.new(o.outputs['Renk'],p.inputs['Base Color']); L.new(o.outputs['Puruz'],p.inputs['Roughness']); L.new(o.outputs['Sss'],p.inputs['Subsurface Weight'])
    p.inputs['Subsurface Radius'].default_value=(1,.32,.16); p.inputs['Subsurface Scale'].default_value=.0016 if bb else .0013; p.inputs['Specular IOR Level'].default_value=.34; p.inputs['Coat Weight'].default_value=0; p.inputs['Sheen Weight'].default_value=.12; p.inputs['Sheen Roughness'].default_value=.4
    me.materials.clear(); me.materials.append(m)
def kes(ad,el):
    b=bpy.data.objects[ad]; g={v.index:v.name for v in b.vertex_groups}; ok={'lowerarm_'+el,'hand_'+el,*[f'{f}_0{i}_{el}' for f in F+['thumb'] for i in (1,2,3)]}
    sil=[v.index for v in b.data.vertices if sum(x.weight for x in v.groups if g[x.group] in ok)<.35]
    for m in list(b.modifiers):
        if m.type=='MASK': pass
    import bmesh
    bm=bmesh.new(); bm.from_mesh(b.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in sil],context='VERTS')
    b.shape_key_clear() if b.data.shape_keys else None
    bm.to_mesh(b.data); bm.free(); s=b.modifiers.new('s','SUBSURF'); s.levels=1; s.render_levels=2; b.data.shade_smooth()
for ad,el in (('bebek','r'),('yetiskin','l')):
    b=bpy.data.objects[ad]
    if b.data.shape_keys: # makro şekilleri kalıcılaştır
        vl.objects.active=b; b.select_set(True); bpy.ops.object.shape_key_add(from_mix=True); 
        k=b.data.shape_keys.key_blocks; son=np.empty(len(b.data.vertices)*3); k[-1].data.foreach_get('co',son); b.shape_key_clear(); b.data.vertices.foreach_set('co',son); b.select_set(False)
    kes(ad,el); deri(ad,el)
def w(r,ad,uc='head'): return r.matrix_world@getattr(r.pose.bones[ad],uc)
def cerceve(r,el):
    ix,pk=w(r,'index_01_'+el),w(r,'pinky_01_'+el); d=(w(r,'middle_03_'+el,'tail')-w(r,'middle_01_'+el)).normalized(); X=(ix-pk); X=(X-d*X.dot(d)).normalized(); n=d.cross(X).normalized()
    c=(ix+pk+2*w(r,'hand_'+el))/4
    if (w(r,'thumb_03_'+el,'tail')-(ix+pk)/2).dot(n)<0: n=-n
    return X,d,n,(ix+pk)/2
def don(r,b,eks,ac):
    pb=r.pose.bones[b]; iM=r.matrix_world.inverted(); h=pb.head.copy(); ax=(iM.to_3x3()@eks).normalized()
    pb.matrix=Matrix.Translation(h)@Matrix.Rotation(ac,4,ax)@Matrix.Translation(-h)@pb.matrix; vl.update()
def kapa(r,el,acilar,bas):   # acilar: parmak->(a1,a2,a3) derece; bas: başparmak
    for p in r.pose.bones: p.matrix_basis=Matrix()
    if r is bR:                                             # tombul bebek eli: boğumlar kısa ve dolgun
        for p in r.pose.bones:
            if p.name[-2:]=='_r' and p.name.split('_')[0] in F+['thumb']:
                r.data.bones[p.name].inherit_scale='NONE'; k=int(p.name[-3]); p.scale=((1.10,.93,1.12),(1.03,.92,1.04),(.93,.95,.92))[k-1]
    else:                                                   # yetişkin parmağı uca doğru incelir
        for p in r.pose.bones:
            if p.name[-2:]=='_l' and p.name.split('_')[0] in F: r.data.bones[p.name].inherit_scale='NONE'; k=int(p.name[-3]); p.scale=((1,1,1),(.93,1,.94),(.85,1,.84))[k-1]
    vl.update(); X,d,n,c=cerceve(r,el); ek=d.cross(n)   # d'yi n'ye çeviren eksen
    for f,ac in acilar.items():
        for i,v in enumerate(ac): don(r,f'{f}_0{i+1}_{el}',ek,math.radians(v))
    if bas:
        t=(w(r,'thumb_03_'+el,'tail')-w(r,'thumb_01_'+el)).normalized()
        for i,(k,yan) in enumerate(bas):
            don(r,f'thumb_0{i+1}_{el}',(t.cross(n)).normalized(),math.radians(k)); don(r,f'thumb_0{i+1}_{el}',n,math.radians(yan))
bR=yR=None
bR,yR=bpy.data.objects['bebek_rig'],bpy.data.objects['yetiskin_rig']
def oturt(r,el,hedef):  # el çerçevesini hedef matrise taşı
    X,d,n,c=cerceve(r,el); M=Matrix((X,d,n)).transposed().to_4x4(); M.translation=c
    r.matrix_world=hedef@M.inverted()@r.matrix_world; vl.update()
# sahne ekseni: bebek eli: X yanal(serçe->işaret), Y parmak yönü, Z avuç normali
r=bR; r.scale=(float(os.environ.get('OLC','.85')),)*3; vl.update()
kapa(yR,'l',{'index':(4,6,4),'middle':(70,80,50),'ring':(75,85,50),'pinky':(78,85,50)},[(25,0),(30,0),(20,0)])
KA,KB,KC,BK=[float(x) for x in os.environ.get('ACI','28,42,42,-4').split(',')]
def bebek(q):
    oturt_onceki=None
    kapa(bR,'r',{'index':(2+KA*q*.8,10+KB*q*.86,6+KC*q*.7),'middle':(0+KA*q,12+KB*q,8+KC*q),'ring':(4+KA*q,14+KB*q,8+KC*q),'pinky':(8+KA*q,16+KB*q,8+KC*q)},[(8+BK*q,-10*q),(8+BK*q,0),(6+BK*q,0)])
bebek(0)
oturt(bR,'r',Matrix())
# yetişkin işaret parmağı: orta/uç boğumu bebek avcunda, eksen X boyunca
p2,p3,uc=w(yR,'index_02_l'),w(yR,'index_03_l'),w(yR,'index_03_l','tail')
yon=(uc-p2).normalized(); X,d,n,c=cerceve(yR,'l')
yc=(Vector((1,0,0)))                                    # uç, bebeğin işaret parmağı/başparmak yanından çıkar
el_L=(w(bR,'middle_01_r')-w(bR,'hand_r')).length; print('bebek avuc',el_L,'yet parmak',(uc-p2).length)
hed_n=Vector((0,-.35,-1)).normalized()                  # yetişkin parmak içi bebeğe dönük
A=Matrix((yon,(n.cross(yon)).normalized(),n-yon*n.dot(yon))).transposed(); A=Matrix((A.col[0],A.col[1],A.col[2].normalized())).transposed()
hn=(hed_n-yc*hed_n.dot(yc)).normalized(); B=Matrix((yc,hn.cross(yc).normalized(),hn)).transposed()
R=(B@A.transposed()).to_4x4(); hedefUc=Vector((float(os.environ.get('UX','.030')),float(os.environ.get('UY','.002')),float(os.environ.get('UZ','.0132'))))
ko=float(os.environ.get('YOLC','.98')); yR.matrix_world=Matrix.Translation(hedefUc)@R@Matrix.Scale(ko,4)@Matrix.Translation(-uc)@yR.matrix_world; vl.update()
# bebeğin kolu: kıvrımlı keten yen
from mathutils import noise
def yen():
    a,b=w(bR,'hand_r'),w(bR,'lowerarm_r'); ek=(b-a).normalized(); u=ek.orthogonal().normalized(); v=ek.cross(u); n1,n2=70,120; P=[]
    for i in range(n1):
        s_=i/(n1-1); z=.004+s_*.075
        for j in range(n2):
            q=j/(n2-1)*2*math.pi; kv=.0010*math.sin(z*300+2.2*noise.noise(Vector((math.cos(q)*1.5,math.sin(q)*1.5,z*30)))*3)+.0022*noise.noise(Vector((math.cos(q)*1.2+4,math.sin(q)*1.2,z*55)))
            r_=.0190+.007*s_+kv-(.0035 if s_<.04 else 0)*(1-s_/.04)
            P.append(tuple(a+ek*(z if s_>0 else z+.004)+(u*math.cos(q)+v*math.sin(q))*(r_ if s_>.0 else r_-.003)))
    me=bpy.data.meshes.new('yen'); me.from_pydata(P,[],[(i*n2+j,i*n2+j+1,(i+1)*n2+j+1,(i+1)*n2+j) for i in range(n1-1) for j in range(n2-1)]); me.shade_smooth(); o=bpy.data.objects.new('yen',me); S.collection.objects.link(o)
    kumas(o,[(j/(n2-1)*132,i/(n1-1)*79,i/(n1-1)*79) for i in range(n1) for j in range(n2)],(.42,.33,.23),.00026)
def kumas(o,uv,renk,kab):
    me=o.data; me.attributes.new('d_uv','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array(uv,'f4').ravel()); m=bpy.data.materials.new('kumas'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; p.inputs['Roughness'].default_value=.92; p.inputs['Specular IOR Level'].default_value=.15; p.inputs['Sheen Weight'].default_value=.25
    tx2=bpy.data.texts.get('dokuma.osl') or bpy.data.texts.new('dokuma.osl'); tx2.clear(); tx2.write(DOKUMA); q=N.new('ShaderNodeScript'); q.mode='INTERNAL'; q.script=tx2; t=N.new('ShaderNodeAttribute'); t.attribute_name='d_uv'; L.new(t.outputs['Vector'],q.inputs['Uv']); q.inputs['Boya'].default_value=(*renk,1)
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=kab; L.new(q.outputs['Yuk'],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal']); L.new(q.outputs['Renk'],p.inputs['Base Color']); me.materials.append(m)
yen()
def ortu():                                               # altta yumuşak dokuma örtü
    X,Y=np.meshgrid(np.linspace(-.16,.16,220),np.linspace(-.16,.16,220),indexing='ij'); Z=np.array([[-.034-.016*noise.noise(Vector((x*13,y*13,4)))-.006*noise.noise(Vector((x*34+2,y*34,1))) for y in Y[0]] for x in X[:,0]])
    me=bpy.data.meshes.new('ortu'); me.from_pydata(np.stack([X,Y,Z],-1).reshape(-1,3).tolist(),[],[(i*220+j,(i+1)*220+j,(i+1)*220+j+1,i*220+j+1) for i in range(219) for j in range(219)]); me.shade_smooth(); o=bpy.data.objects.new('ortu',me); S.collection.objects.link(o); kumas(o,[(x*640,y*640,99) for x in X[:,0] for y in Y[0]],(.21,.11,.06),.0004)
ortu()
# kamera, ışık
S.render.engine='CYCLES'; S.cycles.samples=ORN; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.max_bounces=5; S.render.resolution_x=W; S.render.resolution_y=W*6//5; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[1].default_value=0
c=bpy.data.cameras.new('k'); c.lens=125; c.sensor_fit='HORIZONTAL'; k=bpy.data.objects.new('k',c); S.collection.objects.link(k); S.camera=k; c.clip_start=.01; c.dof.use_dof=True; c.dof.aperture_fstop=9
def bak(o,p,h=Vector((.002,-.010,.006)),up=None):
    o.location=p; o.rotation_euler=((h-Vector(p)).to_track_quat('-Z','Y')@Quaternion((0,0,1),math.radians(float(os.environ.get('ROLL','155')) if o is k else 0))).to_euler()
KAM=[tuple(float(x) for x in y.split(',')) for y in (a[4] if len(a)>4 else '.10,.10,.30,-110').split(';')]   # x,y,z,dönüş
def isik(lam,t='kandil+dolgu'):   # lam: kandilin dünya yeri (örtünün üstünde kalmalı)
    for o in [o for o in S.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
    m=k.matrix_world.to_3x3()
    for ad in t.split('+'):
        l=bpy.data.lights.new(ad,'AREA'); o=bpy.data.objects.new(ad,l); S.collection.objects.link(o)
        if ad=='kandil': l.energy=float(os.environ.get('GUC','.42')); l.color=(1,.66,.40); l.size=.03; v=Vector([float(x) for x in lam.split(',')])
        else: l.energy=.10; l.color=(.55,.66,1); l.size=.25; v=m@Vector((.30,-.02,-.05))
        bak(o,Vector(v)+Vector((0,0,.006)))
if os.environ.get('KAYDET'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['KAYDET'])
for q in QL:
    M=bR.matrix_world.copy(); bebek(q)
    for ki in KL:
        os.environ['ROLL']=str(KAM[ki][3]); bak(k,Vector(KAM[ki][:3])); c.dof.focus_distance=(Vector(KAM[ki][:3])-Vector((.004,.0,.012))).length; vl.update()
        ek='' if len(KAM)<2 else '-%d'%ki
        for li,t in enumerate(LAM):
            isik(t); ek=ek if len(LAM)<2 else '-l%d'%li; S.render.filepath=f'{yol}/e{q:.3f}{ek}.png'; bpy.ops.render.render(write_still=True)
print('EL TAMAM')
