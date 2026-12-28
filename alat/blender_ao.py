"""Langkah 2: bakar Ambient Occlusion seluruh pulau dalam Blender Cycles.
Guna:  python alat/blender_ao.py keluar.json model"""
import bpy, sys, os, json, numpy as np
from PIL import Image
G, OUT = sys.argv[-2], os.path.abspath(sys.argv[-1]); d = json.load(open(G)); bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.world = bpy.data.worlds.new('d'); S.world.light_settings.distance = 3.2; S.render.bake.margin = 0
p = np.array(d['p'], np.float32).reshape(-1, 3); v = np.column_stack([p[:, 0], -p[:, 2], p[:, 1]])  # Y ke atas menjadi Z ke atas
def jaring(n, v, f):
    m = bpy.data.meshes.new(n); m.from_pydata(v.tolist(), [], f); m.update(); o = bpy.data.objects.new(n, m); S.collection.objects.link(o); return o
pulau = jaring('pulau', v, [(i, i + 1, i + 2) for i in range(0, len(v), 3)])
bpy.ops.import_scene.gltf(filepath=OUT + '/alam.glb'); asal = {o.name: o for o in bpy.data.objects if o.type == 'MESH' and o != pulau}
for l in d['letak']:
    for n in {'pokok': [f"pokok{l.get('v')}_batang"], 'kelapa': ['kelapa_batang'], 'batu': [f"batu{l.get('v')}"]}[l['j']]:
        o = bpy.data.objects.new('i', asal[n].data); s = l['s']; o.scale = (s, s, s * l.get('sy', 1)); o.location = (l['x'], -l['z'], l.get('y', 0)); o.rotation_euler = (0, 0, l['r']); S.collection.objects.link(o)
for o in asal.values(): bpy.data.objects.remove(o)
n = 480; g = np.linspace(-80, 80, n + 1); xx, yy = np.meshgrid(g, g); m = bpy.data.meshes.new('tanah'); m.from_pydata([(-80, -80, 0), (80, -80, 0), (80, 80, 0), (-80, 80, 0)], [], [(0, 1, 2, 3)]); u = m.uv_layers.new(); [setattr(u.data[i], 'uv', c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
tanah = bpy.data.objects.new('tanah', m); S.collection.objects.link(tanah)
def pilih(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
a = pulau.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); pulau.data.color_attributes.active_color = a; pilih(pulau); S.cycles.samples = 64; S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
c = np.empty(len(v) * 4, np.float32); a.data.foreach_get('color', c); c = np.clip(c.reshape(-1, 4)[:, 0], 0, 1) ** .8 * .85 + .15; (c * 255).astype(np.uint8).tofile(OUT + '/ao.bin')
bh = bpy.data.materials.new('t'); bh.use_nodes = True; t = bh.node_tree.nodes.new('ShaderNodeTexImage'); img = bpy.data.images.new('ao', 1024, 1024, is_data=True); t.image = img; bh.node_tree.nodes.active = t; tanah.data.materials.append(bh)
pilih(tanah); S.cycles.samples = 48; S.render.bake.target = 'IMAGE_TEXTURES'; bpy.ops.object.bake(type='AO'); q = np.empty(1024 * 1024 * 4, np.float32); img.pixels.foreach_get(q); q = (np.clip(q.reshape(1024, 1024, 4)[::-1, :, 0], 0, 1) * 255).astype(np.uint8)
Image.fromarray(q).convert('RGB').save(OUT + '/ao-tanah.webp', quality=80); print('SIAP bucu', len(v), 'purata', c.mean(), 'tanah', q.mean())
