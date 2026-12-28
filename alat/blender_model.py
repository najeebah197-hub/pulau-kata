"""Blender 5: tekstur PBR prosedur (bersambung), pokok fraktal, kelapa, batu dan rumput untuk Pulau Kata.
Guna:  python alat/blender_model.py model      (modul bpy), atau  blender -b -P alat/blender_model.py -- model"""
import bpy, sys, os, math, random, numpy as np
from mathutils import Vector, Matrix
from PIL import Image
OUT = os.path.abspath(sys.argv[-1]); PX = 512
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 1
S.world = bpy.data.worlds.new('dunia'); S.view_settings.view_transform = 'Raw'

# ---------- 1. Tekstur PBR ----------
class X:  # ungkapan nod yang boleh dikira seperti nombor
    def __init__(s, nt, k): s.nt, s.k = nt, k
    def m(s, op, *b):
        n = s.nt.nodes.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((s, *b)):
            if isinstance(v, X): s.nt.links.new(v.k, n.inputs[i])
            else: n.inputs[i].default_value = v
        return X(s.nt, n.outputs[0])
    def __add__(s, b): return s.m('ADD', b)
    def __sub__(s, b): return s.m('SUBTRACT', b)
    def __mul__(s, b): return s.m('MULTIPLY', b)
    __radd__, __rmul__ = __add__, __mul__
    def __rsub__(s, b): return (s * -1) + b
    def pow(s, b): return s.m('POWER', b)
    def sin(s): return s.m('SINE')
    def cos(s): return s.m('COSINE')
    def abs(s): return s.m('ABSOLUTE')
    def langkah(s, a, b):
        n = s.nt.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.nt.links.new(s.k, n.inputs['Value'])
        n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = a, b; return X(s.nt, n.outputs[0])
class Bahan:
    def __init__(s, nama):
        s.mat = bpy.data.materials.new(nama); s.mat.use_nodes = True; s.nt = s.mat.node_tree; s.nt.nodes.clear()
        uv = s.nt.nodes.new('ShaderNodeTexCoord'); p = s.nt.nodes.new('ShaderNodeSeparateXYZ'); s.nt.links.new(uv.outputs['UV'], p.inputs[0])
        s.u, s.v = X(s.nt, p.outputs[0]) * math.tau, X(s.nt, p.outputs[1]) * math.tau
    def _torus(s, n, ru, rv, geser=0, anjak=None):  # koordinat 4D pada torus supaya tekstur bersambung tanpa garis
        u, v = (s.u, s.v) if anjak is None else (s.u + anjak, s.v + anjak)
        c = s.nt.nodes.new('ShaderNodeCombineXYZ')
        for i, e in enumerate((u.cos() * ru + geser, u.sin() * ru, v.cos() * rv)): s.nt.links.new(e.k, c.inputs[i])
        s.nt.links.new(c.outputs[0], n.inputs['Vector']); s.nt.links.new((v.sin() * rv).k, n.inputs['W'])
    def noise(s, ru, rv=None, detail=6, geser=0, anjak=None):
        n = s.nt.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = detail; s._torus(n, ru, rv or ru, geser, anjak); return X(s.nt, n.outputs[0])
    def voro(s, r, ciri='F1', geser=0, anjak=None):
        n = s.nt.nodes.new('ShaderNodeTexVoronoi'); n.voronoi_dimensions = '4D'; n.feature = ciri; n.inputs['Scale'].default_value = 1; s._torus(n, r, r, geser, anjak); return X(s.nt, n.outputs['Distance'])
def resipi(b, k):  # tinggi, rona, kekasaran
    n = b.noise
    if k == 'plaster': h = n(3, detail=8) * .7 + n(12, detail=3, geser=9) * .3; return h, h.langkah(.3, .7) * .16 + .84, h * .3 + .62, 1
    if k == 'batu':
        r = b.voro(1.5, 'DISTANCE_TO_EDGE', anjak=n(2) * .5).langkah(0, .07); q = n(5, detail=9); h = r * .6 + q * .5; return h, r * .28 + q * .5 + .45, q * .35 + .55, 1.6
    if k == 'kayu':
        g = n(9, .5, detail=8); f = (g * 34).sin() * .5 + .5; h = f * .35 + g * .6; return h, f * .22 + g * .35 + .62, f * .25 + .45, 1
    if k == 'kain': w = (b.u * 48).sin().abs() * (b.v * 48).sin().abs(); q = n(4); return w * .5 + q * .3, w * .1 + q * .16 + .82, q * .2 + .62, .5
    if k == 'daun': c = b.voro(7, anjak=n(5) * .12); h = 1 - c * 1.3; return h, h.langkah(.1, .9) * .6 + .5, n(6) * .3 + .5, 2
    if k == 'rumput': a = n(26, 7, detail=5); d = n(7, 26, detail=5, geser=20); h = a * .5 + d * .5; return h, h.langkah(.32, .68) * .5 + .68, h * .2 + .75, 1.6
    if k == 'pasir': q = n(2.2, detail=3); r = ((b.v * 9) + q * 9).sin() * .5 + .5; g = n(40, detail=2); h = r * .5 + g * .25; return h, r * .1 + g * .3 + .76, g * .2 + .75, .9
    if k == 'jubin': q = n(2, detail=9, anjak=n(1.5) * 1.6); u = (q - .5).abs().langkah(0, .05); h = n(6) * .06 + u * .04; return h, u * .1 + n(3) * .08 + .86, (1 - u) * .15 + n(5) * .16 + .08, .25
LAPIS = ['plaster', 'batu', 'kayu', 'kain', 'daun', 'rumput', 'pasir', 'jubin']
def tekstur():
    bpy.ops.mesh.primitive_plane_add(size=2); o = bpy.context.object; A = np.zeros((PX * 8, PX, 3), np.uint8); B = A.copy(); S.render.bake.margin = 0
    for i, k in enumerate(LAPIS):
        b = Bahan(k); h, rona, kasar, kuat = resipi(b, k); nt = b.nt; o.data.materials.clear(); o.data.materials.append(b.mat)
        img = bpy.data.images.new(k, PX, PX, float_buffer=True, is_data=True); t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t
        keluar = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0], keluar.inputs[0])
        def bakar(e):
            nt.links.new(e.k, em.inputs[0]); bpy.ops.object.bake(type='EMIT'); a = np.empty(PX * PX * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(PX, PX, 4)[..., 0]
        H, C, K = bakar(h), bakar(rona), bakar(kasar)
        p, bp = nt.nodes.new('ShaderNodeBsdfPrincipled'), nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .03 * kuat; nt.links.new(h.k, bp.inputs['Height']); nt.links.new(bp.outputs[0], p.inputs['Normal']); nt.links.new(p.outputs[0], keluar.inputs[0])
        bpy.ops.object.bake(type='NORMAL'); N = np.empty(PX * PX * 4, np.float32); img.pixels.foreach_get(N); N = N.reshape(PX, PX, 4)
        kabur = sum(np.roll(H, (dy, dx), (0, 1)) for dy in range(-6, 7, 3) for dx in range(-6, 7, 3)) / 25; ao = np.clip(1 - (kabur - H) * 2.2, .35, 1)  # lekuk lebih gelap
        q = lambda a: (np.clip(a, 0, 1) * 255).astype(np.uint8); s = slice(i * PX, (i + 1) * PX)
        A[s] = np.dstack([q(N[..., 0]), q(N[..., 1]), q(K)]); B[s] = np.dstack([q(C), q(ao), q(H)]); print(k, 'normal', N[..., :2].std().round(3), 'rona', C.min().round(2), C.max().round(2))
    Image.fromarray(A).save(OUT + '/pbr-normal.webp', quality=88); Image.fromarray(B).save(OUT + '/pbr-warna.webp', quality=82); bpy.data.objects.remove(o)

# ---------- 2. Topeng alfa: daun, pelepah, rumput ----------
def jaring(nama, v, f, uv=None, nor=None, warna=None, licin=True):
    m = bpy.data.meshes.new(nama); m.from_pydata(v, [], f); m.update()
    if licin: m.shade_smooth()
    if uv:
        l = m.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', uv[x.vertex_index]) for i, x in enumerate(m.loops)]
    if warna:
        c = m.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); [setattr(c.data[i], 'color', (*w, 1)) for i, w in enumerate(warna)]; m.color_attributes.active_color = c
    if nor: m.normals_split_custom_set_from_vertices([Vector(n).normalized() for n in nor])
    o = bpy.data.objects.new(nama, m); S.collection.objects.link(o); return o
def bilah(p, a, pj, lb, z=0, lengkung=0, n=7):  # satu helai daun rata dengan urat tengah
    v, f = [], []
    for i in range(n + 1):
        t = i / n; w = lb * math.sin(math.pi * min(1, t * .92 + .08)) ** .8 * (1 - t * .3); b = a + lengkung * t; c = Vector((p[0] + math.cos(b) * pj * t, p[1] + math.sin(b) * pj * t, z)); s = Vector((-math.sin(b), math.cos(b), 0)) * w
        v += [c + s, c + Vector((0, 0, w * .5)), c - s]
        if i: k = i * 3; f += [(k - 3, k - 2, k + 1, k), (k - 2, k - 1, k + 2, k + 1)]
    return v, f
def topeng(nama, lebar, tinggi, helai, px):
    bahan = []
    for x in range(5):
        m = bpy.data.materials.new('d'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; g = .75 + x * .12; p.inputs['Base Color'].default_value = (.62 * g, .78 * g, .42 * g, 1); p.inputs['Roughness'].default_value = .8; bahan.append(m)
    ob = [];
    for i, h in enumerate(helai): v, f = bilah(*h); o = jaring('h', v, f); o.data.materials.append(bahan[i * 7 % 5]); ob.append(o)
    cd = bpy.data.cameras.new('k'); cd.type = 'ORTHO'; cd.ortho_scale = max(lebar, tinggi); c = bpy.data.objects.new('k', cd); c.location = (0, tinggi / 2, 9); S.collection.objects.link(c); S.camera = c
    ld = bpy.data.lights.new('l', 'SUN'); ld.energy = 2.6; l = bpy.data.objects.new('l', ld); l.rotation_euler = (.7, .5, 0); S.collection.objects.link(l)
    S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .5, 1) if 'Background' in S.world.node_tree.nodes else None
    S.render.film_transparent = True; S.cycles.samples = 32; S.render.resolution_x, S.render.resolution_y = px; S.render.filepath = '/tmp/_t.png'; S.view_settings.view_transform = 'Standard'; bpy.ops.render.render(write_still=True); S.view_settings.view_transform = 'Raw'
    a = np.array(Image.open('/tmp/_t.png').convert('RGBA')).astype(float); al = a[..., 3:] / 255; rata = (a[..., :3] * al).sum((0, 1)) / al.sum(); a[..., :3] = np.where(al > .5, a[..., :3], rata)  # warna di luar topeng, supaya tepi tidak gelap
    Image.fromarray(a.astype(np.uint8), 'RGBA').save(f'{OUT}/{nama}.webp', quality=84, exact=True); print(nama, 'liputan', al.mean().round(2))
    for o in (*ob, c, l): bpy.data.objects.remove(o)
def topeng_semua():
    R = random.Random(4)
    topeng('daun', 2, 2, [((R.uniform(-.62, .62), 1 + R.uniform(-.62, .62)), R.uniform(0, 6.28), R.uniform(.3, .46), .1, i * .012) for i in range(58)], (512, 512))
    topeng('pelepah', 1, 2, [((0, .02), math.pi / 2, 1.94, .022, .5)] + [((0, .12 + i * .05), math.pi / 2 - s * (1.12 - i * .021), .47 * math.sin(math.pi * min(1, .16 + i / 44)) + .06, .021, i * .01, s * .25) for i in range(36) for s in (-1, 1)], (256, 512))
    topeng('rumput', 1, 1, [((R.uniform(-.3, .3), .0), math.pi / 2 + R.uniform(-.5, .5), R.uniform(.5, .97), .028, i * .01, R.uniform(-.5, .5)) for i in range(26)], (256, 256))

# ---------- 3. Pokok fraktal, kelapa, batu ----------
def tiub(V, F, U, titik, jj, n):
    a = len(V); jar = 0
    for i, (p, r) in enumerate(zip(titik, jj)):
        d = (titik[min(i + 1, len(titik) - 1)] - titik[max(i - 1, 0)]).normalized(); s = d.cross(Vector((.31, .95, .1))).normalized(); t = d.cross(s); jar += (p - titik[i - 1]).length if i else 0
        for k in range(n + 1): q = k / n * math.tau; V.append(p + (s * math.cos(q) + t * math.sin(q)) * r); U.append((k / n, jar * .5))
        if i: F += [(a + (i - 1) * (n + 1) + k, a + (i - 1) * (n + 1) + k + 1, a + i * (n + 1) + k + 1, a + i * (n + 1) + k) for k in range(n)]
def eksport_pokok(nama, benih, aras=5):
    R = random.Random(benih); V, F, U, D = [], [], [], []
    def dahan(p, d, pj, r, t):  # rekursi: setiap dahan bercabang kepada salinan dirinya yang lebih kecil
        titik, jj = [p], [r]
        for i in range(3): d = (d + Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.2, .7))) * .16).normalized(); p = p + d * pj / 3; titik.append(p); jj.append(r * (1 - (i + 1) / 3 * .34))
        tiub(V, F, U, titik, jj, 8 if t == aras else 5 if t > 2 else 3)
        if t <= 2: D.extend([p, titik[2], p + Vector([R.uniform(-.4, .4) for _ in 'xyz'])])
        if t == 1: return
        s = d.cross(Vector((R.random(), R.random(), .1))).normalized(); m = 3 if t >= aras - 1 else 2; a0 = R.uniform(0, 6)
        for k in range(m): ar = Matrix.Rotation(a0 + k * math.tau / m + R.uniform(-.3, .3), 3, d) @ (Matrix.Rotation(R.uniform(.5, .82), 3, s) @ d); ar.z += .12; dahan(p, ar.normalized(), pj * R.uniform(.68, .8), jj[-1] * .74, t - 1)
    dahan(Vector((0, 0, 0)), Vector((0, 0, 1)), 1.55, .27, aras); batang = jaring(nama + '_batang', V, F, U)
    pusat = sum(D, Vector()) / len(D); jauh = max((x - pusat).length for x in D); v, f, u, n, w = [], [], [], [], []
    for x in D:  # kad daun bertopeng alfa; normal dibengkokkan keluar supaya cahaya jatuh lembut pada silara
        b = Matrix.Rotation(R.uniform(0, 6.28), 3, 'Z') @ Matrix.Rotation(R.uniform(-.9, .9), 3, 'X'); s = R.uniform(.62, .92); k = len(v); g = .5 + .5 * min(1, (x - pusat).length / jauh)
        for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = x + b @ Vector((a * s, 0, c * s)); v.append(q); u.append((a * .5 + .5, c * .5 + .5)); n.append((q - pusat) + Vector((0, 0, .5))); w.append((g, g, g))
        f.append((k, k + 1, k + 2, k + 3))
    return [batang, jaring(nama + '_daun', v, f, u, n, w)]
def eksport_kelapa():
    V, F, U = [], [], []; titik = [Vector((.05 * i ** 1.45, 0, i * .52)) for i in range(13)]; tiub(V, F, U, titik, [.36 - i * .013 + (.035 if i % 2 else 0) + (.12 if i == 0 else 0) for i in range(13)], 9); o = [jaring('kelapa_batang', V, F, U)]
    p = titik[-1]; v, f, u, n, w = [], [], [], [], []; R = random.Random(2)
    for i in range(15):
        a = i / 15 * math.tau * 2.62; naik = .85 - i * .085; pj = R.uniform(3.1, 3.7); c = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-math.sin(a), math.cos(a), 0)); k0 = len(v)
        for j in range(8):
            t = j / 7; q = p + c * pj * t * (1 - .16 * t) + Vector((0, 0, naik * pj * t * .8 - pj * .62 * t * t)); lb = .82
            for e in (-1, 0, 1): v.append(q + s * e * lb + Vector((0, 0, -.3 * abs(e) * (1 - t * .3)))); u.append((.5 + e * .5, t)); n.append(c * .5 + s * e * .55 + Vector((0, 0, 1))); g = .55 + .45 * t; w.append((g, g, g))
            if j: k = k0 + j * 3; f += [(k - 3, k - 2, k + 1, k), (k - 2, k - 1, k + 2, k + 1)]
    o.append(jaring('kelapa_daun', v, f, u, n, w)); return o
def eksport_batu(i):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); o = bpy.context.object; o.name = f'batu{i}'; o.location = (0, 0, 0)
    for j, (sz, st, jenis) in enumerate(((.95, .75, 'VORONOI'), (.4, .2, 'CLOUDS'))):  # pemetaan anjakan (displacement)
        t = bpy.data.textures.new(f'a{i}{j}', jenis); t.noise_scale = sz; m = o.modifiers.new('a', 'DISPLACE'); m.texture = t; m.strength = st; m.mid_level = .5; e = bpy.data.objects.new('e', None); e.location = (i * 3.7, j * 2, 1); S.collection.objects.link(e); m.texture_coords = 'OBJECT'; m.texture_coords_object = e
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .34; bpy.context.view_layer.update(); d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); r = max(v.co.length for v in d.vertices)
    for v in d.vertices: v.co *= 1.12 / r
    o.modifiers.clear(); o.data = d; d.shade_smooth(); return [o]
def model():
    ob = sum([eksport_pokok(f'pokok{i}', b) for i, b in enumerate((3, 8, 21))], []) + eksport_kelapa() + sum([eksport_batu(i) for i in range(3)], [])
    for o in list(bpy.data.objects): o.select_set(o in ob) if o.name in S.collection.all_objects else None
    bpy.ops.export_scene.gltf(filepath=OUT + '/alam.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_yup=True)
    for o in ob: print(o.name, len(o.data.polygons))
if __name__ == '__main__': tekstur(); topeng_semua(); model(); print('SIAP')
