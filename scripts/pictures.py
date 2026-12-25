"""Makes the sizes of the pictures in public/3d and public/emoji.
    python scripts/pictures.py 3d <folder with name.png>      the photographs saved by the /render page (.next/shots)
    python scripts/pictures.py turning <that folder> crown   the picture that turns, from /render?spin=crown
    python scripts/pictures.py emoji <folder with code.png>   the 256 px originals of microsoft/fluentui-emoji (MIT)
Every size is drawn from the largest picture and saved on its own, so the browser never has to shrink or stretch much
and the outlines stay sharp. The word pictures only exist at 256 px: they are enlarged and their outline is drawn again."""
import multiprocessing
import pathlib
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[1] / "public"
SIZES = {"3d": (160, 320, 640, 960), "emoji": (160, 320, 640)}  # lib/art.ts names the same sizes
MAIN = 320  # this size lies in the folder itself, the others in a folder named after the size


def box(x, r):
    """The average of the square around every pixel."""
    k, p = 2 * r + 1, np.pad(x, r, mode="edge").astype(np.float64)
    p = np.vstack([np.zeros((1, p.shape[1])), p.cumsum(0)])
    p = (p[k:] - p[:-k]).cumsum(1)
    p = np.hstack([np.zeros((p.shape[0], 1)), p])
    return ((p[:, k:] - p[:, :-k]) / (k * k)).astype(np.float32)


def layers(x, work):
    return np.stack([work(x[..., k]) for k in range(x.shape[2])], -1)


def scale(x, size):
    return layers(x, lambda one: np.asarray(Image.fromarray(one).resize(size, Image.LANCZOS)))


def spread(colour, alpha):
    """Carries the colour of the solid part outwards past the edge: a new edge then never shows a dark or a pale rim."""
    solid = (alpha[..., 0] > 0.98).astype(np.float32)[..., None]
    out, have = np.where(solid > 0, colour, 0), solid[..., 0] > 0
    for r in (1, 2, 4, 8, 16):
        near, count = layers(colour * solid, lambda one: box(one, r)), box(solid[..., 0], r)
        need = ~have & (count > 1e-4)
        out[need] = (near / np.maximum(count, 1e-6)[..., None])[need]
        have |= need
    return np.where((alpha > 0.6) & ~have[..., None], colour, out)


def resize(image, width, redraw=False):
    """`redraw` is for enlarging: the edge becomes one pixel wide again instead of three."""
    a = np.asarray(image.convert("RGBA")).astype(np.float32) / 255
    size = (width, round(image.height * width / image.width))
    colour, alpha = a[..., :3], a[..., 3:]
    if redraw:
        new, edge = scale(spread(colour, alpha), size), scale(alpha, size)
        times = width / image.width
        if times > 1:
            new = new + (new - layers(new, lambda one: box(box(one, 1), 1))) * 0.7
            hard = np.clip((edge - 0.5) * times * 0.9 + 0.5, 0, 1)
            seen = Image.fromarray((alpha[..., 0] * 255).astype(np.uint8))  # only where solid meets clear: glass stays glass
            low, high = (np.asarray(seen.filter(f(7)).resize(size, Image.NEAREST)) for f in (ImageFilter.MinFilter, ImageFilter.MaxFilter))
            edge = np.where(((low < 13) & (high > 240))[..., None], hard, edge)
    else:
        edge = scale(alpha, size)
        new = scale(colour * alpha, size) / np.maximum(edge, 1e-4)  # clear pixels have no say in the colour of the edge
        new = np.where(edge > 0.004, new, 0)
    return Image.fromarray((np.clip(np.concatenate([new, edge], -1), 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")


def save(image, kind, name, width):
    folder = ROOT / kind if width == MAIN else ROOT / kind / str(width)
    folder.mkdir(exist_ok=True)
    image.save(folder / f"{name}.webp", quality=90 if width < 640 else 86, alpha_quality=100, method=4, use_sharp_yuv=True)


def make(job):
    kind, path = job
    picture = Image.open(path)
    for width in SIZES[kind]:
        save(resize(picture, width, redraw=kind == "emoji"), kind, path.stem, width)


def turning(source, name):
    """Sixty pictures of a sixth of a turn (the model looks the same again after it) become one small picture that never stops."""
    frames = [Image.open(p).convert("RGBA") for p in sorted(source.glob(f"{name}turn*.png"))]
    edges = [f.getbbox() for f in frames]
    around = (min(e[0] for e in edges) - 3, min(e[1] for e in edges) - 3, max(e[2] for e in edges) + 3, max(e[3] for e in edges) + 3)
    size = (200, round(200 * (around[3] - around[1]) / (around[2] - around[0])))
    frames = [f.crop(around).resize(size, Image.LANCZOS) for f in frames]
    frames[0].save(ROOT / "3d" / f"{name}Turning.avif", save_all=True, append_images=frames[1:], duration=66, loop=0, quality=45, speed=4)
    return size


if __name__ == "__main__":
    kind, source, only = sys.argv[1], pathlib.Path(sys.argv[2]), set(sys.argv[3:])
    if kind == "turning":
        sys.exit(print([turning(source, name) for name in only]))
    with multiprocessing.Pool(3) as pool:
        print(len(pool.map(make, [(kind, p) for p in sorted(source.glob("*.png")) if not only or p.stem in only])), "pictures")
