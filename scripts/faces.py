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
for name in sys.argv[2].split(",") if len(sys.argv) > 2 else [*faces, *alike]:
    like = alike[name]["like"] if name in alike else name; f = faces[like]; p = [cv2.imread(f"{D}/{name}{i}.png")[:, :, :3] for i in range(4)]; atlas = np.zeros((H + h, W*4, 4), np.uint8)
    put = lambda img, a, at, to, size: atlas.__setitem__((slice(to[1], to[1]+size[1]), slice(to[0], to[0]+size[0])), np.dstack([img, a if a is not None else np.full(img.shape[:2], 255, np.uint8)])[at[1]:at[1]+size[1], at[0]:at[0]+size[0]])
    for i, n in enumerate((2, 3)): put(p[n], None, f["mouth"], (W*i, 0), (W, H))
    # the inside of the mouth: without the teeth, and going on behind the lips
    up, low = pts(f["wide"]["inUp"]), pts(f["wide"]["inLow"]); hole = area(np.vstack([up, low[::-1]])); core = cv2.erode(hole, np.ones((5, 5)))
    yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32); edge = np.interp(xx[0], up[:, 0], up[:, 1])[None]; light = p[2].min(2).astype(np.float32); deep = 20 if like == "personDoppi" else 16.5
    white = np.clip((light - 62)/60, 0, 1)*(yy < edge + deep)*(yy > edge - 1)*hole; near = cv2.dilate((white > .06).astype(np.uint8), np.ones((5, 5)))
    inside = p[2].copy(); ch = p[2].astype(np.float32); pale = cv2.dilate(((ch.min(2) > 58) & (ch.max(2) - ch.min(2) < 62) & (hole > .1)).astype(np.uint8), np.ones((7, 7))) # the lower teeth would come up with the tongue
    know = (core > .9) & (near == 0) & (pale == 0); part = np.zeros((1024, 1024), np.float32) + 1; x0, x1, y0, y1 = int(up[:, 0].min())-6, int(up[:, 0].max())+6, int(up[:, 1].min())-14, int(low[:, 1].max())+14
    part[y0:y1, x0:x1] = know[y0:y1, x0:x1]; got, where = full(inside, part, 4); inside[where] = got; soft = cv2.GaussianBlur(inside, (0, 0), 2.2); inside = np.where(part[..., None] > .5, inside, soft); put(inside, None, f["mouth"], (W*2, 0), (W, H))
    # the teeth go on upwards behind the lip
    teeth = p[2].copy(); a = white.copy()
    for x in range(int(up[:, 0].min()), int(up[:, 0].max())+1):
        y = int(np.ceil(edge[0, x])) + 3
        if a[y, x] > .2: teeth[y-14:y, x] = teeth[y, x]; a[y-14:y, x] = a[y, x]
    a = cv2.GaussianBlur(np.clip(a*1.35, 0, 1), (0, 0), .8); keep = cv2.dilate(teeth, np.ones((5, 5))); teeth = np.where(a[..., None] > .85, teeth, keep); put(teeth, (a*255).astype(np.uint8), f["mouth"], (W*3, 0), (W, H))
    light0 = p[0].min(2).astype(np.float32)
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
