#!/usr/bin/env python3
"""
Buat QR code (error correction level H) dengan logo STX Express di tengah.

  python3 tools/qr_logo.py <url> <output.png> [--polos]

Level H sanggup "menambal" sampai ~30% kode yang tertutup; logo dibuat ~21%
lebar QR (≈4,5% luas) supaya tetap jauh di bawah batas itu. Hasil akhirnya
selalu diuji baca ulang dengan OpenCV di beberapa ukuran.
"""
import sys
import qrcode
from qrcode.constants import ERROR_CORRECT_H
from PIL import Image, ImageDraw, ImageFont

ORANGE = (242, 107, 42)
INK = (34, 26, 20)
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf"
FONT_SMALL = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"


def make_logo(size):
    """Kotak oranye membulat, tulisan STX miring + garis kecepatan + EXPRESS."""
    s = size * 4  # gambar besar dulu lalu diperkecil supaya tepinya halus
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pad = int(s * 0.055)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.24), fill=(255, 255, 255))
    d.rounded_rectangle([pad, pad, s - 1 - pad, s - 1 - pad], radius=int(s * 0.2), fill=ORANGE)

    big = ImageFont.truetype(FONT, int(s * 0.29))
    small = ImageFont.truetype(FONT_SMALL, int(s * 0.105))
    text = "STX"
    bb = d.textbbox((0, 0), text, font=big)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    tx = (s - tw) / 2 - bb[0] + s * 0.07
    ty = s * 0.29 - bb[1]
    d.text((tx, ty), text, font=big, fill=(255, 255, 255))

    # garis kecepatan di kiri tulisan
    lw = int(s * 0.03)
    y0 = ty + bb[1]
    for i, (frac, length) in enumerate([(0.22, 0.07), (0.5, 0.10), (0.78, 0.055)]):
        y = y0 + th * frac
        x1 = tx + bb[0] - s * 0.025 - i * s * 0.006
        d.line([(x1 - s * length, y), (x1, y)], fill=(255, 255, 255, 230), width=lw)

    sub = "EXPRESS"
    sb = d.textbbox((0, 0), sub, font=small)
    spacing = s * 0.012
    sw = (sb[2] - sb[0]) + spacing * (len(sub) - 1)
    x = (s - sw) / 2
    y = s * 0.645 - sb[1]
    for ch in sub:
        d.text((x, y), ch, font=small, fill=(255, 236, 222))
        cb = d.textbbox((0, 0), ch, font=small)
        x += (cb[2] - cb[0]) + spacing
    return im.resize((size, size), Image.LANCZOS)


def make_qr(url, logo=True, box=24, border=4):
    q = qrcode.QRCode(error_correction=ERROR_CORRECT_H, box_size=box, border=border)
    q.add_data(url)
    q.make(fit=True)
    img = q.make_image(fill_color=INK, back_color="white").convert("RGBA")
    if logo:
        n = q.modules_count
        # ukuran logo dibulatkan ke kelipatan modul, ganjil, supaya pas di tengah grid
        mods = max(5, int(n * 0.21)) | 1
        size = mods * box
        lg = make_logo(size)
        pos = ((img.width - size) // 2, (img.height - size) // 2)
        img.alpha_composite(lg, pos)
    return img.convert("RGB"), q.modules_count


def verify(img, url):
    import cv2
    import numpy as np
    det = cv2.QRCodeDetector()
    ok = []
    for w in (1176, 600, 300, 200):
        small = img.resize((w, w), Image.LANCZOS)
        arr = cv2.cvtColor(np.array(small), cv2.COLOR_RGB2BGR)
        data, _, _ = det.detectAndDecode(arr)
        ok.append((w, data == url))
    return ok


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    url, out = sys.argv[1], sys.argv[2]
    img, n = make_qr(url, logo="--polos" not in sys.argv)
    img.save(out, optimize=True)
    res = verify(img, url)
    print(out, img.size, "modul", n, "| uji baca:", res)
    if not all(r for _, r in res):
        sys.exit("PERINGATAN: QR gagal dibaca di salah satu ukuran!")
