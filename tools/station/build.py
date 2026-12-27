"""Turns the Blender model of the space station (Lagrange Mk II) into the files the website loads.

    blender -b Lagrange-MkII.blend -P tools/station/build.py
    (or, with "pip install bpy":  python tools/station/build.py Lagrange-MkII.blend)

It needs Node (it runs gltfpack through npx) and never changes the .blend. See README.md next to this file.

It writes assets/space/station-{high,medium,light}.glb.gz and assets/space/station.json. The model goes to the web as a
handful of meshes, one for each thing that moves by itself. A colour on each corner says what it's made of (red: its number
in the palette in station.json), how shaded the corner is (green), a random number for the piece it belongs to (blue) and
how much light falls on it from the station's own windows and lamps (alpha, as a square root). js/space/station.js does the
rest.
"""
import bpy, collections, gzip, json, math, os, random, shutil, subprocess, sys, tempfile
import bmesh   # (after bpy, which brings it)
import numpy as np
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "..", "assets", "space")
SCALE, MIDDLE = 1.6, 6.34            # one Blender metre is this many on the site, and this height up the spin axis goes to the middle of the cross of labs
ROOT, STATION, WHEEL = "00   LAGRANGE   |   Pose controls", "LAGRANGE Mk II", "10   Centrifuge   |   driven Z"
SHOULDER, ELBOW, WING = "05 Arm shoulder", "06 Arm elbow", "Photovoltaic blanket"
# what wraps the labs you can go into (it isn't drawn from inside them), and what hangs under the middle (nor from the cupola's windows)
HULL = ("Forward hub", "Life sciences", "Crew transfer", "Hatch", "Canadarm mount")
NOSE = ("Telescope laboratory", "Ranging array", "Observation cupola")
LEVELS = {"high": [], "medium": ["-si", "0.55", "-se", "0.004", "-slb"], "light": ["-si", "0.28", "-se", "0.006", "-slb"]}   # how far gltfpack may simplify each, and by how much it may move anything (as a share of the whole)
SMALL = {"high": 0, "medium": 0.15, "light": 0.45}   # loose pieces less than this across (Blender metres) are left out, except windows
DRAFT = "--draft" in sys.argv        # a quick look: the light from the windows comes out grainy

blend = next((a for a in sys.argv[1:] if a.endswith(".blend")), None)
if blend and not bpy.data.filepath: bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend), use_scripts=False)
root = bpy.data.objects[ROOT]
for k in list(root.keys()):
    if k[:2].isdigit() and isinstance(root[k], (int, float)): root[k] = 0.0   # every joint to its zero: the site turns them itself
root.update_tag(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
back = root.evaluated_get(dg).matrix_world.inverted()
# the site has the spin axis pointing down at the Earth, the truss along z and the solar wings along x (y is up there; Blender's own axes here, which the glTF exporter turns)
SITE = Matrix(((0, -1, 0, 0), (-1, 0, 0, 0), (0, 0, -1, MIDDLE), (0, 0, 0, 1)))
SITE = Matrix.Scale(SCALE, 4) @ SITE
web = lambda v: [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]   # Blender's axes to the site's
at = lambda o: SITE @ back @ o.evaluated_get(dg).matrix_world

def inside(o, name):
    while o:
        if o.name == name: return True
        o = o.parent
    return False
def part(o):
    n = o.name.strip()
    if inside(o, WHEEL): return "wheel"
    if inside(o, ELBOW): return "forearm"
    if inside(o, SHOULDER): return "arm"
    if n.startswith(WING): return "wing"
    return "hull" if n.startswith(HULL) else "nose" if n.startswith(NOSE) else "frame"

# ---- the palette: what each material looks like, read from its nodes
def looks(m):
    f = lambda v: [round(float(x), 4) for x in list(v)[:3]]
    for n in m.node_tree.nodes:
        if n.bl_idname == "ShaderNodeEmission": return {"name": " ".join(m.name.split()), "glow": f(n.inputs["Color"].default_value), "power": round(n.inputs["Strength"].default_value, 2)}
    b = next(n for n in m.node_tree.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled"); r = b.inputs["Roughness"]; rough = [r.default_value] * 2
    if r.is_linked and r.links[0].from_node.bl_idname == "ShaderNodeValToRGB": rough = [e.color[0] for e in r.links[0].from_node.color_ramp.elements]
    return {"name": " ".join(m.name.split()), "color": f(b.inputs["Base Color"].default_value), "rough": [round(min(rough), 3), round(max(rough), 3)], "metal": round(b.inputs["Metallic"].default_value, 3), "mottled": b.inputs["Base Color"].is_linked}
objects = [o for o in bpy.data.collections[STATION].all_objects if o.type in ("MESH", "FONT")]
names = sorted({s.material.name for o in objects for s in o.material_slots if s.material}); palette = [looks(bpy.data.materials[n]) for n in names]; number = {n: i for i, n in enumerate(names)}

# ---- where things turn, and where its lamps are
joints = {"wheel": web(at(bpy.data.objects[WHEEL]).translation), "arm": web(at(bpy.data.objects[SHOULDER]).translation), "forearm": web(at(bpy.data.objects[ELBOW]).translation)}
wings = sorted({tuple(web(at(o).translation)) for o in objects if o.name.startswith(WING)}); lamps = []   # (the wings turn in pairs, one each side of the truss)

# ---- one mesh for each part, in the site's metres, each corner knowing its material and its piece
scene = bpy.data.scenes.new("web"); bpy.context.window.scene = scene; dice = random.Random(7); parts = collections.defaultdict(list)
def pieces(me):
    up = list(range(len(me.vertices)))
    def top(a):
        while up[a] != a: up[a] = up[up[a]]; a = up[a]
        return a
    for e in me.edges: up[top(e.vertices[0])] = top(e.vertices[1])
    return [top(i) for i in range(len(up))]
first = min(o.name for o in objects if o.name.startswith(WING))
twin = [o for o in objects if o.name.startswith(WING) and tuple(web(at(o).translation)) == tuple(web(at(bpy.data.objects[first]).translation))]   # one pair of wings is enough: the others are the same
for o in objects:
    p = part(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(at(o)); mats = [number[s.material.name] for s in o.material_slots]
    piece = pieces(me); box = {}
    for v, k in zip(me.vertices, piece):
        b = box.setdefault(k, [v.co.copy(), v.co.copy()])
        for a in range(3): b[0][a] = min(b[0][a], v.co[a]); b[1][a] = max(b[1][a], v.co[a])
    seen = {}
    for f in me.polygons: seen.setdefault(piece[f.vertices[0]], mats[f.material_index])
    lit = [k for k, i in seen.items() if palette[i]["name"].startswith(("Floods", "Navigation"))]
    for k in lit: lamps.append({"kind": palette[seen[k]]["name"].split()[0].lower(), "on": wings.index(tuple(web(at(o).translation))) if p == "wing" else p, "at": web((box[k][0] + box[k][1]) / 2)})
    if p == "wing" and o not in twin: bpy.data.meshes.remove(me); continue
    luck = {k: dice.random() for k in box}; size = {k: min((b[1] - b[0]).length, sorted(b[1] - b[0])[1] * 6.5) / SCALE for k, b in box.items()}   # (a wire counts as small, however long)
    col = me.attributes.new("Made", "FLOAT_COLOR", "CORNER"); big = me.attributes.new("Size", "FLOAT", "FACE"); buf = np.empty(len(me.loops) * 4, np.float32); far = np.empty(len(me.polygons), np.float32)
    sides, widest = collections.Counter(), collections.defaultdict(float)
    for f in me.polygons: k = piece[f.vertices[0]]; sides[k] += 1; widest[k] = max(widest[k], f.area)
    for f in me.polygons:
        k = piece[f.vertices[0]]; q = (mats[f.material_index] / 255, 1.0, luck[k], 0.0)
        far[f.index] = -1 if p == "wing" and k in lit else 99 if "glow" in palette[mats[f.material_index]] else size[k]   # (every window stays; the lamps on the ends of the wings differ, so the site adds them)
        if far[f.index] == 99 and sides[k] <= 8 and f.area < widest[k] * 0.5: far[f.index] = -1   # (a window is only the pane, not the edges of the slab it's made from: gltfpack leaves open edges alone, so it can't lose one)
        for l in f.loop_indices: buf[l * 4:l * 4 + 4] = q
    col.data.foreach_set("color", buf); big.data.foreach_set("value", far); me.materials.clear(); parts[p].append(me)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
made = {}
for p, L in parts.items():
    obs = [bpy.data.objects.new(p, me) for me in L]
    for q in obs: scene.collection.objects.link(q); q.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    obs[0].name = p; made[p] = obs[0]; bpy.ops.object.select_all(action="DESELECT"); print(p, len(obs[0].data.polygons), "faces")

# ---- soft shade: how much of the sky each corner can see, up to 4 m off. Each face is shaded a little way in from its corners, so one that only touches something isn't blackened to the far side
scene.render.engine = "CYCLES"; scene.cycles.device = "CPU"; scene.cycles.use_denoising = False
scene.world = bpy.data.worlds.new("sky"); scene.world.light_settings.distance = 4.0; scene.world.color = (0, 0, 0)
for n in scene.world.node_tree.nodes if scene.world.node_tree else ():   # (a new world is a dim grey. This one is black)
    if n.bl_idname == "ShaderNodeBackground": n.inputs["Color"].default_value = (0, 0, 0, 1); n.inputs["Strength"].default_value = 0
scene.cycles.max_bounces = scene.cycles.diffuse_bounces = 1
# for the light: windows and lamps that glow, on white, and work lights on the wheel that wash over its modules at night
def paint(name, glow):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); e = N.new("ShaderNodeEmission" if glow else "ShaderNodeBsdfDiffuse"); e.inputs["Color"].default_value = (*(glow["glow"] if glow else (0.5,) * 3), 1)
    if glow: e.inputs["Strength"].default_value = glow["power"]
    m.node_tree.links.new(e.outputs[0], N.new("ShaderNodeOutputMaterial").inputs["Surface"]); return m
white, paints = paint("white", None), {i: paint("lit%d" % i, q) for i, q in enumerate(palette) if "glow" in q}; slots = [white, *paints.values()]; slot = {i: k + 1 for k, i in enumerate(paints)}
for o in made.values():
    me = o.data; buf = np.empty(len(me.loops) * 4, np.float32); me.attributes["Made"].data.foreach_get("color", buf); start = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get("loop_start", start); ids = np.round(buf.reshape(-1, 4)[start, 0] * 255).astype(int)
    for m in slots: me.materials.append(m)
    me.polygons.foreach_set("material_index", np.array([slot.get(i, 0) for i in ids], np.int32))
for i in range(16):
    a = (i + 0.5) * math.pi / 8; l = bpy.data.lights.new("work", "POINT"); l.energy = 150; l.shadow_soft_size = 0.3; q = bpy.data.objects.new("work", l); x, y, z = joints["wheel"]; q.location = (x + math.cos(a) * 17, -z + math.sin(a) * 17, y + (4.6 if i % 2 else -4.6)); scene.collection.objects.link(q)
for p, o in made.items():
    if p == "wing": continue
    me = o.data; n, m = len(me.loops), len(me.polygons); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); vi = np.empty(n, np.int32); me.loops.foreach_get("vertex_index", vi)
    start = np.empty(m, np.int32); me.polygons.foreach_get("loop_start", start); total = np.empty(m, np.int32); me.polygons.foreach_get("loop_total", total); fn = np.empty(m * 3, np.float32); me.polygons.foreach_get("normal", fn); fn = fn.reshape(-1, 3); face = np.repeat(np.arange(m), total)
    c = co[vi]; mid = np.add.reduceat(c, start) / total[:, None]; d = mid[face] - c; L = np.linalg.norm(d, axis=1, keepdims=True); c = c + d * np.minimum(0.3, 0.35 / np.maximum(L, 1e-6)) + fn[face] * 0.004
    t = bpy.data.meshes.new("shade"); t.vertices.add(n); t.vertices.foreach_set("co", c.astype(np.float32).ravel()); t.loops.add(n); t.loops.foreach_set("vertex_index", np.arange(n, dtype=np.int32)); t.polygons.add(m); t.polygons.foreach_set("loop_start", start); t.update(calc_edges=True); t.validate()
    a = t.attributes.new("AO", "FLOAT_COLOR", "CORNER"); t.attributes.active_color = a; q = bpy.data.objects.new("shade", t); scene.collection.objects.link(q)
    made["wing"].hide_render = True; q.select_set(True); bpy.context.view_layer.objects.active = q
    for mt in slots: t.materials.append(mt)
    index = np.empty(m, np.int32); me.polygons.foreach_get("material_index", index); t.polygons.foreach_set("material_index", index)
    def bake(kind, samples, **how):
        scene.cycles.samples = samples; bpy.ops.object.bake(type=kind, target="VERTEX_COLORS", **how); got = np.empty(len(t.loops) * 4, np.float32); t.attributes["AO"].data.foreach_get("color", got); return got.reshape(-1, 4)
    ao = bake("AO", 48)[:, 0].copy(); lit = np.clip(bake("DIFFUSE", 2 if DRAFT else 160, pass_filter={"DIRECT", "INDIRECT"})[:, :3].mean(axis=1), 0, 8)
    assert len(ao) == n; bpy.data.objects.remove(q)
    # small faces that nothing outside can see (the undersides of what's bolted on, the ends of pipes inside other things) are left out
    most = np.maximum.reduceat(ao, start); lo = np.minimum.reduceat(co[vi], start); hi = np.maximum.reduceat(co[vi], start); buried = (most < 0.004) & (np.linalg.norm(hi - lo, axis=1) < 1.2)
    if p in ("hull", "nose", "frame", "wheel"): far = np.empty(m, np.float32); me.attributes["Size"].data.foreach_get("value", far); far[buried] = -1; me.attributes["Size"].data.foreach_set("value", far); print(p, "out of sight:", int(buried.sum()), "of", m)
    # corners that share a point and a direction share their shade, or every face would need its own points
    cn = np.empty(n * 3, np.float32); me.corner_normals.foreach_get("vector", cn); key = np.column_stack((vi, np.round(cn.reshape(-1, 3) * 20).astype(np.int32))); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); w = np.bincount(inv, ao) / np.bincount(inv)
    buf = np.empty(n * 4, np.float32); me.attributes["Made"].data.foreach_get("color", buf); buf = buf.reshape(-1, 4); buf[:, 1] = np.round(np.clip(w[inv], 0, 1) * 31) / 31; glow = np.bincount(inv, lit) / np.bincount(inv); buf[:, 3] = np.round(np.sqrt(np.clip(glow[inv] / 4, 0, 1)) * 63) / 63; me.attributes["Made"].data.foreach_set("color", buf.ravel()); print(p, "shade", round(float(ao.mean()), 3), "light", [round(float(x), 3) for x in np.percentile(lit[ao > 0.05], [25, 50, 75, 90, 99])])

for o in made.values(): o.data.materials.clear()

# ---- each part's own middle is where it turns
home = {**joints, "wing": list(wings[0])}
for p, o in made.items():
    if p in home: x, y, z = home[p]; o.data.transform(Matrix.Translation((-x, z, -y)))
for l in lamps:   # (each lamp too)
    if l["on"] in home or isinstance(l["on"], int): l["at"] = [round(a - b, 3) for a, b in zip(l["at"], wings[l["on"]] if isinstance(l["on"], int) else home[l["on"]])]

# ---- out to glTF, then packed at each level of detail
tmp = tempfile.mkdtemp(); npx = shutil.which("npx"); pack = os.environ.get("GLTFPACK", "").split() or [npx, "-y", "gltfpack@1"]; os.makedirs(OUT, exist_ok=True)
for level, how in LEVELS.items():
    bpy.ops.object.select_all(action="DESELECT")
    for p, o in made.items():
        bm = bmesh.new(); bm.from_mesh(o.data); size = bm.faces.layers.float["Size"]; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[size] < SMALL[level]], context="FACES"); bm.to_mesh(o.data); bm.free()   # (the levels go down in detail, so each can start from the one before)
        o.data.attributes.active_color = o.data.attributes["Made"]; o.data.attributes.render_color_index = o.data.attributes.active_color_index; o.select_set(True)
    raw = os.path.join(tmp, level + ".glb"); small = os.path.join(tmp, level + "-packed.glb")
    bpy.ops.export_scene.gltf(filepath=raw, export_format="GLB", use_selection=True, export_texcoords=False, export_materials="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_lights=False, export_cameras=False, export_animations=False, export_yup=True)
    subprocess.run([*pack, "-i", raw, "-o", small, "-cc", "-kn", "-kv", "-vp", "15", *how], check=True)
    data = open(small, "rb").read()
    with open(os.path.join(OUT, f"station-{level}.glb.gz"), "wb") as f: f.write(gzip.compress(data, 9, mtime=0))
    print(level, len(data), "bytes,", os.path.getsize(os.path.join(OUT, f"station-{level}.glb.gz")), "gzipped")
lines = lambda L: "[\n    " + ",\n    ".join(json.dumps(x) for x in L) + "\n  ]"
with open(os.path.join(OUT, "station.json"), "w", newline="\n") as f:
    f.write('{\n  "scale": %s,\n  "joints": %s,\n  "wings": %s,\n  "lamps": %s,\n  "palette": %s\n}\n' % (SCALE, json.dumps(joints), json.dumps(wings), lines(lamps), lines(palette)))
shutil.rmtree(tmp)
