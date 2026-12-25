import bpy,sys,os
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
bpy.ops.wm.read_factory_settings(use_empty=True)
D=LocationService.get_user_data()
print("SKINS",[x for x in os.listdir(D+"/skins")][:80])
for ad,m in (("bebek",{"gender":0.5,"age":0.0,"muscle":0.45,"weight":0.72,"proportions":0.5,"height":0.35,"cupsize":0.5,"firmness":0.5,"race":{"asian":0.2,"caucasian":0.75,"african":0.05}}),("yetiskin",{"gender":0.62,"age":0.55,"muscle":0.55,"weight":0.5,"proportions":0.5,"height":0.55,"cupsize":0.3,"firmness":0.5,"race":{"asian":0.2,"caucasian":0.75,"african":0.05}})):
    b=HumanService.create_human(macro_detail_dict=m); b.name=ad
    r=HumanService.add_builtin_rig(b,"game_engine"); r.name=ad+"_rig"
    print(ad,b.dimensions[:],[q.name for q in r.data.bones][:70])
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
