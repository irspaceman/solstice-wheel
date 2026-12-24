"""Models for the Solstice Wheel, built in Blender and packed for the page.

All of them:   blender -b --factory-startup -P models/build.py
Just one:      blender -b --factory-startup -P models/build.py -- ring
Coordinates are the page's own: x right, y up, z toward the viewer.
"""
import base64, json, math, random, sys
from array import array
from pathlib import Path
from mathutils import Vector, noise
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
        if side == "front":                       # one face of stone, scored with fine worn lines
            deg = math.degrees(a) % 30
            across = min(deg, 30 - deg) * math.pi / 180 * r
            band = step(8.0, 8.12, r) * (1 - step(9.74, 9.86, r))
            line = max((1 - step(.03, .13, across)) * band, 1 - step(.03, .13, abs(r - 8.06)), 1 - step(.03, .13, abs(r - 9.8)))
            line *= .55 + .45 * step(-.3, .15, fbm(X * r * .5 + 20, Y * r * .5, 2, 2))
            cut = .13 * line
            tone *= 1 - .22 * line
            n *= 1 - .5 * band
        crack = max(0, ridge(X * r * .3 + 4, Y * r * .3, z * .3) - .88) * 1.9 * (side != "front")
        depth = cut + bite + round_ + crack * .8 - n * .07
        if side == "front": z -= depth; r += (bite + round_) * (.5 if r < 8.7 else -.5)
        elif side == "back": z += depth
        elif side == "rim": r -= depth; z -= round_ * (1 if z > 0 else -1)
        else: r += depth; z -= round_ * (1 if z > 0 else -1)
        tone *= 1 - .5 * min(1, crack * 4)
        return (X * r, Y * r, z), (tone, tone * .985, tone * .96)
    return grid(640, 84, fn, True)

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
    "ring": (ring, 2.2, False), "relic": (relic, 6, False), "mono": (mono, 1, False),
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
    (PARTS / f"{name}.json").write_text(json.dumps({**({"face": [640, 7.45, 9.8 / 84]} if name == "ring" else {}), "size": size, "flat": faceted, "wide": tri.typecode == "I", "p": b(pos.tobytes()), "c": b(col), "i": b(tri.tobytes())}))
    print("built", name, len(pts), "vertices")

def pack():
    out = {n: json.loads((PARTS / f"{n}.json").read_text()) for n in KINDS}
    (HERE.parent / "assets" / "models.js").write_text("// Generated by models/build.py in Blender. Do not edit by hand.\nwindow.MODELS=" + json.dumps(out, separators=(",", ":")) + ";\n")

names = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [*KINDS]
for n in names:
    if n != "pack": make(n)
if "pack" in names or len(names) == len(KINDS): pack()
