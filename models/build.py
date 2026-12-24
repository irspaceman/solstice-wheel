"""Models for the Solstice Wheel, built in Blender and packed for the page.

All of them:   blender -b --factory-startup -P models/build.py
Just one:      blender -b --factory-startup -P models/build.py -- ring
Coordinates are the page's own: x right, y up, z toward the viewer.
"""
import base64, json, math, random, sys
from array import array
from pathlib import Path
import bmesh, bpy
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).parent
PARTS = HERE / "parts"
tau = math.tau

def fbm(x, y, z, octaves=4):
    return noise.fractal(Vector((x, y, z)), 1.0, 2.0, octaves)
def ridge(x, y, z):
    return 1 - min(1, abs(noise.noise(Vector((x, y, z)))) * 2.6)
def step(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def grid(cols, rows, fn, wrap_v=False):
    """A tube of quads: u runs round, v runs along. fn(u, v) gives position and colour."""
    pts, cols_out, faces = [], [], []
    for j in range(rows):
        for i in range(cols):
            p, c = fn(i / cols, j / (rows if wrap_v else rows - 1))
            pts.append(Vector(p)); cols_out.append(c)
    for j in range(rows if wrap_v else rows - 1):
        k = (j + 1) % rows
        for i in range(cols):
            n = (i + 1) % cols
            faces.append((j * cols + i, j * cols + n, k * cols + n, k * cols + i))
    return pts, cols_out, faces

# ---------------------------------------------------------------- stone

def ring():
    R0, R1, Z = 7.45, 10.05, 1.15
    w, d = R1 - R0, 2 * Z
    per = 2 * (w + d)
    def fn(u, v):
        a, s = u * tau, v * per
        if s < w: r, z, side = R0 + s, Z, "front"
        elif s < w + d: r, z, side = R1, Z - (s - w), "rim"
        elif s < 2 * w + d: r, z, side = R1 - (s - w - d), -Z, "back"
        else: r, z, side = R0, -Z + (s - 2 * w - d), "bore"
        X, Y = math.cos(a), math.sin(a)
        n = fbm(X * r * .55, Y * r * .55, z * .55)
        tone = .82 + .3 * n
        # edges are worn, and bitten where the noise runs high
        edge = min(abs(r - R0), abs(R1 - r)) + (0 if side in ("front", "back") else abs(Z - abs(z)))
        if side in ("rim", "bore"): edge = Z - abs(z)
        bite = max(0, fbm(X * r * .42 + 9, Y * r * .42, z * .3, 3) - .12) * 2.1 * (1 - step(0, .75, edge))
        round_ = .16 * (1 - step(0, .22, edge))
        cut = 0
        if side == "front":
            deg = math.degrees(a) % 30
            across = min(deg, 30 - deg) * math.pi / 180 * r
            cell = step(.10, .24, across) * step(8.12, 8.26, r) * (1 - step(9.68, 9.82, r))
            cut = .34 * cell
            seam = 1 - step(.0, .09, across)
            cut += .3 * seam
            tone *= 1 - .3 * seam
            n *= 1 - .85 * cell
        elif side == "rim":
            deg = math.degrees(a) % 30
            cut = .28 * (1 - step(0, .12, min(deg, 30 - deg) * math.pi / 180 * r)) + .2 * (1 - step(.12, .2, abs(z)))
        crack = max(0, ridge(X * r * .3 + 4, Y * r * .3, z * .3) - .955) * 5 * (cut < .2)
        depth = cut + bite + round_ + crack * .8 - n * .07
        if side == "front": z -= depth; r += (bite + round_) * (.5 if r < 8.7 else -.5)
        elif side == "back": z += depth
        elif side == "rim": r -= depth; z -= round_ * (1 if z > 0 else -1)
        else: r += depth; z -= round_ * (1 if z > 0 else -1)
        tone *= 1 - .5 * min(1, crack * 4)
        return (X * r, Y * r, z), (tone, tone * .985, tone * .96)
    return grid(480, 84, fn, True)

def rock(seed, R, H, waist, lean):
    def fn(u, v):
        a, X, Y = u * tau, math.cos(u * tau), math.sin(u * tau)
        top = H * (.86 + .15 * fbm(X * 1.1 + seed, Y * 1.1, 3))
        t = min(1, v / .93); y = t * top
        prof = 1.5 * math.exp(-t * 5) + waist + (1 - waist) * step(.45, .8, t) * .75 - .35 * step(.86, 1, t)
        r = R * prof
        r *= 1 + .36 * fbm(X * 1.1 + seed, Y * 1.1, y / H * 1.3, 2)
        r -= R * .1 * ridge(X * 1.6 + seed, Y * 1.6, y / H * .5) ** 3
        bed = y / H * 17 + .7 * fbm(X * .8, Y * .8, seed)     # beds of harder and softer rock
        k = math.floor(bed); f = bed - k
        hard = noise.cell(Vector((k + .5, seed, 0)))
        r += R * .085 * hard * step(0, .16, f) * (1 - step(.84, 1, f))
        r += R * .014 * fbm(X * 5 + seed, Y * 5, y / H * 12, 3)
        if v > .93:                                       # every side closes over at one shared peak
            e = (v - .93) / .07; r *= math.sqrt(max(0, 1 - e * e)); y += (H * .9 - y) * step(0, 1, e)
        tone = .72 + .34 * hard + .25 * fbm(X * 3, Y * 3, y * .2 + seed)
        return (X * max(r, 0) + lean * y, y, Y * max(r, 0)), (tone, tone * .96, tone * .93)
    return grid(110, 130, fn)

def relic():
    """A buried sphere with a dark round mouth, scored with lines nobody can explain."""
    mouth = Vector((.42, .38, .82)).normalized()
    def fn(u, v):
        a, b = u * tau, (v - .5) * math.pi
        p = Vector((math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b)))
        ang = math.degrees(p.angle(mouth))
        r = 13 + .35 * fbm(*(p * 3)) - 1.2 * max(0, fbm(*(p * 1.7 + Vector((5, 1, 2)))) - .3)
        tone = .8 + .3 * fbm(*(p * 4))
        r += .55 * step(23, 25, ang) * (1 - step(30, 32, ang))
        hole = 1 - step(18, 21, ang)
        r -= 8 * hole; tone *= 1 - .8 * hole
        for line in (42, 46, 71, 74, 77, 112):
            g = 1 - step(.25, .75, abs(ang - line)); r -= .5 * g; tone *= 1 - .35 * g
        return tuple(p * r), (tone, tone * .98, tone * .95)
    return grid(200, 120, fn)

def mono(seed=2):
    """A standing slab, worn at the head."""
    def fn(u, v):
        s = u * 4; k = int(s); f = (s - k) * 2 - 1
        x, z = [(f, 1), (1, -f), (-f, -1), (-1, f)][k]
        t = min(1, v / .95); y = t * 10
        cap = 1 if v <= .95 else 1 - (v - .95) / .05
        taper = 1 - .16 * t
        n = fbm(x * 1.5 + seed, y * .35, z * 1.5)
        chip = max(0, n - .25) * .55 * (abs(x * z) > .72 or t > .9)
        groove = .09 * (1 - step(.03, .07, abs(abs(x) - .45))) * (z == 1) * (.1 < t < .86)
        q = (1 - chip) * taper * cap * (1 + .03 * n)
        y -= .9 * max(0, fbm(x + seed, z, 1)) * step(.9, 1, t)
        tone = (.8 + .3 * n) * (1 - 3 * groove)
        return (x * 1.5 * q, y, z * (.62 - groove) * q), (tone, tone * .98, tone * .96)
    return grid(96, 90, fn)

# ---------------------------------------------------------------- vessels

HULL, DARK, FADED = (.78, .76, .7), (.2, .2, .22), (.55, .33, .25)

class Kit:
    def __init__(self): self.v, self.c, self.f = [], [], []
    def add(self, bm, colour, bevel=.05):
        if bevel:
            sharp = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > .5]
            bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
        for _ in range(5):                       # enough vertices to hold soft shading
            long = [e for e in bm.edges if e.calc_length() > 1.1]
            if not long: break
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.verts.index_update(); o = len(self.v)
        for v in bm.verts:
            self.v.append(v.co.copy()); self.c.append(colour(v.co) if callable(colour) else colour)
        self.f += [tuple(o + v.index for v in f.verts) for f in bm.faces]; bm.free()
    def box(self, at, size, colour, bevel=.05, turn=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        m = Matrix.Translation(at) @ (turn or Matrix()) @ Matrix.Diagonal((*size, 1))
        bm.transform(m); self.add(bm, colour, bevel)
    def loft(self, stations, outline, colour, bevel=.05):
        """stations are (x, half height, half width, y offset); outline is a unit polygon in (y, z)."""
        bm = bmesh.new()
        loops = [[bm.verts.new((x, y * h + oy, z * w)) for y, z in outline] for x, h, w, oy in stations]
        n = len(outline)
        for a, b in zip(loops, loops[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(loops[0]); bm.faces.new(loops[-1][::-1]); self.add(bm, colour, bevel)
    def tube(self, a, b, r, colour, sides=16, r2=None):
        a, b = Vector(a), Vector(b); bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length)
        bm.transform(Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4()); self.add(bm, colour, 0)
    def done(self): return self.v, self.c, self.f

BLADE = [(1, .28), (.55, .8), (-.15, 1), (-.75, .62), (-1, .15), (-1, -.15), (-.75, -.62), (-.15, -1), (.55, -.8), (1, -.28)]

def vessel():
    """Long, silent and far too large. Mostly silhouette, with fine plating for scale."""
    k, rnd = Kit(), random.Random(11)
    def paint(p):
        worn = .86 + .3 * fbm(p.x * .3, p.y * .6, p.z * .5)
        c = FADED if -7.6 < p.x < -4.4 or -3.8 < p.x < -3.3 else HULL
        return tuple(x * worn for x in c)
    k.loft([(-17, 1.5, 1.7, 0), (-14, 2.1, 2.5, 0), (-4, 2.3, 2.9, .1), (5, 1.7, 2.3, .35), (15, .8, 1.2, .75), (24, .16, .3, 1.05)], BLADE, paint)
    k.loft([(-13, 1.0, .5, -3.1), (-6, 1.7, .7, -3.3), (6, .9, .4, -2.2), (13, .25, .15, -.9)], BLADE, DARK)
    k.loft([(-15.5, .3, .22, 9.4), (-12.4, .3, .22, 9.6)], BLADE, DARK)
    bm = bmesh.new()                              # the sail: a tall blade standing off-centre
    q = [bm.verts.new((x, y, z)) for z in (-.28, .28) for x, y in ((-15.8, 1), (-7.2, 1.6), (-11.8, 9.6), (-15.2, 9.6))]
    for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)): bm.faces.new([q[i] for i in f])
    k.add(bm, paint)
    for z in (-1.35, 0, 1.35): k.tube((-19.2, -.1, z), (-16.6, -.1, z), .78, DARK, 20, .5)
    for s in (-1, 1): k.loft([(-12, .5, .35, -.4), (-9, .75, .5, -.4), (1, .5, .35, -.2)], [(y, z + s * 6.4) for y, z in BLADE], HULL)
    for i in range(190):                          # plating and plant along the spine and flanks
        x = rnd.uniform(-15.5, 9); t = max(0, (x + 4) / 19)
        lx, ly, lz = rnd.uniform(.25, 1.7), rnd.uniform(.12, .5), rnd.uniform(.15, .6)
        if rnd.random() < .5: at = (x, 2.25 - 1.0 * t + .1, rnd.uniform(-.6, .6) * (1 - .5 * t))
        else: at = (x, rnd.uniform(-.7, .5) + .4 * t, rnd.choice((-1, 1)) * (2.72 - 1.35 * t))
        k.box(at, (lx, ly, lz), DARK if rnd.random() < .35 else paint(Vector(at)), 0)
    for x in (-2, 1.5, 7): k.tube((x, 1.5, 0), (x - .3, 3.6 + (x == 1.5) * 1.6, 0), .05, DARK, 6)
    return k.done()

def lander():
    k, rnd = Kit(), random.Random(4)
    oct_ = [(math.sin(a), math.cos(a)) for a in (tau * (i + .5) / 8 for i in range(8))]
    k.loft([(-2, .75, .9, 3), (-1.5, 1.15, 1.35, 3), (1.1, 1.15, 1.35, 3), (2.1, .6, .75, 2.75)], oct_, HULL)
    k.box((-.3, 4.3, 0), (1.5, .5, 1.1), DARK); k.box((1.75, 3.1, 0), (.5, .4, 1.0), DARK)
    k.tube((-2.7, 3, 0), (-1.9, 3, 0), .7, DARK, 16, .4)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.tube((sx * 1.1, 2.4, sz * .9), (sx * 2.3, .1, sz * 2.2), .07, DARK, 8)
            k.tube((sx * .5, 2, sz * .6), (sx * 1.85, .95, sz * 1.7), .05, DARK, 8); k.tube((sx * 2.3, 0, sz * 2.2), (sx * 2.3, .1, sz * 2.2), .38, DARK, 12)
    k.tube((-.8, 4.5, .3), (-.9, 7.6, .3), .035, DARK, 6)
    for i in range(34): k.box((rnd.uniform(-1.5, 1), 3 + rnd.uniform(-.7, .7), rnd.choice((-1, 1)) * 1.27), (rnd.uniform(.15, .6), rnd.uniform(.1, .3), .16), DARK if i % 3 else FADED, 0)
    return k.done()

# ---------------------------------------------------------------- shading and packing

def occlusion(pts, faces, reach, rays=36):
    tree = BVHTree.FromPolygons(pts, faces); normals = [Vector() for _ in pts]
    for f in faces:
        a, b, c = (pts[i] for i in f[:3]); n = (pts[f[2]] - a).cross(pts[f[-1]] - pts[f[1]]) if len(f) == 4 else (b - a).cross(c - a)
        for i in f: normals[i] += n
    rnd = random.Random(1); dirs = []
    while len(dirs) < rays:
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)))
        if d.length > .01: dirs.append(d.normalized())
    centre = sum((p for p in pts), Vector()) / len(pts); out = []
    for p, n in zip(pts, normals):
        if n.length < 1e-9: out.append(1); continue
        n.normalize(); lost = 0
        for d in dirs:
            ray = (d + n * 1.02).normalized()      # cosine weighted
            hit = tree.ray_cast(p + n * reach * .012, ray, reach)
            if hit[0] is not None: lost += 1 - hit[3] / reach
        out.append(1 - lost / rays)
    return out

KINDS = {  # name: (builder, how far shading reaches, faceted)
    "ring": (ring, 2.2, False), "vessel": (vessel, 3, True), "lander": (lander, 1.2, True), "relic": (relic, 6, False), "mono": (mono, 1, False),
    "spire": (lambda: rock(3.7, 5, 44, .5, .03), 6, False), "butte": (lambda: rock(8.2, 11, 34, .74, 0), 7, False), "stack": (lambda: rock(14.9, 6, 27, .4, -.05), 5, False),
}

def outward(pts, faces):
    vol = sum(pts[f[0]].dot(pts[f[i]].cross(pts[f[i + 1]])) for f in faces for i in range(1, len(f) - 1))
    return faces if vol > 0 else [f[::-1] for f in faces]

def make(name):
    build, reach, faceted = KINDS[name]
    pts, cols, faces = build()
    if not faceted: faces = outward(pts, faces)
    ao = occlusion(pts, faces, reach)
    size = max(abs(x) for p in pts for x in p)
    pos = array("h", (round(x / size * 32767) for p in pts for x in p))
    col = bytes(max(0, min(255, round(x * (.12 + .88 * a ** 1.5) * 200))) for c, a in zip(cols, ao) for x in c)
    tri = array("H" if len(pts) < 65536 else "I", (i for f in faces for k in range(1, len(f) - 1) for i in (f[0], f[k], f[k + 1])))
    b = lambda x: base64.b64encode(bytes(x)).decode()
    PARTS.mkdir(exist_ok=True)
    (PARTS / f"{name}.json").write_text(json.dumps({"size": size, "flat": faceted, "wide": tri.typecode == "I", "p": b(pos.tobytes()), "c": b(col), "i": b(tri.tobytes())}))
    print("built", name, len(pts), "vertices")

def pack():
    out = {n: json.loads((PARTS / f"{n}.json").read_text()) for n in KINDS}
    (HERE.parent / "assets" / "models.js").write_text("// Generated by models/build.py in Blender. Do not edit by hand.\nwindow.MODELS=" + json.dumps(out, separators=(",", ":")) + ";\n")

names = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [*KINDS]
for n in names:
    if n != "pack": make(n)
if "pack" in names or len(names) == len(KINDS): pack()
