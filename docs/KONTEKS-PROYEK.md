# Konteks Proyek "Paket Telat" (untuk sesi chat baru)

> **Cara pakai:** di chat baru, minta Claude: *"Baca `docs/KONTEKS-PROYEK.md` dan `docs/BIKIN-KADO-BARU.md` di repo Gift-QR-Code, lalu bantu gw bikin kado baru."*
> Dokumen ini sengaja **tanpa data pribadi** karena repo publik. Detail penerima diberikan langsung di chat, bukan ditulis di sini.

---

## 1. Ringkasan proyek

- **Apa:** website kado ulang tahun *susulan* (telat). Penerima scan **QR di kartu fisik**, mengikuti cerita interaktif, lalu memilih **voucher** (pijat/refleksi) dan mengklaimnya lewat WhatsApp.
- **Tema cerita:** parodi kurir **"STX Express (Super Telat eXpress)"**, kurirnya **"Pak Panda"** (maskot panda pakai topi STX). Paketnya telat karena pengirimnya "hilang/tersesat".
- **Hosting:** GitHub Pages, repo `SfriX/Gift-QR-Code` (publik). URL: `https://sfrix.github.io/Gift-QR-Code/<folder-penerima>/`.
- **Kado pertama selesai:** folder `jie-cucu-d948a7/` (isi terenkripsi).
- **Kado berikutnya:** masih ada 3 orang lagi. Rencananya refleksi/pijat juga.

## 2. Alur cerita (urutan adegan)

0. **Verifikasi penerima**: Pak Panda minta kode 4 angka (tanggal+bulan lahir penerima, format `DDMM`). Kodenya dipakai sebagai kunci enkripsi. Cukup sekali per HP.
1. **Lacak** – halaman tracking dengan stempel **TERLAMBAT** dan riwayat alasan telat yang lucu. Musik mulai di sini (butuh ketukan pertama).
2. **Pintu** – kurir mengetuk pintu.
3. **Chat** – chat dengan kurir, ada tombol pilihan balasan.
4. **Paket** – label "Buka dengan Tenang", lalu kupas selotip.
5. **Tarik napas 3×** – tiap napas memunculkan 1 pesan pribadi ("Selotip pertama/kedua/ketiga: …"). Musik berganti ke versi tenang.
6. **Hadiah** – ucapan + konfeti + jingle, lalu pilih voucher (yang direkomendasikan ditaruh paling atas dan disorot).
7. **Tiket voucher** – kode voucher + tombol kirim ke WhatsApp pengirim.
8. **Rating kurir** – bintang 1–4 dijawab bercanda, bintang 5 penutup.

## 3. Struktur teknis (singkat)

| Bagian | Isi |
|---|---|
| `engine/story.js`, `engine/story.css` | Mesin cerita bersama. **Jangan diubah per orang**; kalau diubah, berlaku untuk semua kado. |
| `<folder-penerima>/config.js` | Semua teks cerita. **Tidak di-commit** (ada di `.gitignore`). |
| `<folder-penerima>/config.enc.js` | Versi terenkripsi yang dimuat website. |
| `<folder-penerima>/private/*.enc` | Dokumen pribadi (PRD, riset) terenkripsi. |
| `templates/` | `config.example.js` + `index.html` bersih untuk kado baru. |
| `assets/panda/*.webp` | Pose panda: walk, sad, happy, face (dipotong dari gambar Gemini via `tools/cutout.py`). |
| `assets/music/*.mp3` | Musik orisinal: main, calm, birthday (dibuat via `tools/compose_music.py`). |
| `tools/lock.js` | Kunci/buka isi kado: `node tools/lock.js lock|unlock <folder> <kode>`. |
| `qr/` | Gambar QR tiap penerima (level H, logo STX di tengah; versi `-polos` tanpa logo). Dibuat dengan `tools/qr_logo.py`. |

Fitur yang sudah ada dan bisa diatur dari config:
- Placeholder teks: `{days}` `{name}` `{short}` `{sender}` `{brand}` `{courier}` `{destination}`.
- Voucher: `recommended`, `icon` (`lotus`/`foot`/`stones`), `color`/`colorLight`, `note`, `duration`.
- Override gambar panda (`art`) dan musik (`music`) per penerima.
- Uji coba: `?fast=1` (cepat), `?scene=<nama>` (lompat adegan), `?debug=1` (info musik).

## 4. Aturan yang WAJIB dijaga

1. **Privasi:**
   - **Jangan pernah** menulis nomor WhatsApp pengirim di file, commit, atau permintaan ke layanan luar. `sender.whatsapp` selalu `""`: tombol klaim membuka WhatsApp dan penerima memilih kontak sendiri.
   - Jangan tulis alamat lengkap penerima. Cukup nama kawasan/kota.
   - **Kode verifikasi jangan ditulis di repo mana pun.** Bagian `gate` dan `courier` di config tetap terbaca publik.
   - Commit hanya file `.enc`. Cek dengan `git ls-files` sebelum push.
2. **Branch:** kerja di branch `claude/...`. Pindahkan ke `main` **hanya setelah pengirim bilang "acc"**, lalu ingatkan dia mengubah *Settings → Pages → Branch* bila perlu.
3. **Link susah ditebak:** nama folder `nama-<6 karakter acak>`, ditambah `noindex` di HTML.

## 5. Gaya bahasa yang disukai pengirim

- **Sopan ke penerima** (yang lebih tua): pakai sapaan keluarga (Ko/Jie/Cece) dan "Saya", bukan "lu/gw".
- **Kurir** memanggil penerima "Kak <panggilan>".
- **Emoji sangat minimal.** Terlalu banyak emoji dianggap "AI slop". Emoji yang ditulis sendiri oleh pengirim di pesannya tetap dipakai apa adanya.
- **Hindari kalimat cringe/puitis berlebihan.** Lebih baik sederhana, hangat, dan lucu. Inside joke keluarga sangat dihargai, misalnya panda sebagai maskot.
- **Pesan selotip ditulis sendiri oleh pengirim.** Pakai teks persis dari dia (boleh dengan "wkwk"), hanya tambahkan prefiks "Selotip pertama/kedua/ketiga:".

## 6. Pelajaran teknis (biar nggak terulang)

- **Dark mode paksa (Samsung Internet/Chromium):** wajib ada `<meta name="color-scheme" content="light only">` + CSS `color-scheme: only light`. Gambar panda harus **raster (WebP)**, karena SVG inline ikut menggelap jadi abu-abu.
- **Musik:**
  - Pakai MP3 128k dengan loop mulus dan *limiter* (pembatas volume) di Web Audio.
  - Jangan pakai saturasi/tanh, karena suara jadi "pecah" di volume tinggi.
  - Jangan pakai drone sinus tinggi untuk napas (terdengar "ngilu").
  - Situs musik gratis diblokir proxy sesi cloud, jadi musik dibuat sendiri.
- **Stempel TERLAMBAT** bisa menutupi teks di layar kecil (iPhone SE). Sudah ada media query ≤390px.
- **Ikon SVG dengan variabel CSS:** pakai `style="fill:var(--vc)"`, bukan atribut `fill="var(--vc)"` (demi Safari).
- **GitHub Pages API diblokir proxy sesi cloud.** Aktivasi/ganti branch Pages dilakukan manual oleh pengirim.
- **Riset tempat pijat dari Gemini** sering tak bisa diverifikasi. Ingatkan pengirim untuk cek sendiri (jam buka, harga, hari berlaku).

## 7. Checklist kado baru

1. Kumpulkan dari pengirim:
   - Nama dan panggilan penerima, serta hubungannya dengan pengirim.
   - Tanggal ultah.
   - Kota/kawasan (tanpa alamat lengkap).
   - HP yang dipakai penerima (iPhone/Samsung? dark mode?).
   - Kesibukan penerima (bahan chat kurir) dan alasan telat versi lucu.
   - 3 pesan selotip.
   - 2–3 pilihan voucher beserta tempat, durasi, catatan hari berlaku, dan mana yang direkomendasikan.
   - Masa berlaku voucher.
   - Kode verifikasi yang dipakai.
2. Buat folder `nama-<acak>`. Salin `templates/index.html` dan `templates/config.example.js` (sebagai `config.js`), lalu isi.
3. Uji di HP emulasi (`?fast=1`, cek semua adegan, cek dark mode).
4. `node tools/lock.js lock <folder> <kode>`, lalu pastikan hanya `.enc` yang ikut commit.
5. Buat QR dengan `tools/qr_logo.py` (level H, logo STX di tengah, otomatis diuji bisa di-scan).
6. Push ke branch kerja → pengirim review → "acc" → merge ke `main`.

## 8. Status per 23 Des 2026

- **Kado pertama (folder `jie-cucu-d948a7/`) sudah di-acc dan di-merge ke `main`.** GitHub Pages memakai branch `main`.
- **Kado berikutnya: koko sepupu pengirim (voucher refleksi).** Tema dan konteks personalnya akan diceritakan pengirim di chat baru.
  - Langkah chat baru: baca dokumen ini, dengarkan cerita pengirim, ajukan pertanyaan dari checklist bagian 7 yang belum terjawab, usulkan opsi tema/variasi cerita, lalu eksekusi.
  - Kerjakan di branch `claude/...` sendiri. Merge ke `main` hanya setelah pengirim bilang "acc".
  - Setelah selesai, perbarui bagian ini (status kado Koko) **tanpa data pribadi**.

## 9. Cara mengirim link tanpa terkesan scam

Modus penipuan "kurir paket" lewat WhatsApp marak di Indonesia (file APK, minta OTP, minta data). Kalau link kado dikirim dari nomor asing dengan gaya kurir, penerima bisa curiga, memblokir, atau melaporkan nomornya. Prinsip yang disepakati:

- **Kartu fisik dengan QR** adalah cara paling aman. Kalau lewat WA, sertakan **petunjuk yang hanya keluarga tahu**: sapaan keluarga (Ko/Jie), nama anak, inside joke, dan gaya ketik khas pengirim ("wkwk").
- **Jangan pernah** kirim file (APK/PDF), link pendek (bit.ly), atau permintaan transfer/OTP. Pakai link `github.io` utuh.
- Jelaskan bahwa kode verifikasi **hanya dicek di HP penerima** dan tidak dikirim ke mana pun.
- **Konfirmasi lewat jalur kedua:** beberapa menit kemudian, pengirim menyapa dari nomor pribadinya ("udah terima paket dari STX belum? wkwk").
- Kalau memakai nomor bisnis, pastikan nama profilnya tidak bertentangan dengan cerita. Lebih bagus lagi kalau bisnis itu dikenal penerima sebagai milik pengirim.
