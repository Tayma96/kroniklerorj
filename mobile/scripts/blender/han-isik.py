# han-ici.py'nin üç ışık katmanını (EXR) dört resme çevirir: blender -b --python han-isik.py -- <kök>
# gece/gündüz x sönük/harlı ateş. Renk eğrisi Blender'ın AgX'i; değerler burada, yeniden render istemez.
import bpy,sys,glob,numpy as np
kok=sys.argv[sys.argv.index('--')+1]; sc=bpy.context.scene
def oku(g):
    i=bpy.data.images.load(sorted(glob.glob(f'{kok}_{g}_*.exr'))[-1]); a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)[...,:3],i.size
A,B=oku('ates'),oku('kandil'); A,sz=A; B=B[0]; G=oku('gok')[0]
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB'
ISIK={'gece':(2.2,.62,np.array([.62,.82,1.2])*.34,.35),'gunduz':(1.15,.28,np.array([1.75,1.6,1.32])*1.9,.3)}
for z,(a,k,g,poz) in ISIK.items():
    for ad,f in(('kis',.42),('har',1.35)):
        x=A*a*f+B*k*(.94 if ad=='kis' else 1.05)+G*g; x=x*2**poz
        i=bpy.data.images.new('s',sz[0],sz[1],float_buffer=True); i.colorspace_settings.name='Linear Rec.709'; t=np.ones((sz[1],sz[0],4),np.float32); t[...,:3]=x; i.pixels.foreach_set(t.ravel()); i.save_render(f'{kok}_{z}_{ad}.png',scene=sc)
