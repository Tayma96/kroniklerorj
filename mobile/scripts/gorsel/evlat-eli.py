"""İlk evlat anı: bebeğin eli yetişkin parmağını kavrar. Önce evlat-insan.py ile insan.blend kurulur (Blender 4.2 + MPFB).
Kullanım: blender -t 4 -b insan.blend --python-exit-code 1 --python evlat-eli.py -- <cikti> <en> <ornek> <q,q,...>   (q: 0 açık, 1 kavramış)"""
import bpy,sys,os,math
import numpy as np
from mathutils import Matrix,Vector,Quaternion
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
a=sys.argv[sys.argv.index('--')+1:]; yol,W,ORN=a[0],int(a[1]),int(a[2]); QL=[float(x) for x in a[3].split(',')]; KL=[0] if len(a)<5 else range(len(a[4].split(';'))); KAT=['kandil+dolgu']
S=bpy.context.scene; D=LocationService.get_user_data(); vl=bpy.context.view_layer
F=['index','middle','ring','pinky']
def ten(ad,skin):
    b=bpy.data.objects[ad]
    HumanService.set_character_skin(D+"/skins/"+skin+"/"+skin+".mhmat",b,skin_type="ENHANCED_SSS")
ten('bebek','young_caucasian_male'); ten('yetiskin','middleage_caucasian_male')
for ad in ('bebek','yetiskin'):
    for ms in bpy.data.objects[ad].material_slots:
        for nt in [ms.material.node_tree]+[n.node_tree for n in ms.material.node_tree.nodes if n.type=='GROUP']:
            for n in nt.nodes:
                if n.type=='BUMP': print('BUMP',ad,n.inputs['Strength'].default_value,n.inputs['Strength'].is_linked);  [nt.links.remove(l) for l in list(n.inputs['Strength'].links)]; n.inputs['Strength'].default_value=.03 if ad=='bebek' else .07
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
    kes(ad,el)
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
                r.data.bones[p.name].inherit_scale='NONE'; k=int(p.name[-3]); p.scale=((1.14,.93,1.16),(1.14,.90,1.14),(1.06,.90,1.08))[k-1]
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
r=bR; r.scale=(float(os.environ.get('OLC','.92')),)*3; vl.update()
kapa(yR,'l',{'index':(4,6,4),'middle':(70,80,50),'ring':(75,85,50),'pinky':(78,85,50)},[(25,0),(30,0),(20,0)])
KA,KB,KC,BK=[float(x) for x in os.environ.get('ACI','30,40,40,-4').split(',')]
def bebek(q):
    oturt_onceki=None
    kapa(bR,'r',{'index':(2+KA*q,10+KB*q,6+KC*q),'middle':(0+KA*q,12+KB*q,8+KC*q),'ring':(4+KA*q,14+KB*q,8+KC*q),'pinky':(8+KA*q,16+KB*q,8+KC*q)},[(8+BK*q,-10*q),(8+BK*q,0),(6+BK*q,0)])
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
R=(B@A.transposed()).to_4x4(); hedefUc=Vector((float(os.environ.get('UX','.030')),float(os.environ.get('UY','.002')),float(os.environ.get('UZ','.0115'))))
ko=float(os.environ.get('YOLC','.78')); yR.matrix_world=Matrix.Translation(hedefUc)@R@Matrix.Scale(ko,4)@Matrix.Translation(-uc)@yR.matrix_world; vl.update()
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
    m=bpy.data.materials.new('keten'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; p.inputs['Base Color'].default_value=(.62,.50,.36,1); p.inputs['Roughness'].default_value=.9; p.inputs['Sheen Weight'].default_value=.4
    wv=N.new('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value=1400; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.0004; L.new(wv.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal']); me.materials.append(m)
yen()
def ortu():                                               # altta yumuşak dokuma örtü
    X,Y=np.meshgrid(np.linspace(-.16,.16,220),np.linspace(-.16,.16,220),indexing='ij'); Z=np.array([[-.034-.016*noise.noise(Vector((x*13,y*13,4)))-.006*noise.noise(Vector((x*34+2,y*34,1))) for y in Y[0]] for x in X[:,0]])
    me=bpy.data.meshes.new('ortu'); me.from_pydata(np.stack([X,Y,Z],-1).reshape(-1,3).tolist(),[],[(i*220+j,(i+1)*220+j,(i+1)*220+j+1,i*220+j+1) for i in range(219) for j in range(219)]); me.shade_smooth(); o=bpy.data.objects.new('ortu',me); S.collection.objects.link(o); me.materials.append(bpy.data.materials['keten'])
ortu()
# kamera, ışık
S.render.engine='CYCLES'; S.cycles.samples=ORN; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.max_bounces=5; S.render.resolution_x=W; S.render.resolution_y=W*6//5; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[1].default_value=0
c=bpy.data.cameras.new('k'); c.lens=125; c.sensor_fit='HORIZONTAL'; k=bpy.data.objects.new('k',c); S.collection.objects.link(k); S.camera=k; c.clip_start=.01
def bak(o,p,h=Vector((.002,-.010,.006)),up=None):
    o.location=p; o.rotation_euler=((h-Vector(p)).to_track_quat('-Z','Y')@Quaternion((0,0,1),math.radians(float(os.environ.get('ROLL','155')) if o is k else 0))).to_euler()
KAM=[tuple(float(x) for x in y.split(',')) for y in (a[4] if len(a)>4 else '.10,.10,.30,-110').split(';')]   # x,y,z,dönüş
def isik(t):
    for o in [o for o in S.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
    m=k.matrix_world.to_3x3()
    for ad in t.split('+'):
        l=bpy.data.lights.new(ad,'AREA'); o=bpy.data.objects.new(ad,l); S.collection.objects.link(o)
        if ad=='kandil': l.energy=.72; l.color=(1,.55,.24); l.size=.05; v=m@Vector(tuple(float(x) for x in os.environ.get('LAMBA','.13,.17,.06').split(',')))
        else: l.energy=.20; l.color=(.5,.65,1); l.size=.25; v=m@Vector((.30,-.02,-.05))
        bak(o,Vector(v)+Vector((0,0,.006)))
if os.environ.get('KAYDET'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['KAYDET'])
for q in QL:
    M=bR.matrix_world.copy(); bebek(q)
    for ki in KL:
        os.environ['ROLL']=str(KAM[ki][3]); bak(k,Vector(KAM[ki][:3])); vl.update()
        ek='' if len(KAM)<2 else '-%d'%ki
        for t in KAT:
            isik(t); S.render.filepath=f'{yol}/e{q:.3f}{ek}.png'; bpy.ops.render.render(write_still=True)
print('EL TAMAM')
