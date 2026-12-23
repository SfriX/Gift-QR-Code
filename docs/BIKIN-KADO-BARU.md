# Cara Bikin Kado "Paket Telat" untuk Orang Berikutnya

Website ini dirancang seperti **desain tipikal perumahan**: "strukturnya" (mesin cerita di folder `engine/`) sama untuk semua orang, sedangkan "finishing"-nya (nama, naskah, ucapan, voucher) ada di satu file `config.js` per orang.

## Struktur folder

```
Gift-QR-Code/
├── engine/               ← mesin cerita (JANGAN diubah per orang)
│   ├── story.js
│   └── story.css
├── jie-cucu-d948a7/      ← satu folder = satu penerima
│   ├── index.html
│   ├── config.enc.js     ← isi cerita TERENKRIPSI (yang di-commit)
│   ├── config.js         ← isi cerita polos (TIDAK di-commit, .gitignore)
│   ├── private/          ← dokumen pribadi (PRD, riset), hanya versi .enc yang di-commit
│   └── foto/             ← foto opsional
├── assets/               ← panda (WebP) & musik orisinal
├── tools/                ← lock.js (kunci/buka), compose_music.py, cutout.py
├── templates/            ← config.example.js & index.html bersih untuk kado baru
├── qr/                   ← gambar QR tiap penerima
└── docs/                 ← panduan & KONTEKS-PROYEK.md (bekal chat baru)
```

## Kunci & buka isi kado

Isi kado dienkripsi dengan **kode verifikasi** (misalnya tanggal + bulan lahir penerima). Repo publik hanya berisi versi terenkripsi, dan kodenya tidak pernah ditulis di repo.

```
node tools/lock.js unlock <folder-penerima> <kode>   # buka untuk diedit (membuat config.js polos)
node tools/lock.js lock   <folder-penerima> <kode>   # kunci lagi sebelum commit
```

## Langkah membuat kado baru

1. **Buat folder baru** `nama-orang-<6 karakter acak>`, misalnya `koko-budi-7f2a91`. Karakter acak itu yang bikin link-nya sulit ditebak. Salin `templates/index.html` ke folder itu, dan `templates/config.example.js` sebagai `config.js`. Semua teks berhuruf KAPITAL di contoh adalah bagian yang wajib diganti.
2. **Edit `config.js`** di folder baru:
   - `recipient`: nama dan panggilan.
   - `birthday`: tanggal ultah (format `2026-08-17`).
   - `tracking`: riwayat pengiriman (alasan telat versi lucu).
   - `chat`: naskah chat kurir. Ganti detail personal: nama anak, pekerjaan, kenangan.
   - `breaths`: 3 ucapan inti.
   - `vouchers`: hadiahnya. Nggak harus pijat; bisa makan, belanja, apa aja.
   - `voucherCodePrefix`: misal `STX-KB`.
3. **Edit `index.html`**: ganti nama di `<title>` dan `og:title`.
4. **Kunci** dengan kode baru: `node tools/lock.js lock <folder> <kode>`. Bagian `gate` (teks layar verifikasi) dan `courier` tetap terbaca publik, jadi jangan tulis kode di sana.
5. **Buat QR** dengan logo STX di tengah: `python3 tools/qr_logo.py https://sfrix.github.io/Gift-QR-Code/<nama-folder>/ qr/<nama-folder>.png` (tambah `--polos` untuk versi tanpa logo). Skrip ini otomatis menguji QR bisa dibaca.
6. **Uji** pakai checklist di PRD (`private/PRD.md`, buka dengan `unlock`).

## Trik uji coba

Tambahkan di belakang link:
- `?fast=1`: semua jeda dipercepat 20×.
- Kode tersimpan di HP setelah benar sekali. Untuk melihat layar verifikasi lagi, buka di jendela penyamaran (incognito).
- `?scene=chat` (atau `tracking`, `door`, `parcel`, `breathe`, `reveal`, `claim`, `closing`): langsung lompat ke adegan tertentu.

## Kode pintasan di teks

`{days}` hari telat · `{name}` nama penerima · `{short}` panggilan · `{sender}` pengirim · `{courier}` nama kurir · `{brand}` nama ekspedisi · `{destination}` tujuan
