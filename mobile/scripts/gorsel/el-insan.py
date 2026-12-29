"""el-kese.py için üç yaştan beden (MPFB, CC0): blender -b --python el-insan.py -- insan3.blend"""
import bpy,sys
from bl_ext.user_default.mpfb.services.humanservice import HumanService
bpy.ops.wm.read_factory_settings(use_empty=True)
R=lambda:{"asian":.2,"caucasian":.75,"african":.05}
for ad,g,a,mu,we,pr in (("yetiskin",.72,.55,.62,.45,.5),("yasli",.62,.95,.38,.36,.5),("cocuk",.5,.17,.45,.5,.5)):
    b=HumanService.create_human(macro_detail_dict={"gender":g,"age":a,"muscle":mu,"weight":we,"proportions":pr,"height":.5,"cupsize":.3,"firmness":.5,"race":R()}); b.name=ad
    r=HumanService.add_builtin_rig(b,"game_engine"); r.name=ad+"_rig"; print(ad,b.dimensions[:])
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print("TAMAM")
