"""Makes a speaking figure out of one single picture of it. All eighteen figures are drawn by one hand, so the features of the two teachers, who were drawn four times (calm, eyes closed, mouth open, round lips),
fit the others to the pixel: eyes and mouth come from a teacher and take on the colour of the figure's own skin; hair, glasses, freckles and beard stay its own.
    python scripts/alike.py place <folder>          where every figure lies on the face of its teacher -> <folder>/place.json
    python scripts/alike.py make <folder> [names]   <name>0.png ... <name>3.png and <name>.png for scripts/faces.py, <name>-own.png with its own smile
    python scripts/alike.py hang <folder>           hair, scarf and strings that swing, and all the rest -> "alike" in lib/faces.json
    python scripts/alike.py still <folder>          who-<name>.png, exactly where the live face begins, for scripts/pictures.py
The folder holds girl0.png ... girl3.png and boy0.png ... boy3.png (1024 x 1024, the two teachers) and cut-<name>.png (the figure without a ground)."""
import cv2, sys, json, os, numpy as np; from multiprocessing import Pool; from PIL import Image
cv2.setNumThreads(1); WHAT, S = (sys.argv + ["", ""])[1:3]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = f"{HERE}/lib/faces.json"; F = json.load(open(P, encoding="utf-8")); LIKE = dict(girl="personScarf", boy="personDoppi")
read = lambda f: json.load(open(f"{S}/{f}", encoding="utf-8"))

GIRLS = ["personGirl","personBun","malika","nilufar","zilola","shahnoza","kamola","personCurly"]; BOYS = ["person","personGlasses","temur","jasur","bekzod","sardor","islom","personCap"]
def grey(i): return cv2.cvtColor(i[:, :, :3], cv2.COLOR_BGR2GRAY).astype(np.float32)
def place(n):
    d = "girl" if n in GIRLS else "boy"; don = cv2.imread(f"{S}/{d}0.png"); t = cv2.imread(f"{S}/cut-{n}.png", -1); a = t[..., 3:]/255.; t = (t[..., :3]*a + 255*(1-a)).astype(np.uint8)
    eyes = [(440,348),(606,348)] if d == "girl" else [(438.7,390),(600.5,390)]; g, h = grey(don), grey(t); best = None
    # the band of the eyes, looked for in several sizes
    y0, y1, x0, x1 = eyes[0][1]-50, eyes[0][1]+110, 380, 664
    for k in np.arange(.62, .77, .015):
        p = cv2.resize(g[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_AREA); r = cv2.matchTemplate(h, p, cv2.TM_CCOEFF_NORMED); _, v, _, at = cv2.minMaxLoc(r)
        if best is None or v > best[0]: best = (v, k, at)
    v, k, at = best; m = np.float32([[k, 0, at[0]-k*x0], [0, k, at[1]-k*y0]])
    mask = np.zeros(g.shape, np.uint8); mask[eyes[0][1]-46:eyes[0][1]+100, 376:670] = 255
    first = np.vstack([m, [0, 0, 1]]); w = cv2.warpAffine(h, m, (1024, 1024), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=255); e = np.eye(2, 3, dtype=np.float32)
    try: ok, e = cv2.findTransformECC(g, w, e, cv2.MOTION_AFFINE, (3, 80, 1e-6), mask, 5)
    except cv2.error as x: ok = 0; print(n, str(x)[:120])
    m = (first @ np.vstack([e, [0, 0, 1]]))[:2]
    return n, d, float(v), float(ok), m.tolist()

pts = lambda a: np.float32(a).reshape(-1, 2)
yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32)
soft = lambda m, s: cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
def area(poly, grow=0, blur=1.):
    m = np.zeros((1024, 1024), np.uint8); cv2.fillPoly(m, [np.round(poly*16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    if grow: m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*grow+1, 2*grow+1)))
    return soft(m, blur)/255
def filled(img, know, first=1.):
    """What is not known comes from around it, softly."""
    q = lambda z: cv2.resize(z.astype(np.float32), (256, 256), interpolation=cv2.INTER_AREA)
    out, have = q(img*know[..., None]), q(know); acc, w = np.zeros_like(out), np.zeros_like(have)
    for s in (first, 2*first, 4*first, 8*first, 16*first):
        c, k = cv2.GaussianBlur(out, (0, 0), s), cv2.GaussianBlur(have, (0, 0), s); t = np.clip(k*2.5, 0, 1)*(1 - w); acc += c/np.maximum(k, 1e-5)[..., None]*t[..., None]; w += t
    return cv2.resize(acc/np.maximum(w, 1e-4)[..., None], (1024, 1024), interpolation=cv2.INTER_CUBIC)
def warp(img, at, go, back=None):
    """Moves a soft field (the shade of the skin) with the skin: the same thin plate as in lib/face.ts, on a coarse net."""
    n = len(at); d = np.hypot(*(at[:, None] - at[None]).transpose(2, 0, 1)) - 1.5*np.eye(n); P = np.c_[np.full(n, 100.), at - [520, 500]]; A = np.block([[d, P], [P.T, np.zeros((3, 3))]]); w = np.linalg.solve(A, np.r_[go, np.zeros((3, 2))])
    g = np.stack(np.meshgrid(np.arange(0, 1025, 16.), np.arange(0, 1025, 16.)), -1).reshape(-1, 2); v = np.hypot(*(g[:, None] - at[None]).transpose(2, 0, 1)) @ w[:n] + np.c_[np.full(len(g), 100.), g - [520, 500]] @ w[n:]
    m = cv2.resize(v.reshape(65, 65, 2).astype(np.float32), (1040, 1040), interpolation=cv2.INTER_LINEAR)[8:1032, 8:1032] # node centres
    return cv2.remap(img, xx - m[..., 0], yy - m[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
# strands of hair that cross an eye
STRANDS = dict(personBun=[[340,262,411,262,404,285,396,303,387,319,376,331,362,343,340,361]])
# glasses: the middle of both lenses
WHITE = dict(nilufar=128, personCurly=84, temur=120, kamola=140, personBun=140, sardor=140, personGlasses=170, zilola=170, islom=170)
RIMS = dict(personGlasses=[(424, 400), (617, 400)], zilola=[(426, 357), (624, 357)])
def make(n):
    PLACE = read("place.json")
    who, m = PLACE[n]["like"], np.float64(PLACE[n]["m"]); f = F[LIKE[who]]; don = [cv2.imread(f"{S}/{who}{i}.png").astype(np.float32) for i in range(4)]
    cut = cv2.imread(f"{S}/cut-{n}.png", -1).astype(np.float32); al = cut[..., 3:]/255; pre = np.dstack([cut[..., :3]*al, cut[..., 3]])
    # the figure keeps its shape (one scale, no turn); only the face is moved the last pixels
    k = float(np.sqrt(abs(np.linalg.det(m[:, :2])))); c = np.array([522., 430.]); at = m[:, :2] @ c + m[:, 2]
    sim = np.array([[k, 0, at[0] - k*c[0]], [0, k, at[1] - k*c[1]]]); a = cut[..., 3] > 128; a[:, :3] = a[:, -3:] = 0; ys, xs = np.nonzero(a); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max() - 1
    box = [(x0 - sim[0, 2])/k, (y0 - sim[1, 2])/k, (x1 - sim[0, 2])/k, (y1 - sim[1, 2])/k]; dx, dy = round(512 - (box[0] + box[2])/2), round(1000 - box[3]) # where the picture lies in its file
    face = np.exp(-(((xx - 522)/(230 if who == "girl" else 215))**2 + ((yy - 450)/230)**2)**2)[..., None]
    A = np.dstack([m[0, 0]*xx + m[0, 1]*yy + m[0, 2], m[1, 0]*xx + m[1, 1]*yy + m[1, 2]]); B = np.dstack([k*xx + sim[0, 2], k*yy + sim[1, 2]]); M = (A*face + B*(1 - face)).astype(np.float32)
    big = np.dstack([k*(xx - dx) + sim[0, 2], k*(yy - dy) + sim[1, 2]]).astype(np.float32); T = np.float32([[1, 0, dx], [0, 1, dy]])
    F2 = cv2.warpAffine(face, T, (1024, 1024))[..., None]; Ab = np.dstack([m[0, 0]*(xx - dx) + m[0, 1]*(yy - dy) + m[0, 2], m[1, 0]*(xx - dx) + m[1, 1]*(yy - dy) + m[1, 2]]); big = (Ab*F2 + big*(1 - F2)).astype(np.float32)
    whole = cv2.remap(pre, big, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT).clip(0, 255); wa = whole[..., 3:]/255; whole[..., :3] = (whole[..., :3]/np.maximum(wa, 1e-3)).clip(0, 255)
    a_ = whole[..., 3]; c_ = whole[..., :3]
    if n in WHITE: # the white ground still looks through between the curls
        near = cv2.dilate((a_ < 40).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (71, 71))) > 0; side = np.abs(xx - 512) > 150; low = c_.min(2); pale = np.clip((low - WHITE[n])/38, 0, 1)*np.clip((62 - (c_.max(2) - low))/22, 0, 1)*(near & side & (yy < (675 if n == "kamola" else 700))); a_ = a_*(1 - cv2.dilate(pale, np.ones((3, 3))))
    if n == "kamola": # her two thin strands, as dark as the rest of her hair
        z = soft((yy > 488) & (yy < 690) & (np.abs(xx - 512) > 172) & (np.abs(xx - 512) < 245), 2)[..., None]*np.clip((c_.mean(2) - 50)/40, 0, 1)[..., None]; c_ = c_*(1 - z) + np.float32([34, 31, 36])*z
    a_ = ((a_ - 56)/(212 - 56)).clip(0, 1)*255 # without the faint second line the cutting left around the hair
    solid = (a_ > 235).astype(np.float32); near = filled(c_, cv2.erode(solid, np.ones((3, 3))), .5); t = ((a_ - 110)/110).clip(0, 1)[..., None]; whole = np.dstack([near*(1 - t) + c_*t, a_]).astype(np.float32); wa = whole[..., 3:]/255
    own = cv2.warpAffine(whole[..., :3]*wa + 255*(1 - wa), np.float32([[1, 0, -dx], [0, 1, -dy]]), (1024, 1024), borderValue=(255, 255, 255))
    own = (own + (own - cv2.GaussianBlur(own, (0, 0), 1.5))*.5).clip(0, 255) # enlarged one and a half times: a little sharper
    d0 = don[0]; ratio = own/np.maximum(d0, 12)
    # where both show plain skin the shade of one against the other can be read
    eyes = sum(area(pts(e["hole"]), 15) for e in f["eyes"]).clip(0, 1); lips = area(np.vstack([pts(f["shut"]["up"]), pts(f["shut"]["low"])[::-1]]), 7)
    mx, my = (524, 487) if who == "girl" else (520, 533); teeth = n in ("person", "temur", "jasur", "bekzod", "sardor", "personCap")
    if teeth: lips = np.maximum(lips, (((xx - mx)/128)**2 + ((yy - my - 10)/60)**2 < 1).astype(np.float32))
    FOLD = sum((((xx - mx - q*112)/54)**2 + ((yy - my + 44)/38)**2 < 1) for q in (-1, 1)).astype(np.float32)
    if teeth: lips = np.maximum(lips, FOLD)
    nose = (((xx - 518)/72)**2 + ((yy - 463)/54)**2 < 1).astype(np.float32)*(teeth and n != "bekzod") # their noses sit higher than the teacher's: with the mouth the whole nose comes along, or there would be four nostrils
    lips = np.maximum(lips, nose)
    b = f["brows"]; brow = ((np.abs(yy - (b[2] - 8)) < 34) & (np.abs(np.abs(xx - 522) - 97) < 82)); oval = ((xx - 522)/(150 if who == "girl" else 160))**2 + ((yy - (430 if who == "girl" else 470))/(150 if who == "girl" else 170))**2 < 1
    skin = lambda i: (i[..., 2] > 120) & (i[..., 2] > i[..., 0]*1.18) & (i[..., 2] > i[..., 1]*1.05)
    know = oval & ~brow & (eyes < .02) & (lips < .02) & skin(own) & skin(d0) & (np.abs(cv2.GaussianBlur(ratio, (0, 0), 1.5) - 1).max(2) < .55); know = cv2.erode(know.astype(np.uint8), np.ones((5, 5))) > 0
    shade = filled(ratio.clip(.3, 2.2), know.astype(np.float32)).clip(.35, 1.9)
    wide_ = know & (area(np.vstack([pts(f["shut"]["up"]), pts(f["shut"]["low"])[::-1]]), 26) < .02); calmer = filled(ratio.clip(.3, 2.2), wide_.astype(np.float32), 3.).clip(.35, 1.9) # for moving mouths: without the folds of the smile
    out = [own.copy() for _ in range(4)]
    ew = np.zeros((1024, 1024), np.float32)
    for e in f["eyes"]: ew = np.maximum(ew, area(pts(e["hole"]), 13, 3.5))
    hole = sum(area(pts(e["hole"])) for e in f["eyes"]).clip(0, 1); before = np.zeros_like(ew)
    far = 1 - sum(area(pts(e["hole"]), 5) for e in f["eyes"]).clip(0, 1)
    for poly in STRANDS.get(n, []): before = np.maximum(before, area(pts(poly), 0, .8)) # what lies before the eyes
    if n == "personGlasses": # the rims come down to the lids
        num, lab, st, _ = cv2.connectedComponentsWithStats((own.max(2) < 96).astype(np.uint8)); rim = np.zeros_like(ew)
        for i in range(1, num):
            if st[i, 2] > 110 and st[i, 3] > 60: rim[lab == i] = 1
        before = np.maximum(before, soft(cv2.dilate(rim, np.ones((3, 3))), .8)); far = np.ones_like(far)
    # the iris in its own colour
    tint = np.ones_like(d0)
    for e in f["eyes"]:
        cx, cy, r = e["iris"]; q = np.hypot(xx - cx, yy - cy); z = (q < r - 5) & (q > r*.55) & (hole > .95) & (yy > cy); t = np.median(own[z], 0)/np.maximum(np.median(d0[z], 0), 1); sat = (d0.max(2) - d0.min(2))/np.maximum(d0.max(2), 1); w = (np.clip((r + 1 - q)/2, 0, 1)*np.clip((cv2.GaussianBlur(sat, (0, 0), .7) - .4)/.25, 0, 1))[..., None]; tint = tint*(1 - w) + w*t.clip(.5, 1.9)
    inside = (hole*np.clip((soft(hole, 1.5) - .5)*4, 0, 1))[..., None]; lit = shade*(1 - inside) + tint*inside
    eye = (ew*(1 - before*far))[..., None]; calm = own*(1 - eye) + d0*lit*eye
    lipzone = area(np.vstack([pts(f["shut"]["up"]), pts(f["shut"]["low"])[::-1]]), 14, 5)
    if teeth: lipzone = np.maximum(lipzone, soft((((xx - mx)/138)**2 + ((yy - my - 10)/66)**2 < 1), 7))
    if teeth: lipzone = np.maximum(lipzone, soft(FOLD, 6))
    lipzone = np.maximum(lipzone, soft(nose, 5))
    hairy = lambda key, z, sh: z
    if n == "bekzod": # the beard goes on over the skin that was hidden by the laughing mouth
        hi = own - cv2.GaussianBlur(own, (0, 0), 3); patch = hi[592:636, 450:590]; tile = np.tile(np.vstack([patch, patch[::-1]]), (12, 4, 1))[:1024]; tile = np.hstack([tile, tile[:, ::-1]])[:, :1024]
        dark = np.median(ratio[606:632, 470:570].reshape(-1, 3), 0)
        def hairy(key, z, sh):
            up, low = pts(f[key]["up"]), pts(f[key]["low"]); over = np.interp(xx[0], up[:, 0], up[:, 1], left=up[0, 1], right=up[-1, 1])[None] - yy; mid = (up[0, 0] + up[-1, 0])/2; half = max(78, (up[-1, 0] - up[0, 0])/2)
            st = lambda a, b, x: np.clip((x - a)/(b - a), 0, 1); out_ = np.maximum(0, np.abs(xx - mid) - (up[-1, 0] - up[0, 0])/2); c = np.clip((over + 1.3*out_)/(4 + 1.3*out_), 0, 1)*(1 - st(15, 32, over))*(1 - st(.7, 1.2, np.abs(xx - mid)/half))
            b_ = st(.1, .8, (1 - sh.mean(2))/(1 - dark.mean()))
            if key == "round": arch = up[:, 1].min() + .0034*(xx - mid)**2; c = st(-36, -10, yy - arch)*(1 - st(84, 150, np.abs(xx - mid)))*(1 - .6*st(0, 16, yy - low[:, 1].max())); c = np.maximum(c - b_, 0)
            lipsk = area(np.vstack([up, low[::-1]]), 2, 1.5); rough = np.maximum(c, b_); return z*(1 + (dark - 1)*1.15*c[..., None]) + tile*(rough*(1 - lipsk))[..., None]
    calm = calm*(1 - lipzone[..., None]) + hairy("shut", d0*shade, shade)*lipzone[..., None]
    out[0] = calm
    # eyes closed
    lids = sum((area(pts(np.c_[e["lid"][0::4], e["lid"][1::4]].tolist() + np.c_[e["lid"][0::4], np.float32(e["lid"][3::4]) + 14].tolist()[::-1]), 6, 3)) for e in f["eyes"]).clip(0, 1)
    keep = (before*(lids > 0))[..., None]; out[1] = calm*(1 - lids[..., None]) + (don[1]*shade*(1 - keep) + own*keep)*lids[..., None]
    lens = sum((((xx - x)/76)**2 + ((yy - y)/73)**2 < 1) for x, y in RIMS.get(n, [])) if n in RIMS else np.zeros_like(xx); lens = soft(lens, 2)[..., None]
    # mouths: the shade goes with the skin, the inside of the mouth stays as it is
    L = np.array(f["move"], np.float64).reshape(-1, 6); still = np.array(f["still"], np.float64).reshape(-1, 2)
    for i, key, col in ((2, "wide", 2), (3, "round", 4)):
        s = warp((filled(ratio.clip(.3, 2.2), wide_.astype(np.float32), 1.6).clip(.35, 1.9) if n == "bekzod" else calmer).astype(np.float32), np.r_[L[:, :2], still], np.r_[L[:, col:col+2], np.zeros((len(still), 2))]); mouth = area(np.vstack([pts(f[key]["inUp"]), pts(f[key]["inLow"])[::-1]]), 0, 1.2)[..., None]; s = s*(1 - mouth) + mouth
        zone = soft((((xx - mx)/150)**2 + ((yy - my - 12)/105)**2 < 1), 8)[..., None]*(1 - lens); out[i] = calm*(1 - zone) + hairy(key, don[i]*s, s)*zone
    # the picture of the whole figure takes the calm face
    ok = cv2.warpAffine(np.dstack([np.maximum(eye[..., 0], lipzone), calm]).astype(np.float32), T, (1024, 1024)); w = ok[..., :1]; rgb = whole[..., :3]; rgb = (rgb + (rgb - cv2.GaussianBlur(rgb, (0, 0), 1.5))*.5).clip(0, 255); mine = rgb; rgb = rgb*(1 - w) + ok[..., 1:]*w
    for i in range(4): cv2.imwrite(f"{S}/{n}{i}.png", out[i].clip(0, 255).astype(np.uint8), [16, 1])
    cv2.imwrite(f"{S}/{n}.png", np.dstack([rgb.clip(0, 255), whole[..., 3]]).astype(np.uint8), [16, 1])
    cv2.imwrite(f"{S}/{n}-own.png", np.dstack([mine.clip(0, 255), whole[..., 3]]).astype(np.uint8), [16, 1]) # with its own smile, for the still pictures
    return n, dict(like=LIKE[who], shift=[dx, dy], frame=[round(box[0]), round(box[3]), round(box[2]), round(box[1])])

K = 2048/1932; C = 2048//3 # the places are written as they lie on the two sheets of nine
B = dict(personGirl=[(180,420,80,190,1),(470,350,65,150,.9),(330,60,150,50,.15)], personBun=[(960,40,85,50,.5),(835,360,30,95,1),(1088,360,30,95,1)], malika=[(215,1080,60,170,1),(455,1080,60,170,1)],
  nilufar=[(800,980,75,130,1),(1120,980,75,130,1),(905,1200,16,60,.4),(1022,1200,16,60,.4)], zilola=[(1460,960,65,110,1),(1750,960,65,110,1),(1600,770,85,40,.25)], shahnoza=[(320,1700,150,90,.8),(330,1840,60,80,.4)],
  kamola=[(870,1640,35,90,.7),(1060,1640,35,90,.7),(832,1590,25,80,1),(1088,1590,25,80,1)], personCurly=[(1420,1560,95,170,1),(1790,1560,95,170,1),(1610,1360,150,70,.45)],
  person=[(320,80,160,70,.5),(265,560,16,60,.45),(378,560,16,60,.45)], personGlasses=[(1610,90,170,90,.6),(1440,260,50,110,.8),(1770,260,50,110,.8)], temur=[(320,750,190,100,.55),(160,900,50,90,.6),(480,900,50,90,.6)], jasur=[(960,745,160,85,.4)],
  bekzod=[(1550,1200,16,60,.5),(1660,1200,16,60,.5)], sardor=[(320,1390,190,90,.6),(160,1540,50,80,.7),(480,1540,50,80,.7)], islom=[(960,1410,170,110,.5)], personCap=[(1550,1860,16,60,.45),(1660,1860,16,60,.45),(1775,1590,35,60,.2)])
CELL = {n: divmod(i, 3) for i, n in enumerate("personGirl personBun personScarf malika nilufar zilola shahnoza kamola personCurly".split())} | {n: divmod(i, 3) for i, n in enumerate("person personDoppi personGlasses temur jasur bekzod sardor islom personCap".split())}
g = np.arange(17)*64.; X, Y = np.meshgrid(g, g); code = lambda w: "".join("%x" % round(v*15) for v in w.clip(0, 1).ravel())
def hang():
    joy, PLACE, more = read("frames.json"), read("place.json"), {}
    for n, j in joy.items():
        m = np.float64(PLACE[n]["m"]); k = np.sqrt(abs(np.linalg.det(m[:, :2]))); c = np.array([522., 430.]); at = m[:, :2] @ c + m[:, 2]; r, q = CELL[n]; w = np.zeros_like(X)
        for x, y, a, b, s in B[n]:
            px, py = (x*K - q*C + 6 - at[0])/k + c[0] + j["shift"][0], (y*K - r*C + 12 - at[1])/k + c[1] + j["shift"][1]; a, b = max(a*K/k*1.25, 46), max(b*K/k*1.15, 46); w = np.maximum(w, s*np.exp(-(((X - px)/a)**2 + ((Y - py)/b)**2)**1.4))
        girl = j["like"] == "personScarf"; j["body"] = 790 if n == "shahnoza" else 715 if girl else 775; j["hang"] = code(w)
        if n in ("personGlasses", "zilola"): j["brows"] = [425, 617, 266, 300, 322, 64] if n == "personGlasses" else [425, 620, 250, 262, 290, 58]; j["cheeks"] = [395, 648, 505, 38] if n == "personGlasses" else [402, 646, 462, 36] # the rims stay as they are
        if n in ("personGlasses", "zilola"):
            r = np.radians([0, 30, 60, 90, 120, 150, 180]); c = [(424, 400), (617, 400)] if n == "personGlasses" else [(426, 357), (624, 357)]
            j["still"] = F[j["like"]]["still"] + [int(round(v)) for x, y in c for e in (72, 86) for q in r for v in (x + e*np.cos(q), y + (e - 3)*np.sin(q))]
        more[n] = j
    t = open(P, encoding="utf-8", newline="").read(); t = t[:t.index('  "alike"')] + '  "alike": {\n' + ",\n".join(f'    "{n}": ' + json.dumps(more[n]) for n in BOYS + GIRLS) + "\n  }\n}\n"; json.loads(t); open(P, "w", encoding="utf-8", newline="").write(t)

def still():
    for n, a in F["alike"].items():
        (l, floor, r, top), (sx, sy) = a["frame"], a["shift"]; q = max(r-l, floor-top)*.969/.94; x0, y0 = (l+r)/2 - q/2 + sx, floor - q + sy
        im = Image.open(f"{S}/{n}-own.png").convert("RGBA"); p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:]/255; k = 1440/q
        ch = [np.asarray(Image.fromarray(p[..., c]).transform((1440, 1440), Image.AFFINE, (1/k, 0, x0, 0, 1/k, y0), Image.BICUBIC)) for c in range(4)]
        al = np.clip(ch[3], 0, 255); rgb = [np.where(al > 0, np.clip(c*255/np.maximum(al, 1e-3), 0, 255), 0) for c in ch[:3]]
        Image.fromarray(np.stack([*rgb, al], -1).round().astype(np.uint8), "RGBA").save(f"{S}/who-{n}.png", compress_level=1)
if __name__ == "__main__":
    names = sys.argv[3].split(",") if len(sys.argv) > 3 else BOYS + GIRLS
    if WHAT == "place":
        with Pool(3) as p: json.dump({n: dict(like=d, m=m) for n, d, v, ok, m in p.map(place, names)}, open(f"{S}/place.json", "w"))
    elif WHAT == "make":
        with Pool(3) as p: got = dict(p.map(make, names, 1))
        json.dump({**(read("frames.json") if os.path.exists(f"{S}/frames.json") else {}), **got}, open(f"{S}/frames.json", "w"))
    elif WHAT == "hang": hang()
    elif WHAT == "still": still()
    else: print(__doc__)
