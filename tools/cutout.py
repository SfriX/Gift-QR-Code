"""
Potong latar putih polos dari ilustrasi (mis. hasil Gemini) jadi WebP transparan.

Cara kerja: area putih yang tersambung ke tepi gambar dianggap latar, jadi warna putih
di dalam karakter (bulu panda) yang dibatasi garis tepi tetap utuh.

Pakai:  python3 tools/cutout.py masuk.jpg keluar.webp [--max 720] [--crop x0,y0,x1,y1]
"""
import argparse

import numpy as np
from PIL import Image
from scipy import ndimage


def cutout(src, dest, max_side=720, crop=None):
    im = Image.open(src).convert("RGB")
    if crop:
        im = im.crop(crop)
    a = np.asarray(im).astype(np.float32)
    lo, hi = a.min(axis=2), a.max(axis=2)
    whiteish = (lo > 228) & (hi - lo < 22)

    labels, _ = ndimage.label(whiteish)
    edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    bg = np.isin(labels, edge[edge > 0])

    # pita tepi: piksel non-latar yang menempel latar dapat alpha bertahap (anti-alias)
    band = ndimage.binary_dilation(bg, iterations=2) & ~bg
    lum = a.mean(axis=2)
    alpha = np.where(bg, 0.0, 1.0)
    alpha[band] = np.clip((252 - lum[band]) / 70.0, 0, 1)
    alpha = ndimage.gaussian_filter(alpha, 0.6)
    alpha[~ndimage.binary_dilation(~bg, iterations=1)] = 0

    rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    bbox = out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    out = out.crop((max(0, bbox[0] - 8), max(0, bbox[1] - 8), bbox[2] + 8, bbox[3] + 8))
    out.thumbnail((max_side, max_side), Image.LANCZOS)
    out.save(dest, "WEBP", quality=88, method=6)
    print(dest, out.size)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("src")
    p.add_argument("dest")
    p.add_argument("--max", type=int, default=720)
    p.add_argument("--crop", type=lambda s: tuple(int(v) for v in s.split(",")))
    args = p.parse_args()
    cutout(args.src, args.dest, args.max, args.crop)
