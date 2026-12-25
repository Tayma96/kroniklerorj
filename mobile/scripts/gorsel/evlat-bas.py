"""Uyuyan bebeğin başı: insan.blend'deki bebekten (evlat-insan.py) alınır, göz kapakları kapatılır, boyundan kesilir -> bas.npz (besik.py okur).
Kullanım: blender -b insan.blend --python-exit-code 1 --python evlat-bas.py -- <bas.npz>"""
import bpy, sys, os, gzip, glob
import numpy as np
yol = sys.argv[sys.argv.index("--") + 1]; b = bpy.data.objects["bebek"]; me = b.data; n = len(me.vertices); kb = me.shape_keys.key_blocks
P = np.empty(n * 3, "f"); kb[0].data.foreach_get("co", P); B0 = P.copy()
for k in kb[1:]:
    if k.value and not k.mute: q = np.empty(n * 3, "f"); k.data.foreach_get("co", q); P += (q - B0) * k.value
P = P.reshape(-1, 3); D = os.path.expanduser("~/.config/blender/4.2/extensions/user_default/mpfb/data/targets/expression/units/caucasian/")
olc = 1.0
for ad, g in (("eye-right-closure", 1.), ("eye-left-closure", 1.), ("mouth-compression", .0)):
    f = D + ad + ".target.gz"
    if not g or not os.path.exists(f): continue
    for s in gzip.open(f, "rt"):
        t = s.split()
        if len(t) == 4 and t[0].isdigit(): P[int(t[0])] += np.array((float(t[1]), -float(t[3]), float(t[2]))) * .1 * g * olc
gv = {g.name: g.index for g in b.vertex_groups}; body = np.zeros(n, bool)
for v in me.vertices:
    for g in v.groups:
        if g.group == gv["body"] and g.weight > .5: body[v.index] = True
r = bpy.data.objects["bebek_rig"].data.bones; z0 = r["head"].head_local.z; print("bas", z0, P[body][:, 2].max(), "boy", np.ptp(P[body][:, 2]))
tut = body & (P[:, 2] > z0 - .030); Y = [tuple(f.vertices) for f in me.polygons if all(tut[i] for i in f.vertices)]; ix = -np.ones(n, int); w = np.unique(np.concatenate([np.array(f) for f in Y])); ix[w] = np.arange(len(w)); Q = P[w]; o = (Q[Q[:, 2] > z0 + .01].min(0) + Q[Q[:, 2] > z0 + .01].max(0)) / 2
np.savez_compressed(yol, V=(Q - o).astype("f4"), Y=np.array([[ix[i] for i in (f if len(f) == 4 else (*f, f[-1]))] for f in Y], "i4")); print("BAS TAMAM", len(w), len(Y), np.ptp(Q, 0), Q.min(0) - o)
