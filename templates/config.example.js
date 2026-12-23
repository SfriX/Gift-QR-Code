/*
 * CONTOH ISI CERITA (TEMPLATE) — salin ke <folder-penerima>/config.js lalu ganti semua yang berhuruf KAPITAL
 * Semua teks yang tampil di website ada di file ini. Silakan edit bebas.
 *
 * Kode pintasan yang otomatis diganti saat tampil:
 *   {days}        jumlah hari telat (dihitung otomatis dari tanggal ultah sampai hari dibuka)
 *   {name}        nama lengkap penerima      {short}  panggilan yang dipakai kurir
 *   {sender}      nama pengirim              {courier} nama kurir
 *   {brand}       nama ekspedisi             {destination} tujuan
 */
window.GIFT = {
  // short = panggilan dari kurir ("Kak <short>"). Sapaan keluarga (Ko/Jie/Cece) dipakai di ucapan pengirim saja.
  recipient: { name: "NAMA PENERIMA", short: "PANGGILAN" },

  // whatsapp SENGAJA dikosongkan demi privasi: repo ini publik, jadi nomor apa pun yang
  // ditulis di sini bisa dibaca orang. Dengan dikosongkan, tombol klaim membuka WhatsApp
  // dan penerima memilih kontak pengirim sendiri dari HP-nya.
  sender: { name: "NAMA PENGIRIM", whatsapp: "" },

  birthday: "2026-01-31", // format TAHUN-BULAN-TANGGAL
  destination: "KOTA/KAWASAN", // sengaja tanpa alamat lengkap demi privasi

  courier: { brand: "STX Express", tagline: "Super Telat eXpress", name: "Pak Panda" },

  // Layar verifikasi sebelum cerita. Bagian "gate" & "courier" TIDAK dienkripsi
  // (harus tampil sebelum kode benar), jadi jangan tulis kodenya di sini.
  gate: {
    digits: 4,
    eyebrow: "Verifikasi penerima",
    title: "Kode Verifikasi Paket",
    bubble: "Halo, Kak! Saya {courier} dari {brand}. Sebelum paket diserahkan, mohon masukkan tanggal dan bulan lahir Kakak dulu ya.",
    hint: "Format: 2 angka tanggal + 2 angka bulan. Contoh: 17 Agustus → 1708",
    button: "Verifikasi",
    wrong: [
      "Kodenya belum cocok, Kak. Coba sekali lagi ya.",
      "Masih belum cocok… Saya nggak berani kasih paketnya ke orang lain, Kak.",
      "Coba cek lagi: tanggal lahir dulu, baru bulan lahir Kakak."
    ],
    ok: "Terverifikasi. Paketnya saya serahkan ya, Kak."
  },

  intro: {
    title: "Ada paket untuk {name}",
    subtitle: "Status: dalam perjalanan. Agak lama, sih."
  },

  resi: "STX0000XX2026",
  tracking: [
    { date: "2026-01-31", text: "Hari H. Paket seharusnya tiba hari ini." },
    { date: "2026-02-01", text: "ALASAN TELAT VERSI LUCU #1 (boleh pakai {sender})." },
    { date: "2026-02-10", text: "ALASAN TELAT VERSI LUCU #2." },
    { date: "2026-03-01", text: "Pengirim ditemukan. Paket akhirnya dikemas." }
  ],
  trackingToday: "Kurir {courier} menuju lokasi: {destination}",

  door: {
    caption: "Kurir sedang mengetuk pintu…",
    calls: ["Pakeeet!", "Permisi, Kak {short}! Paket!"],
    after: "Kok sepi ya… Saya chat saja deh."
  },

  // Naskah chat. { k: "..." } = pesan kurir.
  // { ask: [...] } = tombol balasan yang bisa dipilih; "me" = teks balasan, "k" = jawaban kurir.
  chat: [
    { k: "Permisi, Kak {short}. Saya {courier} dari {brand}." },
    { k: "Saya sudah di depan rumah, tapi kok sepi ya, Kak? Dari tadi sudah ketok-ketok." },
    { k: "Ada paket atas nama Kakak." },
    {
      ask: [
        { me: "Dari siapa, Pak?", k: ["Dari {sender}, Kak. Katanya HUBUNGAN PENGIRIM DENGAN PENERIMA."] },
        { me: "PILIHAN BALASAN KEDUA", k: ["JAWABAN KURIR."] }
      ]
    },
    { k: "Sebelumnya saya mau minta maaf dulu, Kak 🙏" },
    { k: "Paketnya telat {days} hari." },
    { k: "ALASAN TELAT (versi cerita)." },
    { k: "Tapi kata {sender}, KENAPA PENERIMA PANTAS DIMANJA (kesibukan, pekerjaan, keluarga)." },
    { k: "Makanya isi paket ini spesial. Ada catatan khusus di labelnya." },
    { ask: [{ me: "Apa catatannya, Pak?" }] },
    { k: "Katanya paket ini jangan dibuka buru-buru. Bukanya pelan-pelan, sambil tarik napas." },
    { k: "Paketnya saya taruh di depan pintu ya, Kak. Selamat menikmati." }
  ],
  chatEnd: "Ambil paket di depan pintu",

  label: {
    contents: "Waktu Istirahat (mudah pecah, jangan dibanting)",
    note: "Jangan dibuka buru-buru. Tarik napas dulu. Hari ini giliran {short} yang dimanja."
  },

  // Satu pesan muncul setiap selesai satu tarikan napas (idealnya 3).
  breaths: [
    "Selotip pertama: PERMINTAAN MAAF (boleh pakai {days}).",
    "Selotip kedua: TERIMA KASIH / KENANGAN.",
    "Selotip ketiga: PESAN PENUTUP YANG LUCU/HANGAT."
  ],

  reveal: {
    title: "Selamat Ulang Tahun, {name}",
    subtitle: "Telat {days} hari, tapi tulus.",
    // Foto opsional (maks. 4). Taruh file di folder foto/, lalu tulis seperti contoh:
    // { src: "foto/1.jpg", caption: "KETERANGAN" },
    photos: [],
    wishes: [
      "Semoga {name} selalu sehat dan makin bahagia. DOA KHUSUS (pekerjaan, keluarga).",
      "Semoga juga lebih sering punya waktu untuk diri sendiri. Karena itu, isi paket ini adalah…"
    ],
    signoff: "— {sender}"
  },

  voucherIntro: {
    title: "Voucher Me-Time",
    subtitle: "Pilih satu yang paling dibutuhkan. Tinggal datang, rebahan, dan dimanja."
  },

  // recommended: true = ditaruh paling atas dan disorot.
  // icon: "lotus" | "foot" | "stones" · color/colorLight: warna kartu · note: keterangan tambahan.
  recommendBadge: "Paling direkomendasikan",
  recommendNote: "Sekadar info: yang paling direkomendasikan adalah {rec}, karena ALASAN.",
  voucherCodePrefix: "STX-XX",
  vouchers: [
    { id: "satu", code: "SATU", recommended: true, icon: "lotus", color: "#f26b2a", colorLight: "#ffe3d1",
      note: "KETERANGAN (mis. Berlaku Senin–Jumat), boleh dihapus",
      title: "NAMA LAYANAN", place: "NAMA TEMPAT, LOKASI",
      desc: "ALASAN MEMILIH TEMPAT INI.", duration: "90 menit" },
    { id: "dua", code: "DUA", icon: "foot", color: "#16998a", colorLight: "#d6f2ed",
      title: "NAMA LAYANAN", place: "NAMA TEMPAT, LOKASI", desc: "DESKRIPSI.", duration: "60 menit" },
    { id: "tiga", code: "TIGA", icon: "stones", color: "#7a5bd3", colorLight: "#ebe4ff",
      title: "NAMA LAYANAN", place: "NAMA TEMPAT, LOKASI", desc: "DESKRIPSI.", duration: "60 menit" }
  ],

  claim: {
    validUntil: "TANGGAL BERLAKU",
    button: "Kirim pilihan ke {sender} via WhatsApp",
    waText: "{sender}, paket dari STX Express sudah sampai.\nPilihan voucher: {voucher}\nKode: {code}",
    note: "Setelah tombol ditekan, pilih kontak {sender} di WhatsApp. Simpan juga screenshot voucher ini."
  },

  closing: {
    ask: "Kasih bintang buat {courier} dong, Kak, biar nggak dipecat.",
    lowStar: "Bintang {n}, Kak? Jarinya kepeleset ya? Coba sekali lagi.",
    fiveStar: "Terima kasih, Kak. Selamat ulang tahun dari kami di {brand}, dan tentunya dari {sender}."
  }
};
