/*
 * Mesin cerita "Paket Telat" — template kado ulang tahun susulan.
 * Semua isi cerita (nama, naskah chat, ucapan, voucher) ada di config.js
 * masing-masing penerima. File ini cukup ditulis sekali dan dipakai ulang.
 */
(function () {
  "use strict";

  function run(C) {
  var app = document.getElementById("app");
  if (!C || !app) return;

  var params = new URLSearchParams(location.search);
  var SPEED = params.has("fast") ? 0.05 : 1; // ?fast=1 hanya untuk uji coba
  var KEY = "gift:" + location.pathname + (C.id ? ":" + C.id : ""); // id: kado couple, 1 link untuk 2 orang
  var PAIR = C.pair || null; // kado couple: tiket dibelah dua + easter egg (lihat docs/BIKIN-KADO-BARU.md)
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- utilitas ---------- */

  var store = {
    get: function () {
      try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
    },
    set: function (patch) {
      var s = Object.assign(store.get(), patch);
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* mode privat */ }
      return s;
    }
  };

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms * SPEED); }); }

  function daysLate() {
    var p = C.birthday.split("-").map(Number);
    var b = new Date(p[0], p[1] - 1, p[2]);
    var n = new Date();
    var t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.max(0, Math.round((t - b) / 86400000));
  }
  var DAYS = daysLate();

  function fmt(s, extra) {
    var map = Object.assign({
      days: DAYS,
      name: C.recipient.name,
      short: C.recipient.short,
      sender: C.sender.name,
      brand: C.courier.brand,
      courier: C.courier.name,
      destination: C.destination
    }, extra || {});
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in map ? map[k] : m; });
  }

  function dfmt(iso) {
    var p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function clock() {
    var d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v; // hanya untuk SVG bawaan file ini
      else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    });
    var kids = Array.prototype.slice.call(arguments, 2);
    (function add(list) {
      list.forEach(function (kid) {
        if (kid == null || kid === false) return;
        if (Array.isArray(kid)) return add(kid);
        e.append(kid.nodeType ? kid : document.createTextNode(kid));
      });
    })(kids);
    return e;
  }

  /* ---------- suara ---------- */
  // Efek suara dibuat langsung oleh browser. Musik latar = file MP3 orisinal di assets/music
  // (lihat tools/compose_music.py), diputar lewat Web Audio supaya loop mulus dan bisa crossfade.

  var MUSIC = Object.assign({
    main: { src: "../assets/music/main.mp3", loop: 38.4, level: 0.4 },
    calm: { src: "../assets/music/calm.mp3", loop: 30, level: 0.5 },
    birthday: { src: "../assets/music/birthday.mp3", level: 0.7 }
  }, C.music || {});

  var sfx = {
    ctx: null,
    out: null,
    muted: !!store.get().muted,
    resume: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.out = this.ctx.createGain();
        this.out.gain.value = this.muted ? 0 : 1;
        // limiter: mencegah suara "pecah" saat musik + efek suara berbunyi bersamaan
        var lim = this.ctx.createDynamicsCompressor();
        lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 20;
        lim.attack.value = 0.003; lim.release.value = 0.25;
        this.out.connect(lim);
        lim.connect(this.ctx.destination);
        music.decodeAll();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    },
    tone: function (freq, dur, type, vol, when) {
      if (this.muted || !this.ctx) return;
      var t = this.ctx.currentTime + (when || 0);
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.out);
      o.start(t); o.stop(t + dur + 0.05);
    },
    ting: function () { this.tone(988, 0.3, "sine", 0.07); this.tone(1319, 0.25, "sine", 0.03, 0.05); },
    pop: function () { this.tone(520, 0.12, "triangle", 0.08); },
    knock: function () {
      var self = this;
      [0, 0.17, 0.34].forEach(function (w) { self.tone(150, 0.1, "square", 0.06, w); self.tone(85, 0.14, "sine", 0.3, w); });
    },
    thud: function () { this.tone(70, 0.3, "sine", 0.35); this.tone(140, 0.12, "square", 0.04); },
    chime: function () {
      var self = this;
      [523, 659, 784, 1046].forEach(function (f, i) { self.tone(f, 0.7, "sine", 0.06, i * 0.12); });
    },
    toggle: function () {
      this.muted = !this.muted;
      store.set({ muted: this.muted });
      this.resume();
      if (this.ctx) {
        var t = this.ctx.currentTime;
        this.out.gain.cancelScheduledValues(t);
        this.out.gain.setTargetAtTime(this.muted ? 0 : 1, t, 0.15);
      }
      if (!this.muted) this.pop();
      return this.muted;
    }
  };

  var music = {
    raw: {},       // file mentah (diunduh sejak halaman dibuka)
    buf: {},       // hasil decode
    lead: {},      // jeda hening di awal file MP3 (beda-beda per browser)
    now: null,     // { name, src, gain }
    want: null,
    fetchAll: function () {
      Object.keys(MUSIC).forEach(function (k) {
        if (!MUSIC[k] || !MUSIC[k].src) return;
        music.raw[k] = fetch(MUSIC[k].src).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; });
      });
    },
    decodeAll: function () {
      Object.keys(this.raw).forEach(function (k) {
        music.raw[k].then(function (ab) {
          if (!ab) return;
          return new Promise(function (res, rej) { sfx.ctx.decodeAudioData(ab, res, rej); }).then(function (b) {
            music.buf[k] = b;
            var d = b.getChannelData(0), i = 0, max = Math.min(d.length, 8192);
            while (i < max && Math.abs(d[i]) < 1e-4) i++;
            music.lead[k] = i < max ? i / b.sampleRate : 0;
            if (music.want === k && (!music.now || music.now.name !== k)) music.play(k);
          });
        }).catch(function () { /* musik opsional: cerita tetap jalan tanpa musik */ });
      });
    },
    play: function (name, fade) {
      this.want = name;
      var cfg = MUSIC[name], b = this.buf[name], ctx = sfx.ctx;
      if (!ctx || !cfg || !b) return; // diputar otomatis begitu selesai di-decode
      if (this.now && this.now.name === name) return;
      fade = fade == null ? 2 : fade;
      var t = ctx.currentTime;
      this.stop(fade);
      var src = ctx.createBufferSource();
      var g = ctx.createGain();
      src.buffer = b;
      src.loop = true;
      var lead = this.lead[name] || 0;
      src.loopStart = lead;
      src.loopEnd = cfg.loop ? Math.min(b.duration, lead + cfg.loop) : b.duration;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(cfg.level, t + Math.max(0.05, fade));
      src.connect(g); g.connect(sfx.out);
      src.start(t, lead);
      this.now = { name: name, src: src, gain: g };
    },
    stop: function (fade) {
      if (!this.now || !sfx.ctx) return;
      var n = this.now, t = sfx.ctx.currentTime;
      this.now = null;
      n.gain.gain.cancelScheduledValues(t);
      n.gain.gain.setValueAtTime(Math.max(n.gain.gain.value, 0.0001), t);
      n.gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, fade || 1));
      n.src.stop(t + Math.max(0.05, fade || 1) + 0.1);
    },
    jingle: function () {
      var b = this.buf.birthday, ctx = sfx.ctx;
      if (!b || !ctx) return;
      var t = ctx.currentTime, dur = b.duration;
      if (this.now) { // musik latar dikecilkan selama lagu ulang tahun
        var g = this.now.gain.gain, lvl = MUSIC[this.now.name].level;
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(g.value, 0.0001), t);
        g.linearRampToValueAtTime(lvl * 0.15, t + 0.6);
        g.setValueAtTime(lvl * 0.15, t + dur - 2);
        g.linearRampToValueAtTime(lvl, t + dur + 1);
      }
      var src = ctx.createBufferSource(), jg = ctx.createGain();
      src.buffer = b;
      jg.gain.value = MUSIC.birthday.level;
      src.connect(jg); jg.connect(sfx.out);
      src.start(t + 0.3, this.lead.birthday || 0);
    }
  };
  music.fetchAll();
  if (params.has("debug")) window.__music = music; // hanya untuk uji coba

  document.addEventListener("visibilitychange", function () {
    if (!sfx.ctx) return;
    if (document.hidden) sfx.ctx.suspend(); else sfx.ctx.resume();
  });

  /* ---------- gambar (SVG) ---------- */

  // Ilustrasi kurir (WebP transparan di assets/panda). Bisa diganti per penerima lewat C.art.
  var ART = Object.assign({
    walk: "../assets/panda/walk.webp",
    sad: "../assets/panda/sad.webp",
    happy: "../assets/panda/happy.webp",
    face: "../assets/panda/face.webp"
  }, C.art || {});
  function img(src) { return '<img class="art" alt="" draggable="false" decoding="async" src="' + src + '">'; }
  // muat lebih awal supaya pergantian pose tidak berkedip
  Object.keys(ART).forEach(function (k) { new Image().src = ART[k]; });

  var SVG = {
    parcel:
      '<svg viewBox="0 0 200 190" class="parcel-svg" aria-hidden="true">' +
      '<ellipse cx="100" cy="178" rx="80" ry="8" fill="rgba(0,0,0,.12)"/>' +
      '<g class="glow"><circle cx="100" cy="60" r="44" fill="#ffd56b" opacity=".55"/>' +
      '<path d="M100 8 L105 28 L100 22 L95 28 Z M60 30 L72 44 M140 30 L128 44" stroke="#ffc145" stroke-width="4" stroke-linecap="round" fill="#ffc145"/></g>' +
      '<rect x="30" y="76" width="140" height="96" rx="6" fill="#c98b55"/>' +
      '<rect x="30" y="76" width="140" height="12" fill="#b37a47"/>' +
      '<rect x="118" y="132" width="42" height="28" rx="3" fill="#fff"/>' +
      '<rect x="118" y="132" width="42" height="7" rx="2" fill="#f26b2a"/>' +
      '<path d="M123 146 H155 M123 152 H146" stroke="#c9b9ad" stroke-width="2.5"/>' +
      '<rect class="tape t2" x="34" y="96" width="46" height="13" rx="2" fill="#f3d9a8" transform="rotate(-28 57 102)"/>' +
      '<rect class="tape t3" x="120" y="96" width="46" height="13" rx="2" fill="#f3d9a8" transform="rotate(28 143 102)"/>' +
      '<g class="lid"><rect x="22" y="56" width="156" height="28" rx="6" fill="#d9a06a"/>' +
      '<rect x="22" y="78" width="156" height="6" fill="#c08953"/></g>' +
      '<rect class="tape t1" x="90" y="56" width="20" height="116" fill="#f3d9a8"/>' +
      '</svg>',
    house:
      '<svg viewBox="0 0 220 210" aria-hidden="true">' +
      '<path d="M10 92 L110 18 L210 92 Z" fill="#b5523b"/>' +
      '<path d="M10 92 L110 18 L210 92" stroke="#8f3f2d" stroke-width="6" fill="none" stroke-linejoin="round"/>' +
      '<rect x="24" y="88" width="172" height="112" fill="#fbe3c8"/>' +
      '<rect x="40" y="110" width="44" height="40" rx="4" fill="#9fd3e6" stroke="#fff" stroke-width="5"/>' +
      '<path d="M62 110 V150 M40 130 H84" stroke="#fff" stroke-width="4"/>' +
      '<g class="door"><rect x="112" y="112" width="58" height="88" rx="5" fill="#7a4b2a"/>' +
      '<rect x="120" y="122" width="42" height="30" rx="3" fill="#8d5a35"/>' +
      '<rect x="120" y="160" width="42" height="30" rx="3" fill="#8d5a35"/>' +
      '<circle cx="160" cy="160" r="4" fill="#ffc145"/></g>' +
      '<rect x="104" y="198" width="74" height="8" rx="3" fill="#e3b66b"/>' +
      '<rect x="30" y="172" width="22" height="28" rx="4" fill="#d9541a"/>' +
      '<circle cx="34" cy="166" r="9" fill="#5fae6b"/><circle cx="46" cy="162" r="10" fill="#3e9b5f"/><circle cx="41" cy="154" r="8" fill="#5fae6b"/>' +
      '</svg>',
    walk: img(ART.walk),
    happy: img(ART.happy),
    courierSad: img(ART.sad),
    avatar: img(ART.face),
    soundOn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  /* ---------- kerangka layar ---------- */

  var STEPS = ["Lacak", "Pintu", "Chat", "Paket", "Hadiah", "Rating"];
  var token = 0;

  var muteBtn = h("button", {
    class: "mute", "aria-label": "Suara", html: sfx.muted ? SVG.soundOff : SVG.soundOn, onclick: function () {
      muteBtn.innerHTML = sfx.toggle() ? SVG.soundOff : SVG.soundOn;
    }
  });

  var progress = h("ol", { class: "progress" }, STEPS.map(function (s, i) {
    return h("li", null, h("span", { class: "p-num" }, String(i + 1)), h("span", { class: "p-lbl" }, s));
  }));

  var stage = h("main", { class: "stage" });

  app.append(
    h("header", { class: "top" },
      h("div", { class: "brand" },
        h("span", { class: "brand-logo", html: SVG.avatar }),
        h("span", { class: "brand-text" }, h("b", null, C.courier.brand), h("small", null, C.courier.tagline))),
      muteBtn),
    progress,
    stage
  );

  function scene(step, cls) {
    token++;
    stage.innerHTML = "";
    Array.prototype.forEach.call(progress.children, function (li, i) {
      li.className = i < step ? "done" : i === step ? "active" : "";
    });
    progress.classList.toggle("hidden", step < 0);
    var s = h("section", { class: "scene " + (cls || "") });
    stage.append(s);
    stage.scrollTop = 0;
    return s;
  }

  function aliveFn() { var my = token; return function () { return my === token; }; }

  function sheet(title, body, actions, extra) {
    var ov = h("div", { class: "sheet-ov" });
    var box = h("div", { class: "sheet", role: "dialog", "aria-modal": "true" },
      h("h3", null, title),
      body ? h("p", { class: "muted" }, body) : null,
      extra || null,
      h("div", { class: "sheet-actions" }, actions.map(function (a) {
        return h("button", { class: "btn " + (a.cls || "soft"), onclick: function () { ov.remove(); if (a.on) a.on(); } }, a.label);
      })));
    ov.addEventListener("click", function (e) { if (e.target === ov) ov.remove(); });
    ov.append(box);
    document.body.append(ov);
  }

  function confetti(n) {
    if (reduceMotion) return;
    var cv = h("canvas", { class: "confetti", "aria-hidden": "true" });
    document.body.append(cv);
    var ctx = cv.getContext("2d");
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
    var colors = ["#f26b2a", "#ffc145", "#2ec4b6", "#ff6b9a", "#7b61ff", "#5fae6b"];
    var ps = [];
    for (var i = 0; i < (n || 160); i++) {
      ps.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.4, y: H * 0.38,
        vx: (Math.random() - 0.5) * 15 * dpr, vy: (-Math.random() * 17 - 6) * dpr,
        s: (Math.random() * 6 + 5) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
        c: colors[i % colors.length]
      });
    }
    var t0 = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p) {
        p.vy += 0.42 * dpr; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      });
      if (t - t0 < 4200) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /* ---------- adegan 0: pembuka ---------- */

  function intro() {
    var s = scene(-1, "intro center");
    var st = store.get();
    s.append(h("div", null,
      h("div", { class: "intro-art float", html: SVG.parcel }),
      h("p", { class: "eyebrow" }, "Notifikasi pengiriman"),
      h("h1", null, fmt(C.intro.title)),
      h("p", { class: "muted" }, fmt(C.intro.subtitle)),
      h("button", { class: "btn primary", onclick: function () { sfx.resume(); music.play("main", 1.5); sfx.pop(); tracking(); } }, "Lacak Paket"),
      st.choice ? h("button", { class: "btn ghost", onclick: function () { sfx.resume(); music.play("main", 1.5); claim(st.choice); } }, "Langsung ke voucher saya") : null,
      h("p", { class: "hint" }, "Nyalakan suara HP untuk pengalaman terbaik"),
      PAIR ? h("button", { class: "linkish", onclick: switchRecipient }, fmt("Bukan {short}? Ganti penerima")) : null
    ));
  }

  // kado couple: dua orang bisa bergantian memakai HP yang sama
  function switchRecipient() {
    try { localStorage.removeItem(CODE_KEY); } catch (e) { /* mode privat */ }
    location.reload();
  }

  /* ---------- adegan 1: lacak paket ---------- */

  async function tracking() {
    var s = scene(0, "tracking");
    var alive = aliveFn();
    var events = C.tracking.concat([{ date: null, text: C.trackingToday }]);
    var list = h("ol", { class: "timeline" });
    var card = h("div", { class: "card track-card" },
      h("dl", { class: "meta" },
        h("dt", null, "No. Resi"), h("dd", null, C.resi),
        h("dt", null, "Penerima"), h("dd", null, C.recipient.name),
        h("dt", null, "Tujuan"), h("dd", null, C.destination),
        h("dt", null, "Estimasi tiba"), h("dd", null, dfmt(C.birthday))),
      list);
    s.append(h("p", { class: "eyebrow" }, "Lacak paket"), h("h2", null, "Status Paket"), card);

    for (var i = 0; i < events.length; i++) {
      await sleep(i === 0 ? 400 : 950);
      if (!alive()) return;
      var ev = events[i];
      list.append(h("li", { class: i === events.length - 1 ? "now" : "" },
        h("span", { class: "tl-date" }, ev.date ? dfmt(ev.date) : "Hari ini, " + clock()),
        h("span", { class: "tl-text" }, fmt(ev.text))));
      sfx.pop();
    }
    await sleep(700);
    if (!alive()) return;
    card.append(h("div", { class: "stamp" }, "TERLAMBAT", h("small", null, DAYS + " HARI")));
    sfx.thud();
    if (navigator.vibrate) navigator.vibrate(60);
    await sleep(1000);
    if (!alive()) return;
    s.append(h("button", { class: "btn primary", onclick: door }, "Lanjut"));
  }

  /* ---------- adegan 2: kurir di depan pintu ---------- */

  async function door() {
    scene(1, "door");
    var alive = aliveFn();
    var s = stage.firstChild;
    var knock = h("div", { class: "speech knock-b" }, "TOK TOK TOK");
    var talk = h("div", { class: "speech talk-b" }, "");
    var yard = h("div", { class: "yard" },
      h("div", { class: "house", html: SVG.house }),
      h("div", { class: "courier", html: SVG.walk }),
      knock, talk);
    var caption = h("p", { class: "muted center" }, fmt(C.door.caption));
    s.append(h("p", { class: "eyebrow" }, "Kurir tiba di lokasi"), yard, caption);

    await sleep(300); if (!alive()) return;
    yard.classList.add("arrive");
    await sleep(1900);

    for (var i = 0; i < C.door.calls.length; i++) {
      if (!alive()) return;
      knock.classList.add("show"); yard.classList.add("knock"); sfx.knock();
      await sleep(900);
      talk.textContent = fmt(C.door.calls[i]); talk.classList.add("show");
      await sleep(1500);
      knock.classList.remove("show"); yard.classList.remove("knock"); talk.classList.remove("show");
      await sleep(400);
    }
    if (!alive()) return;
    talk.textContent = "…"; talk.classList.add("show");
    yard.querySelector(".courier").innerHTML = SVG.courierSad;
    await sleep(1600); if (!alive()) return;
    talk.textContent = fmt(C.door.after);
    await sleep(2000); if (!alive()) return;

    caption.remove();
    sfx.ting();
    if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
    s.append(
      h("button", { class: "notif", onclick: chat },
        h("span", { class: "avatar", html: SVG.avatar }),
        h("span", { class: "n-body" },
          h("b", null, C.courier.name + " · " + C.courier.brand),
          h("span", null, fmt(C.chat[0].k))),
        h("small", null, "sekarang")),
      h("p", { class: "hint" }, "Ketuk notifikasinya")
    );
  }

  /* ---------- adegan 3: chat dengan kurir ---------- */

  async function chat() {
    scene(2, "chat");
    var alive = aliveFn();
    var s = stage.firstChild;
    var status = h("small", { class: "status" }, "online");
    var log = h("div", { class: "chat-log", "aria-live": "polite" },
      h("div", { class: "day" }, "Hari ini"));
    var dock = h("div", { class: "chat-dock" });
    s.append(
      h("div", { class: "chat-head" },
        h("span", { class: "avatar", html: SVG.avatar }),
        h("span", null, h("b", null, C.courier.name + " · " + C.courier.brand), status)),
      log, dock);

    function scroll() { log.scrollTop = log.scrollHeight; }

    async function kurir(text) {
      var t = fmt(text);
      status.textContent = "sedang mengetik…";
      var typing = h("div", { class: "bubble them typing" }, h("i"), h("i"), h("i"));
      log.append(typing); scroll();
      await sleep(Math.min(1900, 650 + t.length * 22));
      typing.remove();
      if (!alive()) return;
      log.append(h("div", { class: "bubble them" }, t, h("span", { class: "time" }, clock())));
      status.textContent = "online";
      sfx.ting(); scroll();
      await sleep(380);
    }

    function me(text) {
      log.append(h("div", { class: "bubble me" }, fmt(text), h("span", { class: "time" }, clock() + " ✓✓")));
      sfx.pop(); scroll();
    }

    function ask(options) {
      return new Promise(function (res) {
        dock.innerHTML = "";
        options.forEach(function (o) {
          dock.append(h("button", { class: "chip", onclick: function () { dock.innerHTML = ""; res(o); } }, fmt(o.me)));
        });
        scroll();
      });
    }

    await sleep(400);
    for (var i = 0; i < C.chat.length; i++) {
      if (!alive()) return;
      var step = C.chat[i];
      if (step.k) await kurir(step.k);
      else if (step.ask) {
        var o = await ask(step.ask);
        if (!alive()) return;
        me(o.me);
        await sleep(450);
        var replies = [].concat(o.k || []);
        for (var j = 0; j < replies.length; j++) { if (!alive()) return; await kurir(replies[j]); }
      }
    }
    if (!alive()) return;
    dock.append(h("button", { class: "btn primary", onclick: parcel }, fmt(C.chatEnd)));
    scroll();
  }

  /* ---------- adegan 4: serah terima paket ---------- */

  function parcel() {
    var s = scene(3, "parcel center");
    sfx.thud();
    s.append(
      h("p", { class: "eyebrow" }, "Paket diterima"),
      h("div", { class: "parcel-art drop", html: SVG.parcel }),
      h("div", { class: "label" },
        h("div", { class: "label-head" }, "PENANGANAN KHUSUS"),
        h("dl", { class: "meta" },
          h("dt", null, "Untuk"), h("dd", null, C.recipient.name),
          h("dt", null, "Dari"), h("dd", null, C.sender.name),
          h("dt", null, "Isi"), h("dd", null, fmt(C.label.contents))),
        h("p", { class: "label-note" }, fmt(C.label.note))),
      h("button", { class: "btn primary", onclick: breathe }, "Buka pelan-pelan")
    );
  }

  /* ---------- adegan 5: buka paket sambil bernapas ---------- */

  async function breathe() {
    scene(3, "breathe center");
    var alive = aliveFn();
    var s = stage.firstChild;
    music.play("calm", 3);
    var orb = h("div", { class: "orb" }, h("div", { class: "orb-ring" }), h("div", { class: "orb-parcel", html: SVG.parcel }));
    var cue = h("p", { class: "cue" }, "Duduk yang nyaman dulu ya…");
    var count = h("p", { class: "muted small" }, "");
    var area = h("div", { class: "msg-area" });
    s.append(h("p", { class: "eyebrow" }, "Buka dengan tenang"), orb, cue, count, area);
    var tapes = orb.querySelectorAll(".tape");
    var total = C.breaths.length;

    await sleep(2200);
    for (var i = 0; i < total; i++) {
      if (!alive()) return;
      count.textContent = "Napas " + (i + 1) + " dari " + total;
      cue.textContent = "Tarik napas…";
      orb.className = "orb inhale";
      await sleep(4000); if (!alive()) return;
      cue.textContent = "Tahan sebentar…";
      await sleep(1500); if (!alive()) return;
      cue.textContent = "Hembuskan pelan-pelan…";
      orb.className = "orb exhale";
      await sleep(5000); if (!alive()) return;

      if (tapes[i]) tapes[i].classList.add("peeled");
      sfx.pop();
      cue.textContent = "Selotip ke-" + (i + 1) + " terbuka";
      var last = i === total - 1;
      await new Promise(function (res) {
        area.append(h("div", { class: "msg-card" },
          h("p", null, fmt(C.breaths[i])),
          h("small", null, "— " + C.sender.name),
          h("button", { class: "btn " + (last ? "primary" : "soft"), onclick: res }, last ? "Buka paketnya" : "Lanjut tarik napas")));
      });
      area.innerHTML = "";
    }
    music.play("main", 2.5);
    if (alive()) reveal(true);
  }

  /* ---------- adegan 6: isi paket + pilih voucher ---------- */

  var VICON = {
    lotus: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M32 47C24 47 11 44 5 34c11-3 21 2 27 13z" style="fill:var(--vc)" opacity=".45"/>' +
      '<path d="M32 47c8 0 21-3 27-13-11-3-21 2-27 13z" style="fill:var(--vc)" opacity=".45"/>' +
      '<path d="M32 47C22 44 14 35 13 24c11 1 18 10 19 23z" style="fill:var(--vc)" opacity=".75"/>' +
      '<path d="M32 47c10-3 18-12 19-23-11 1-18 10-19 23z" style="fill:var(--vc)" opacity=".75"/>' +
      '<path d="M32 13c7 9 8 24 0 34-8-10-7-25 0-34z" style="fill:var(--vc)"/>' +
      '<path d="M12 54q20 6 40 0" style="stroke:var(--vc)" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/></svg>',
    foot: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M29 59c-9 0-12-11-10-22 2-10 2-16 8-18 8-2 13 6 13 14 0 10 2 18-2 23-2 2-5 3-9 3z" style="fill:var(--vc)"/>' +
      '<circle cx="23.5" cy="12" r="4.6" style="fill:var(--vc)"/><circle cx="31" cy="8.5" r="3.7" style="fill:var(--vc)"/>' +
      '<circle cx="37.5" cy="9.5" r="3.2" style="fill:var(--vc)"/><circle cx="43" cy="12.5" r="2.8" style="fill:var(--vc)"/>' +
      '<circle cx="47" cy="17" r="2.4" style="fill:var(--vc)"/>' +
      '<circle cx="30" cy="30" r="2.6" fill="#fff" opacity=".85"/><circle cx="31.5" cy="40" r="2.6" fill="#fff" opacity=".85"/>' +
      '<circle cx="29" cy="50" r="2.6" fill="#fff" opacity=".85"/></svg>',
    stones: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<ellipse cx="32" cy="51" rx="21" ry="7.5" style="fill:var(--vc)"/>' +
      '<ellipse cx="31" cy="39.5" rx="16" ry="6.5" style="fill:var(--vc)" opacity=".8"/>' +
      '<ellipse cx="33" cy="29.5" rx="11" ry="5.5" style="fill:var(--vc)" opacity=".62"/>' +
      '<path d="M34 24c5-11 15-13 20-11-3 8-11 12-20 11z" fill="#4caf72"/>' +
      '<path d="M34 24c6-4 11-7 18-10" stroke="#2f8a55" stroke-width="1.6" fill="none"/>' +
      '<path d="M18 20c-2-3 2-5 0-8M24 17c-2-3 2-5 0-8" style="stroke:var(--vc)" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".45"/></svg>',
    star: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M32 7l7.6 16 17.4 2.3-12.8 12 3.2 17.4L32 46.200l-15.400 8.500 3.200-17.400L7 25.300 24.400 23z" style="fill:var(--vc)" stroke-linejoin="round"/></svg>'
  };
  function vstyle(v) { return "--vc:" + (v.color || "#f26b2a") + ";--vc-l:" + (v.colorLight || "#ffe7d6"); }
  function vicon(v, cls) { return h("span", { class: cls || "v-icon", html: VICON[v.icon] || VICON.lotus }); }

  function voucherList() {
    var rec = C.vouchers.filter(function (v) { return v.recommended; })[0];
    var ordered = C.vouchers.slice().sort(function (a, b) { return (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0); });
    return h("div", { class: "vouchers" }, ordered.map(function (v) {
      return h("button", {
        class: "voucher" + (v.recommended ? " rec" : ""), style: vstyle(v), onclick: function () {
          sfx.pop();
          if (v.custom) return askPlace(v);
          var note = v.recommended || !rec
            ? "Kalau berubah pikiran, pilihan masih bisa diganti."
            : fmt(C.recommendNote || "", { rec: rec.title });
          sheet("Pilih " + v.title + "?", note, [
            { label: "Ya, pilih ini", cls: "primary", on: function () { claim(v.id, true); } },
            { label: v.recommended || !rec ? "Lihat yang lain dulu" : "Lihat " + rec.title, cls: "ghost" }
          ]);
        }
      },
        v.recommended ? h("span", { class: "v-badge" }, C.recommendBadge || "Paling direkomendasikan") : null,
        vicon(v),
        h("span", { class: "v-body" },
          h("b", null, v.title),
          v.place ? h("span", { class: "v-place" }, v.place) : null,
          h("span", null, fmt(v.desc)),
          h("span", { class: "v-chips" },
            v.duration ? h("i", null, v.duration) : null,
            v.note ? h("i", null, v.note) : null,
            v.place ? null : h("i", null, "Tempat menyusul"))),
        h("span", { class: "v-go" }, "›"));
    }));
  }

  // voucher dengan tempat bebas: penerima menulis sendiri tempat langganannya (boleh dikosongkan)
  function askPlace(v) {
    var input = h("input", {
      class: "place-input", type: "text", maxlength: 60, autocomplete: "off",
      "aria-label": fmt(v.custom.label), placeholder: fmt(v.custom.placeholder)
    });
    input.value = store.get().place || "";
    sheet(fmt(v.custom.label), fmt(v.custom.body), [
      { label: "Ya, pilih ini", cls: "primary", on: function () { store.set({ place: input.value.trim() }); claim(v.id, true); } },
      { label: "Lihat yang lain dulu", cls: "ghost" }
    ], input);
  }

  function placeOf(v) {
    return v.custom ? store.get().place || fmt(v.custom.empty) : v.place;
  }

  function reveal(celebrate) {
    var s = scene(4, "reveal");
    var art = h("div", { class: "parcel-art center-block", html: SVG.parcel });
    s.append(art);
    setTimeout(function () { art.classList.add("open"); }, 60);
    if (celebrate) { sfx.chime(); confetti(); music.jingle(); }

    s.append(
      h("h1", { class: "hbd center" }, fmt(C.reveal.title)),
      h("p", { class: "muted center" }, fmt(C.reveal.subtitle)));

    var photos = (C.reveal.photos || []).filter(function (p) { return p && p.src; });
    if (photos.length) {
      s.append(h("div", { class: "photos" }, photos.map(function (p, i) {
        var fig = h("figure", { class: "polaroid", style: "--r:" + [-4, 3, -2, 4][i % 4] + "deg" },
          h("img", { src: p.src, alt: p.caption || "", loading: "lazy", onerror: function () { fig.remove(); } }),
          p.caption ? h("figcaption", null, fmt(p.caption)) : null);
        return fig;
      })));
    }

    s.append(
      h("div", { class: "card wish" },
        C.reveal.wishes.map(function (w) { return h("p", null, fmt(w)); }),
        h("p", { class: "sign" }, fmt(C.reveal.signoff))),
      h("h2", null, fmt(C.voucherIntro.title)),
      h("p", { class: "muted" }, fmt(C.voucherIntro.subtitle)),
      voucherList());
  }

  function picker() {
    var s = scene(4, "reveal");
    s.append(h("p", { class: "eyebrow" }, "Ganti pilihan"), h("h2", null, fmt(C.voucherIntro.title)), voucherList());
  }

  /* ---------- adegan 7: klaim voucher ---------- */

  function claim(id, fresh) {
    var v = C.vouchers.filter(function (x) { return x.id === id; })[0] || C.vouchers[0];
    var st = store.get();
    if (st.choice !== v.id || !st.code) {
      var rnd = String(Math.floor(1000 + Math.random() * 9000));
      st = store.set({ choice: v.id, code: C.voucherCodePrefix + "-" + v.code + "-" + rnd });
    }
    var s = scene(4, "claim");
    if (fresh) { sfx.chime(); confetti(90); }

    var ticket = h("div", { class: "ticket", style: vstyle(v) },
      h("div", { class: "t-head" }, h("span", null, C.courier.brand), h("b", null, C.claim.ticketTitle || "VOUCHER ME-TIME")),
      h("div", { class: "t-body" },
        vicon(v, "v-icon big"),
        h("h2", null, v.title),
        h("p", { class: "muted" }, fmt(v.desc)),
        h("dl", { class: "meta" },
          v.duration ? [h("dt", null, "Durasi"), h("dd", null, v.duration)] : null,
          h("dt", null, "Tempat"), h("dd", null, placeOf(v) || "Segera diinfokan"),
          v.note ? [h("dt", null, "Catatan"), h("dd", null, v.note)] : null,
          h("dt", null, "Untuk"), h("dd", null, PAIR ? PAIR.names : C.recipient.name),
          h("dt", null, "Dari"), h("dd", null, C.sender.name),
          C.claim.validUntil ? [h("dt", null, "Berlaku s.d."), h("dd", null, C.claim.validUntil)] : null)),
      h("div", { class: "t-cut" }),
      PAIR ? halves(!!st.paired)
        : h("div", { class: "t-foot" }, h("small", null, "Kode voucher"), h("div", { class: "t-code" }, st.code)));

    s.append(h("p", { class: "eyebrow" }, "Voucher Pilihan Mu"), ticket);

    if (PAIR && !st.paired) {
      s.append(
        h("p", { class: "muted small center" }, fmt(PAIR.halfNote)),
        h("button", { class: "btn primary", onclick: closing }, "Lanjut ➜"),
        h("button", { class: "btn soft", onclick: pairUp }, fmt(PAIR.button)),
        h("button", { class: "btn ghost", onclick: picker }, "Ganti pilihan"));
      return;
    }

    var text = fmt(C.claim.waText, { voucher: v.title, place: placeOf(v) || "", code: PAIR ? PAIR.mine + " + " + PAIR.partner : st.code });
    // Tanpa nomor: WhatsApp terbuka dan penerima memilih kontak pengirim sendiri,
    // jadi nomor pengirim tidak pernah tersimpan di website ini.
    var waNumber = C.sender.whatsapp ? C.sender.whatsapp : "";
    s.append(h("a", {
      class: "btn wa", target: "_blank", rel: "noopener",
      href: "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(text)
    }, fmt(C.claim.button || "Klaim via WhatsApp")));
    s.append(
      h("p", { class: "muted small center" }, fmt(C.claim.note)),
      PAIR ? h("button", { class: "btn soft", onclick: egg }, fmt(PAIR.eggAgain))
        : h("button", { class: "btn soft", onclick: closing }, "Lanjut ➜"),
      h("button", { class: "btn ghost", onclick: picker }, "Ganti pilihan"));
  }

  /* ---------- kado couple: gabungkan kode pasangan, lalu easter egg ---------- */

  function halves(joined) {
    return h("div", { class: "t-foot t-halves" + (joined ? " joined" : "") },
      h("div", null, h("small", null, fmt("Kode {short}")), h("div", { class: "t-code" }, PAIR.mine)),
      h("div", null, h("small", null, "Kode " + PAIR.partnerShort),
        h("div", { class: "t-code" + (joined ? "" : " missing") }, joined ? PAIR.partner : "? ? ?")));
  }

  function pairUp() {
    var s = scene(5, "pair center");
    var tries = 0;
    function norm(x) { return x.toUpperCase().replace(/[^A-Z0-9]/g, ""); }
    var msg = h("p", { class: "gate-msg", "aria-live": "polite" }, "");
    var input = h("input", {
      class: "pair-input", type: "text", autocomplete: "off", autocapitalize: "characters", spellcheck: "false",
      maxlength: 20, "aria-label": "Kode " + PAIR.partnerShort, placeholder: "Kode " + PAIR.partnerShort
    });
    var form = h("form", { onsubmit: function (e) {
      e.preventDefault();
      var v = norm(input.value);
      if (!v) return;
      if (v === norm(PAIR.partner)) {
        input.blur();
        store.set({ paired: true });
        sfx.chime(); music.jingle(); confetti(200);
        egg();
        return;
      }
      msg.textContent = fmt(v === norm(PAIR.mine) ? PAIR.own : PAIR.wrong[Math.min(tries++, PAIR.wrong.length - 1)]);
      sfx.thud();
      input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake");
      input.select();
    } }, input, msg, h("button", { class: "btn primary", type: "submit" }, "Gabungkan"));
    s.append(
      h("div", { class: "closing-art", html: SVG.happy }),
      h("p", { class: "eyebrow" }, "Satu rahasia lagi"),
      h("h2", null, fmt(PAIR.title)),
      h("p", { class: "muted" }, fmt(PAIR.body)),
      h("div", { class: "card my-code" }, h("small", null, fmt("Kode rahasia {short}")), h("b", null, PAIR.mine)),
      form,
      h("button", { class: "btn ghost", onclick: function () { claim(store.get().choice); } }, "Lihat tiket saya"));
  }

  function egg() {
    var E = PAIR.egg;
    var s = scene(5, "egg");
    s.append(
      h("div", { class: "center" },
        h("p", { class: "eyebrow" }, fmt(E.eyebrow)),
        h("h1", null, fmt(E.title)),
        h("p", { class: "muted" }, fmt(E.subtitle))),
      h("div", { class: "card bill" },
        h("div", { class: "bill-head" }, h("b", null, fmt(E.bill.title)), h("small", null, fmt(E.bill.meta))),
        h("dl", null, E.bill.rows.map(function (row) {
          return h("div", null, h("dt", null, fmt(row[0])), h("dd", null, fmt(row[1])));
        })),
        h("div", { class: "bill-total" }, h("span", null, fmt(E.bill.total[0])), h("b", null, fmt(E.bill.total[1]))),
        h("div", { class: "bill-stamp" }, fmt(E.bill.stamp))),
      h("div", { class: "card wish" },
        E.message.map(function (w) { return h("p", null, fmt(w)); }),
        h("p", { class: "sign" }, fmt(C.reveal.signoff))),
      h("button", { class: "btn primary", onclick: function () { claim(store.get().choice); } }, "Lihat tiket lengkap"),
      h("button", { class: "btn ghost", onclick: intro }, "Ulangi dari awal"));
  }

  /* ---------- adegan 8: penutup (rating kurir) ---------- */

  function closing() {
    var s = scene(5, "closing center");
    store.set({ done: true });
    var face = h("div", { class: "closing-art", html: SVG.happy });
    var reply = h("p", { class: "reply" }, "");
    var after = h("div", { class: "after" });
    var stars = h("div", { class: "stars", role: "group", "aria-label": "Rating kurir" });
    for (var i = 1; i <= 5; i++) {
      (function (n) {
        stars.append(h("button", {
          class: "star", "aria-label": n + " bintang", onclick: function () {
            Array.prototype.forEach.call(stars.children, function (b, k) { b.classList.toggle("on", k < n); });
            if (n < 5) {
              face.innerHTML = SVG.courierSad;
              reply.textContent = fmt(C.closing.lowStar, { n: n });
              sfx.pop();
            } else {
              face.innerHTML = SVG.happy;
              reply.textContent = fmt(C.closing.fiveStar);
              sfx.chime(); confetti(120);
              after.innerHTML = "";
              after.append(
                PAIR ? h("button", { class: "btn primary", onclick: store.get().paired ? egg : pairUp }, fmt(store.get().paired ? PAIR.eggAgain : PAIR.button)) : "",
                h("button", { class: "btn soft", onclick: function () { claim(store.get().choice); } }, "Lihat Voucher Saya"),
                h("button", { class: "btn ghost", onclick: intro }, "Ulangi dari awal"));
            }
          }
        }, "★"));
      })(i);
    }
    s.append(
      face,
      h("h2", null, "Paket diterima"),
      h("p", { class: "muted" }, fmt(C.closing.ask)),
      stars, reply, after);
  }

  /* ---------- mulai ---------- */

  var jump = {
    tracking: tracking, door: door, chat: chat, parcel: parcel, breathe: breathe,
    reveal: function () { reveal(true); }, claim: function () { claim(C.vouchers[0].id); }, closing: closing,
    pair: PAIR && pairUp, egg: PAIR && egg
  }[params.get("scene")];
  (jump || intro)();
  }

  /* ---------- verifikasi penerima: isi kado terenkripsi (lihat tools/lock.js) ---------- */

  var root = document.getElementById("app");
  var L = window.GIFT_LOCKED;
  var CODE_KEY = "gift-code:" + location.pathname;

  function el(tag, attrs) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "class") e.className = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    Array.prototype.slice.call(arguments, 2).forEach(function (c) {
      if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
    });
    return e;
  }

  function bytes(s) {
    var bin = atob(s), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }

  // Kado couple punya beberapa kotak (L.boxes), satu per orang: kode menentukan kotak mana yang terbuka.
  function openAny(code) {
    var list = L.boxes || [L];
    return Promise.all(list.map(function (box) {
      return openBox(box, code).catch(function () { return null; });
    })).then(function (texts) {
      var src = texts.filter(function (x) { return x !== null; })[0];
      if (src === undefined) throw new Error("kode salah");
      (new Function(src))(); // mendefinisikan window.GIFT
      return window.GIFT;
    });
  }

  function openBox(L, code) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"])
      .then(function (base) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: bytes(L.salt), iterations: L.iter, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      })
      .then(function (key) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(L.iv) }, key, bytes(L.data)); })
      .then(function (buf) { return new TextDecoder().decode(buf); });
  }

  function start(C) { root.innerHTML = ""; run(C); }

  function gate() {
    var P = L.pub || {}, G = P.gate || {}, K = P.courier || {};
    var n = G.digits || 4, tries = 0, busy = false;
    function t(s) { return String(s || "").replace(/\{courier\}/g, K.name || "").replace(/\{brand\}/g, K.brand || ""); }

    var input = el("input", {
      class: "otp-input", type: "tel", inputmode: "numeric", pattern: "[0-9]*",
      maxlength: n, autocomplete: "one-time-code", "aria-label": t(G.title || "Kode verifikasi")
    });
    var boxes = [], row = el("div", { class: "otp-row" });
    for (var i = 0; i < n; i++) {
      var b = el("span", { class: "otp-box" });
      boxes.push(b);
      if (n === 4 && i === 2) row.append(el("span", { class: "otp-sep" }, "/"));
      row.append(b);
    }
    var otp = el("label", { class: "otp" }, row, n === 4 ? el("div", { class: "otp-labels" }, el("span", null, "Tanggal"), el("span", null, "Bulan")) : null, input);
    var msg = el("p", { class: "gate-msg", "aria-live": "polite" }, "");
    var btn = el("button", { class: "btn primary", disabled: true, onclick: submit }, G.button || "Verifikasi");

    function paint() {
      var v = input.value;
      boxes.forEach(function (bx, k) {
        bx.textContent = v[k] || "";
        bx.classList.toggle("on", k === v.length);
        bx.classList.toggle("filled", !!v[k]);
      });
      btn.disabled = v.length !== n || busy;
    }

    function submit() {
      var code = input.value;
      if (code.length !== n || busy) return;
      busy = true; btn.textContent = "Memeriksa…"; paint();
      openAny(code).then(function (C) {
        try { localStorage.setItem(CODE_KEY, code); } catch (e) { /* mode privat */ }
        msg.className = "gate-msg ok";
        msg.textContent = t(G.ok || "Terverifikasi.");
        input.blur();
        setTimeout(function () { start(C); }, 1100);
      }, function () {
        tries++;
        var w = G.wrong || ["Kode belum cocok."];
        msg.className = "gate-msg";
        msg.textContent = t(w[Math.min(tries, w.length) - 1]);
        otp.classList.remove("shake"); void otp.offsetWidth; otp.classList.add("shake");
        if (navigator.vibrate) navigator.vibrate(120);
        input.value = ""; busy = false; btn.textContent = G.button || "Verifikasi"; paint();
        input.focus();
      });
    }

    input.addEventListener("input", function () {
      input.value = input.value.replace(/\D/g, "").slice(0, n);
      paint();
      if (input.value.length === n) submit();
    });
    input.addEventListener("focus", function () { otp.classList.add("focus"); });
    input.addEventListener("blur", function () { otp.classList.remove("focus"); });

    var face = (G.face || "../assets/panda/face.webp");
    root.append(
      el("header", { class: "top" },
        el("div", { class: "brand" },
          el("span", { class: "brand-logo", html: '<img class="art" alt="" src="' + face + '">' }),
          el("span", { class: "brand-text" }, el("b", null, K.brand || ""), el("small", null, K.tagline || "")))),
      el("main", { class: "stage" },
        el("section", { class: "scene gate center" },
          el("div", { class: "gate-face", html: '<img class="art" alt="" src="' + face + '">' }),
          el("p", { class: "eyebrow" }, t(G.eyebrow || "Verifikasi penerima")),
          el("h1", null, t(G.title || "Masukkan kode")),
          el("div", { class: "gate-bubble" }, t(G.bubble || "")),
          otp, msg, btn,
          G.hint ? el("p", { class: "hint" }, t(G.hint)) : null)));
    paint();
  }

  if (window.GIFT) start(window.GIFT); // mode pengembangan: config.js polos
  else if (L && root) {
    if (!window.crypto || !crypto.subtle) {
      root.append(el("p", { style: "padding:24px" }, "Browser ini belum mendukung pembukaan paket. Coba buka pakai Safari atau Chrome terbaru ya."));
    } else {
      var saved = null;
      try { saved = localStorage.getItem(CODE_KEY); } catch (e) { /* mode privat */ }
      if (saved) openAny(saved).then(start, function () {
        try { localStorage.removeItem(CODE_KEY); } catch (e) { /* abaikan */ }
        gate();
      });
      else gate();
    }
  }
})();
