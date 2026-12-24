"""
PROJECTE: comptabilitat (Step Quiz, vanilla JS)
FITXER: tools/foto/escena.py
ROL: La quasi-fotografia, sense la tinta: dos fulls en blanc, plegats en tres com
     surten del sobre, damunt d'una taula. Tot és fet aquí; cap imatge de fora.
     La lletra la hi posa el web al damunt (js/ui/paper.js), i així es pot tocar.

ÚS: python3 escena.py sortida.png amplada_px mostres [buida]
     buida: només la taula, per al fons del full net. Tot plegat ho crida fes.sh.
"""
import bpy, bmesh, sys, math, os
from mathutils import noise, Vector
import geometria as g

out, ample_px, mostres, BUIDA = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), 'buida' in sys.argv
U = 0.01  # mm → unitats de Blender
AQUI = os.getcwd()  # la carpeta de treball, on hi ha les textures
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

def pos(x, y, z=0):  # x cap a la dreta, y cap avall (com a la foto), z cap amunt
    return ((x - g.AMPLE / 2) * U, (g.ALT / 2 - y) * U, z * U)

def material(nom, **p):
    m = bpy.data.materials.new(nom)
    b = m.node_tree.nodes['Principled BSDF']
    for k, v in p.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m, m.node_tree.nodes, m.node_tree.links, b

def objecte(nom, verts, cares, mat, suau=True):
    me = bpy.data.meshes.new(nom); me.from_pydata(verts, [], cares); me.update()
    o = bpy.data.objects.new(nom, me); S.collection.objects.link(o); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = suau
    return o

# ── La taula ────────────────────────────────────────────────────────────────
m, n, l, b = material('fusta', Roughness=0.5)
b.inputs['Specular IOR Level'].default_value = 0.35
col = n.new('ShaderNodeTexImage'); col.image = bpy.data.images.load(AQUI + '/fusta.png')
rel = n.new('ShaderNodeTexImage'); rel.image = bpy.data.images.load(AQUI + '/relleu.png'); rel.image.colorspace_settings.name = 'Non-Color'
hsv = n.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = g.FUSTA_SAT; hsv.inputs['Value'].default_value = g.FUSTA_VAL
bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.5; bump.inputs['Distance'].default_value = 0.35 * U
l.new(col.outputs[0], hsv.inputs['Color']); l.new(hsv.outputs[0], b.inputs['Base Color'])
l.new(rel.outputs[0], bump.inputs['Height']); l.new(bump.outputs[0], b.inputs['Normal'])
W, H = 936, 684  # mm que cobreix la textura (2600 × 1900 px a 0,36 mm)
x0, y0 = (g.AMPLE - W) / 2, (g.ALT - H) / 2
taula = objecte('taula', [pos(x0, y0 + H), pos(x0 + W, y0 + H), pos(x0 + W, y0), pos(x0, y0)], [(0, 1, 2, 3)], m, False)
uv = taula.data.uv_layers.new()
for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c

# ── El paper ────────────────────────────────────────────────────────────────
def paper(nom, gra=0.10, to=(0.885, 0.88, 0.862, 1)):
    m, n, l, b = material(nom, Roughness=0.72, Base_Color=to)
    b.inputs['Specular IOR Level'].default_value = 0.25
    co = n.new('ShaderNodeTexCoord'); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 90; nz.inputs['Detail'].default_value = 6
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = gra; bu.inputs['Distance'].default_value = 0.06 * U
    l.new(co.outputs['Object'], nz.inputs['Vector']); l.new(nz.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
    tr = n.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (0.8, 0.77, 0.7, 1)
    mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.10
    s = n['Material Output']; l.new(b.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], s.inputs[0])
    return m
blanc = paper('paper')

def suau(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def altura(u, v, f):
    """Alçada del full (mm) al punt (u, v) mm. Els plecs són «valls»: els terços de dalt i de baix s'aixequen."""
    z = 0.0
    for plec, sentit, puja, corba in f['plecs']:
        d = (plec - v) * sentit
        r = 0.7  # radi del plec
        d = (d + math.sqrt(d * d + r * r)) / 2
        z += puja * d - corba * d * d
    s = f['llavor']
    q = Vector((u * U * 1.1, v * U * 1.1, s))
    z += f['ones'] * (noise.noise(q) + 0.45 * noise.noise(q * 2.7))
    for cu, cv, r, h in f['cantons']:  # cantonades una mica corbades
        d = math.hypot(u - cu, v - cv)
        if d < r: z += h * (1 - d / r) ** 2
    for plec, *_ in f['plecs']:  # el paper rebregat al llarg del plec
        w = math.exp(-((v - plec) / 2.2) ** 2)
        z += w * (0.22 * noise.noise(Vector((u * 0.16, plec, s))) + 0.13 * noise.noise(Vector((u * 0.5, plec, s + 3))))
        z -= 0.20 * math.exp(-((v - plec) / 0.7) ** 2)  # la marca del plec
    # El full descansa sobre la taula: mai per sota, i sense cap cantonada brusca
    z += 0.9
    return (z + math.sqrt(z * z + 0.25)) / 2 + 0.15

def full(f, w=210, h=297, pas=0.6):
    nu, nv = int(w / pas / 2), int(h / pas)  # al llarg dels plecs cal menys detall
    a = math.radians(f['gir']); ca, sa = math.cos(a), math.sin(a)
    verts, cares = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = w * i / nu, h * j / nv
            x, y = u - w / 2, v - h / 2
            verts.append(pos(f['x'] + x * ca - y * sa, f['y'] + x * sa + y * ca, f.get('z', 0) + altura(u, v, f)))
    for j in range(nv):
        for i in range(nu):
            k = j * (nu + 1) + i
            cares.append((k + nu + 1, k + nu + 2, k + 1, k))
    return objecte('full', verts, cares, blanc)
if not BUIDA:
    for f in g.FULLS: full(f)

# ── El sobre estripat, mig amagat sota el primer full ───────────────────────
sobre = paper('sobre', 0.2, (0.80, 0.785, 0.75, 1))
def sobre_obert(cx, cy, gir):
    a = math.radians(gir); ca, sa = math.cos(a), math.sin(a)
    def p(u, v, z): return pos(cx + u * ca - v * sa, cy + u * sa + v * ca, z)
    w, h = 220, 110; N = 220
    dalt = [(-w / 2 + w * i / N, -h / 2 + 1.6 * noise.noise(Vector((i * 0.21, 1, 5))) + 1.1 * noise.noise(Vector((i * 0.9, 2, 5)))) for i in range(N + 1)]
    verts = [p(u, v, 1.5 + 0.8 * noise.noise(Vector((u * .02, v * .02, 9)))) for u, v in dalt] + [p(u, h / 2, 0.5) for u, _ in dalt]
    cares = [(i + N + 1, i + N + 2, i + 1, i) for i in range(N)]
    objecte('sobre', verts, cares, sobre)
    # la cara de darrere, que sobresurt una mica per l'estrip, amb l'interior gris blavós
    dins, *_ = material('dins', Base_Color=(0.33, 0.40, 0.47, 1), Roughness=0.8)
    vs = [p(u, -h / 2 - 5.5 + 1.8 * noise.noise(Vector((i * 0.17, 7, 5))), 0.35) for i, (u, _) in enumerate(dalt)] + [p(u, h / 2 - 1, 0.3) for u, _ in dalt]
    objecte('dins', vs, cares, dins)
if not BUIDA: sobre_obert(*g.SOBRE)

# ── La tassa de cafè ────────────────────────────────────────────────────────
def revolucio(nom, perfil, cx, cy, mat, N=128):
    verts, cares = [], []
    for k in range(N):
        t = 2 * math.pi * k / N
        verts += [pos(cx + r * math.cos(t), cy + r * math.sin(t), z) for r, z in perfil]
    q = len(perfil)
    for k in range(N):
        for i in range(q - 1):
            a, b_ = k * q + i, ((k + 1) % N) * q + i
            cares.append((a, a + 1, b_ + 1, b_))
    return objecte(nom, verts, cares, mat)
if not BUIDA:
    cx, cy = g.TASSA
    cer, *_ = material('ceramica', Base_Color=(0.82, 0.81, 0.77, 1), Roughness=0.16)
    perfil = [(0, 1), (30, 1), (33, 2), (37, 8), (41, 30), (42.5, 62), (43, 88), (42.8, 91), (41.6, 92.4), (40, 92.2), (39.1, 90.5), (38.8, 80), (38.4, 60), (36, 20), (30, 8), (0, 7)]
    revolucio('tassa', perfil, cx, cy, cer).modifiers.new('s', 'SUBSURF').render_levels = 1
    caf, n, l, b = material('cafe', Base_Color=(0.035, 0.014, 0.006, 1), Roughness=0.07)
    revolucio('cafe', [(0, 71), (36.6, 71), (38.0, 71.6), (38.9, 72.6)], cx, cy, caf)
    # la nansa
    cu = bpy.data.curves.new('nansa', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 5.2 * U; cu.bevel_resolution = 6
    sp = cu.splines.new('NURBS'); pts = [(39, 74), (58, 80), (72, 66), (70, 40), (54, 26), (38, 28)]
    sp.points.add(len(pts) - 1); a = math.radians(g.NANSA)
    for q, (r, z) in zip(sp.points, pts): q.co = (*pos(cx + r * math.cos(a), cy + r * math.sin(a), z), 1)
    sp.use_endpoint_u = True; sp.order_u = 4
    o = bpy.data.objects.new('nansa', cu); S.collection.objects.link(o); cu.materials.append(cer)

# ── El bolígraf ─────────────────────────────────────────────────────────────
def boli(cx, cy, gir):
    a = math.radians(gir); ca, sa = math.cos(a), math.sin(a); R = 4.6
    def tub(nom, perfil, mat, N=48):
        verts, cares = [], []
        for t, r in perfil:
            for k in range(N):
                q = 2 * math.pi * k / N; w = r * math.cos(q); z = R + 0.2 + r * math.sin(q)
                verts.append(pos(cx + t * ca - w * sa, cy + t * sa + w * ca, z))
        for i in range(len(perfil) - 1):
            for k in range(N): cares.append((i * N + k, i * N + (k + 1) % N, (i + 1) * N + (k + 1) % N, (i + 1) * N + k))
        return objecte(nom, verts, cares, mat)
    blau, *_ = material('plastic', Base_Color=(0.02, 0.055, 0.16, 1), Roughness=0.28)
    metall, *_ = material('metall', Base_Color=(0.72, 0.72, 0.72, 1), Metallic=1.0, Roughness=0.22)
    tub('cos', [(-44, 4.1), (-43, 4.5), (0, R), (44, R), (45, 4.3)], blau)
    tub('cos2', [(46.2, 4.3), (47, R), (66, 4.4), (68.5, 4.0), (69.2, 3.2), (69.4, 0)], blau)
    tub('anella', [(44.8, 4.3), (44.9, 4.75), (46.3, 4.75), (46.4, 4.3)], metall)
    tub('punta', [(-69, 0.35), (-68, 0.5), (-65.5, 1.0), (-65, 1.5), (-53, 3.6), (-44.6, 4.35), (-44, 4.1)], metall)
    tub('botó', [(69.2, 2.4), (76, 2.4), (76.8, 1.9), (77, 0)], metall)
    vs, cs = [], []
    for t, z in [(66, 9.4), (60, 11.4), (30, 10.4), (28, 9.8)]:
        for w in (-1.7, 1.7): vs.append(pos(cx + t * ca - w * sa, cy + t * sa + w * ca, z + 0.4))
    cs = [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)]
    c = objecte('clip', vs, cs, metall, False); sm = c.modifiers.new('s', 'SOLIDIFY'); sm.thickness = 0.8 * U
if not BUIDA: boli(*g.BOLI)

# ── La llum: una finestra gran a dalt a l'esquerra i una mica de claror general ─
def area(x, y, z, cap_a, w, h, watts, color):
    d = bpy.data.lights.new('llum', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = w * U, h * U; d.energy = watts; d.color = color
    o = bpy.data.objects.new('llum', d); S.collection.objects.link(o); o.location = pos(x, y, z)
    o.rotation_euler = (Vector(pos(*cap_a)) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()
for a in g.LLUMS: area(*a)
S.world = bpy.data.worlds.new('mon')
S.world.node_tree.nodes['Background'].inputs[0].default_value = (*g.CEL, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = g.CEL_FORCA

# ── La càmera, ben a dalt i mirant avall ────────────────────────────────────
cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); S.collection.objects.link(co); S.camera = co
D = 2200; co.location = pos(g.AMPLE / 2, g.ALT / 2, D); cam.sensor_width = 36; cam.lens = 36 * D / g.AMPLE; cam.clip_end = 100

S.render.engine = 'CYCLES'; c = S.cycles; c.samples = mostres; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02; c.max_bounces = 6; c.caustics_reflective = False; c.caustics_refractive = False
S.render.resolution_x, S.render.resolution_y = ample_px, round(ample_px * g.ALT / g.AMPLE); S.render.resolution_percentage = 100
S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = g.EXPOSICIO
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_depth = '16'; S.render.filepath = os.path.abspath(out)
bpy.ops.render.render(write_still=True)
