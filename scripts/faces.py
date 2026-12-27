"""The parts of the speaking faces (lib/face.ts), cut out of four pictures of the same person that differ only in the face:
0 calm with closed lips, 1 eyes closed, 2 mouth wide open, 3 round lips. Where everything lies is written in lib/faces.json.
    python scripts/faces.py <folder with <name>0.png ... <name>3.png and <name>.png, the figure without a ground> [names]
Only personScarf and personDoppi were drawn four times. The pictures of the others are made out of theirs by scripts/alike.py, and lie where theirs lie.
Writes public/3d/face-<name>.webp (the whole figure) and public/3d/face-<name>-parts.webp:
first row, 256 x 208 each: mouth of 2, mouth of 3, the inside of the mouth without teeth, the upper teeth; second row, 128 x 104 each, for both eyes: lid of 1, white, iris."""
import cv2, json, sys, os, numpy as np
from PIL import Image
D, HERE = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f"{HERE}/public/3d"
faces = json.load(open(f"{HERE}/lib/faces.json", encoding="utf-8")); alike = faces.pop("alike"); W, H, w, h = 256, 208, 128, 104
pts = lambda a: np.float32(a).reshape(-1, 2)
def area(poly, soft=.6, up=8):
    """How much of every point lies inside."""
    m = np.zeros((1024, 1024), np.uint8); cv2.fillPoly(m, [np.round(poly*2**4).astype(np.int32)], 255, cv2.LINE_AA, 4); return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32)/255
def full(img, know, r=5):
    """What is not known is painted from what stands around it."""
    ys, xs = np.nonzero(know < .5); y0, y1, x0, x1 = max(0, ys.min()-20), ys.max()+20, max(0, xs.min()-20), xs.max()+20
    return cv2.inpaint(img[y0:y1, x0:x1], (know[y0:y1, x0:x1] < .5).astype(np.uint8), r, cv2.INPAINT_TELEA), (slice(y0, y1), slice(x0, x1))
def gape(img, f):
    """What an open mouth shows: its dark inside with the tongue, both going on behind the lips, and the upper teeth, which go on upwards behind the lip. Lower teeth would come up with the tongue: they are left out."""
    up, low = pts(f["wide"]["inUp"]), pts(f["wide"]["inLow"]); hole = area(np.vstack([up, low[::-1]])); core = cv2.erode(hole, np.ones((5, 5))) > .9; c = img.astype(np.float32); yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32); edge = np.interp(xx[0], up[:, 0], up[:, 1])[None]
    x0, x1, y0, y1 = int(up[:, 0].min()), int(up[:, 0].max()), int(up[:, 1].min()), int(low[:, 1].max()); light = c.min(2)
    spread = lambda z, m, s: cv2.GaussianBlur(z*m[..., None], (0, 0), s)/np.maximum(cv2.GaussianBlur(m, (0, 0), s), 1e-4)[..., None]; ramp = lambda x, a, b: (lambda t: t*t*(3 - 2*t))(np.clip((x - a)/(b - a), 0, 1))
    # the tongue is the only red thing in there; below its widest row it goes on as wide as it is there, and sinks into the dark at both sides
    red = ((c[..., 2] - (c[..., 0] + c[..., 1])/2 > 62) & core).astype(np.uint8); red = cv2.morphologyEx(red, cv2.MORPH_OPEN, np.ones((11, 11))).astype(np.float32); rows = red[y0:y1].sum(1); wide = y0 + int(np.argmax(rows)); at = np.nonzero(red[wide])[0]; l, r = at.min(), at.max(); mid, half = (l + r)/2, (r - l)/2
    u = np.abs(xx - mid)/half; below = ramp(yy, wide - 5, wide + 5); m = cv2.GaussianBlur(cv2.erode(red, np.ones((4, 4))), (0, 0), 1.9)*(1 - below) + (1 - ramp(u, .84, 1.16))*below; near = spread(c, cv2.erode(red, np.ones((5, 5))), 1.2); have = np.clip(cv2.GaussianBlur(cv2.erode(red, np.ones((5, 5))), (0, 0), 1.2)*3, 0, 1)[..., None]; far = spread(c, cv2.erode(red, np.ones((9, 9))), 14)
    low_ = below[..., None]; tongue = c*(1 - low_) + (near*have + far*(1 - have))*(1 - .42*np.clip(u, 0, 1.2)**4)[..., None]*low_; dark = np.maximum(np.median(c[core & (c.max(2) < 64)], 0), (11, 13, 44)); inside = dark*(1 - m[..., None]) + tongue*m[..., None]
    # the teeth: their lower edge is followed, their colour is the one of their bright middle, darker towards the cheeks; so no dark line runs along them
    seen = ((light > 92) & (c.max(2) - light < 70) & (yy > edge) & (yy < edge + 24) & (hole > .5)); xs = np.nonzero(seen.sum(0) >= 3)[0]; l, r = xs.min(), xs.max(); cols = np.arange(l, r + 1)
    line = np.array([np.nonzero(seen[:, x])[0].max() if seen[:, x].any() else np.nan for x in cols], np.float32); ok = ~np.isnan(line); line = np.interp(cols, cols[ok], line[ok]); smooth = lambda v, s: cv2.GaussianBlur(np.pad(v.astype(np.float32), 24, mode="edge")[None], (0, 0), s)[0][24:-24]; line = smooth(line, 1.1) + .6
    shine = np.array([np.percentile(c[seen[:, x], x], 80, axis=0) if seen[:, x].any() else [np.nan]*3 for x in cols]); shine = np.array([np.interp(cols, cols[ok], shine[ok, k]) for k in range(3)]).T; deep = np.array([np.median(light[int(line[i]) - 7:int(line[i]) - 2, x]) for i, x in enumerate(cols)]); gaps = np.clip(deep/np.maximum(smooth(deep, 4), 1), .9, 1.02)
    shine = np.array([smooth(shine[:, k], 5) for k in range(3)]).T*gaps[:, None]; end = 7; q = np.clip(np.arange(l - end, r + end + 1) - l, 0, r - l); col = np.arange(l - end, r + end + 1); a = np.zeros((1024, 1024), np.float32); teeth = np.zeros_like(c)
    out = np.minimum(col - (l - end), r + end - col)/end # both ends go on into the dark
    for i, x in enumerate(col): k = q[i]; low_ = line[k] - 1.5*max(0, 1 - out[i]); e = int(np.ceil(np.interp(x, up[:, 0], up[:, 1]))); a[:, x] = np.clip(low_ + .5 - yy[:, x], 0, 1)*(yy[:, x] > e - 16)*np.clip(out[i]*1.6, 0, 1); lit = 1 - .1*np.clip((yy[:, x] - low_ + 3)/3, 0, 1); teeth[:, x] = shine[k]*lit[:, None]
    a = cv2.GaussianBlur(a, (0, 0), .55); return inside.clip(0, 255).astype(np.uint8), teeth.clip(0, 255).astype(np.uint8), (a.clip(0, 1)*255).astype(np.uint8)
def rim(cell, f):
    """The inner edge of the lower lip in the picture of the open mouth: lower teeth touch it there, and would shine through as white points. The lip goes on instead."""
    x, y = f["mouth"]; up, low = pts(f["wide"]["inUp"]), pts(f["wide"]["inLow"]); hole = area(np.vstack([up, low[::-1]]))[y:y+H, x:x+W] > .08; c = cell.astype(int); pale = (c.min(2) > 70) & (c.max(2) - c.min(2) < 78); col = np.arange(W) + x; rows = np.mgrid[0:H, 0:W][0] + y > (np.interp(col, up[:, 0], up[:, 1]) + np.interp(col, low[:, 0], low[:, 1]))/2 + 1
    out = (hole | ((pale | (c.max(2) < 150)) & (cv2.dilate(hole.astype(np.uint8), np.ones((9, 9))) > 0))) & rows; out = (cv2.dilate(out.astype(np.uint8), np.ones((5, 5))) > 0) & rows
    know = (~out & rows).astype(np.float32); have = np.zeros((H, W), np.float32); got = np.zeros((H, W, 3), np.float32) # softly from the lip alone; cv2.inpaint would carry the dark edge on as a dotted line
    for s in (1.2, 2.4, 5, 10, 20): k = cv2.GaussianBlur(know, (0, 0), s); t = np.clip(k*4, 0, 1)*(1 - have); got += cv2.GaussianBlur(cell*know[..., None], (0, 0), s)/np.maximum(k, 1e-5)[..., None]*t[..., None]; have += t
    m = cv2.GaussianBlur(out.astype(np.float32), (0, 0), .7)[..., None]*rows[..., None]*have[..., None]; return (cell*(1 - m) + got/np.maximum(have, 1e-3)[..., None]*m).clip(0, 255).astype(np.uint8)
if sys.argv[2:] == ["gape"]: # only the inside of the mouths anew: python scripts/faces.py <folder with boy2.png and girl2.png> gape
    for name in [*faces, *alike]:
        like = alike[name]["like"] if name in alike else name; f = faces[like]; (x, y), to = f["mouth"], f"{OUT}/face-{name}-parts.webp"; got = gape(cv2.imread(f"{D}/{'boy' if like == 'personDoppi' else 'girl'}2.png")[:, :, :3], f)
        sheet = np.array(Image.open(to).convert("RGBA")); cut = lambda z: z[y:y+H, x:x+W]; sheet[:H, :W, :3] = rim(sheet[:H, :W, :3].copy(), f); sheet[:H, W*2:W*3, :3] = cut(got[0])[..., ::-1]; sheet[:H, W*3:, :3] = cut(got[1])[..., ::-1]; sheet[:H, W*3:, 3] = cut(got[2])
        Image.fromarray(sheet).save(to, quality=94, alpha_quality=95, method=6, exact=True); print(name, os.path.getsize(to))
    sys.exit()
for name in sys.argv[2].split(",") if len(sys.argv) > 2 else [*faces, *alike]:
    like = alike[name]["like"] if name in alike else name; f = faces[like]; p = [cv2.imread(f"{D}/{name}{i}.png")[:, :, :3] for i in range(4)]; atlas = np.zeros((H + h, W*4, 4), np.uint8)
    put = lambda img, a, at, to, size: atlas.__setitem__((slice(to[1], to[1]+size[1]), slice(to[0], to[0]+size[0])), np.dstack([img, a if a is not None else np.full(img.shape[:2], 255, np.uint8)])[at[1]:at[1]+size[1], at[0]:at[0]+size[0]])
    for i, n in enumerate((2, 3)): put(p[n], None, f["mouth"], (W*i, 0), (W, H))
    atlas[:H, :W, :3] = rim(atlas[:H, :W, :3].copy(), f)
    inside, teeth, a = gape(p[2], f); put(inside, None, f["mouth"], (W*2, 0), (W, H)); put(teeth, a, f["mouth"], (W*3, 0), (W, H))
    light0 = p[0].min(2).astype(np.float32); yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32)
    for i, e in enumerate(f["eyes"]):
        cx, cy, r = e["iris"]; hole = area(pts(e["hole"]), .8); far = np.hypot(xx - cx, yy - cy); put(p[1], None, e["at"], (w*i, H), (w, h))
        # the white: a soft surface laid through all that is seen of it
        see = (cv2.erode(hole, np.ones((7, 7))) > .95) & (far > r + 5) & (light0 > 165); base = np.percentile(p[0][see], 62, axis=0).astype(np.float32); mine = (np.clip((far - r - 4)/7, 0, 1)*np.clip((cv2.GaussianBlur(cv2.erode(hole, np.ones((3, 3))), (0, 0), 1.2) - .5)*2, 0, 1))[..., None]
        top = e["lid"]; xs = top[0::4]; lid = np.interp(xx[0], xs, top[2::4])[None]; shade = 1 - .42*np.exp(-np.clip(yy - lid - 4, 0, None)/7) - .1*np.clip(np.abs(xx - (min(e["hole"][0::2]) + max(e["hole"][0::2]))/2)/46, 0, 1)**3; plain = base*shade[..., None]
        put((p[0]*mine + plain*(1 - mine)).clip(0, 255).astype(np.uint8), (hole*255).astype(np.uint8), e["at"], (w*(2 + i), H), (w, h))
        # the iris: what the lids hide is painted on
        know = np.ones((1024, 1024), np.float32); lost = (far < r + 3) & (cv2.erode(hole, np.ones((5, 5))) < .9); know[lost] = 0; iris = p[0].copy()
        if lost.any(): got, where = full(iris, know, 3); iris[where] = got; dark = np.clip((far - (r - 5))/4, 0, 1)[..., None]*.75; iris = np.where(lost[..., None], iris*(1 - dark) + np.float32([14, 16, 22])*dark, iris).clip(0, 255).astype(np.uint8)
        put(iris, (np.clip(r + .6 - far, 0, 1)*255).astype(np.uint8), e["at"], (w*(4 + i), H), (w, h))
    Image.fromarray(cv2.cvtColor(atlas, cv2.COLOR_BGRA2RGBA)).save(f"{OUT}/face-{name}-parts.webp", quality=92, alpha_quality=95, method=6, exact=True)
    who_ = cv2.imread(f"{D}/{name}.png", -1); Image.fromarray(cv2.cvtColor(who_, cv2.COLOR_BGRA2RGBA)).save(f"{OUT}/face-{name}.webp", quality=88, alpha_quality=92, method=6)
    print(name, who_.shape, os.path.getsize(f"{OUT}/face-{name}.webp"), os.path.getsize(f"{OUT}/face-{name}-parts.webp"))
