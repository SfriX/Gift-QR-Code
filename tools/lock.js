#!/usr/bin/env node
/*
 * Kunci / buka isi kado dengan kode verifikasi (AES-GCM 256, kunci dari PBKDF2-SHA256).
 *
 *   node tools/lock.js lock   <folder-penerima> <kode>
 *   node tools/lock.js unlock <folder-penerima> <kode>
 *
 * Kado couple (1 link, 2 kode). config.js mendefinisikan window.GIFTS = { <id>: {...}, <id>: {...} }:
 *   node tools/lock.js lock   <folder-penerima> <id>=<kode> <id>=<kode>
 *   node tools/lock.js unlock <folder-penerima> <id>=<kode> <id>=<kode>
 * Tiap orang hanya bisa membuka isinya sendiri. Sumber lengkapnya dikunci dengan gabungan
 * kedua kode di <folder>/private/config.js.enc.
 *
 * lock   : <folder>/config.js        -> <folder>/config.enc.js  (yang dimuat website)
 *          <folder>/private/<file>   -> <folder>/private/<file>.enc
 * unlock : kebalikannya, untuk mengedit. File polos (config.js, private/*) tidak ikut
 *          di-commit karena ada di .gitignore, jadi repo publik hanya berisi versi terenkripsi.
 *
 * Kode tidak pernah disimpan di repo. Memakai WebCrypto yang sama dengan browser,
 * jadi hasil enkripsi pasti bisa dibuka oleh engine/story.js.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { webcrypto: crypto } = require("crypto");

const ITER = 250000;
const b64 = (u8) => Buffer.from(u8).toString("base64");
const unb64 = (s) => new Uint8Array(Buffer.from(s, "base64"));

async function key(code, salt) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function seal(text, code) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(code, salt), new TextEncoder().encode(text));
  return { v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) };
}

async function open(box, code) {
  const k = await key(code, unb64(box.salt));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, k, unb64(box.data));
  return new TextDecoder().decode(pt);
}

function readGift(src) {
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox);
  if (!sandbox.window.GIFT) throw new Error("config.js tidak mendefinisikan window.GIFT");
  return sandbox.window.GIFT;
}

async function lock(dir, code) {
  const src = fs.readFileSync(path.join(dir, "config.js"), "utf8");
  const G = readGift(src);
  const digits = (G.gate && G.gate.digits) || 4;
  if (!new RegExp("^\\d{" + digits + "}$").test(code)) throw new Error("Kode harus " + digits + " angka");
  // hanya bagian ini yang terlihat sebelum kode benar: header kurir & layar verifikasi
  const pub = { courier: G.courier, gate: G.gate || {} };
  const box = Object.assign(await seal(src, code), { pub });
  fs.writeFileSync(path.join(dir, "config.enc.js"),
    "/* Isi kado terenkripsi. Dibuka di browser dengan kode verifikasi penerima. */\n" +
    "window.GIFT_LOCKED = " + JSON.stringify(box, null, 1) + ";\n");
  console.log("terkunci:", path.join(dir, "config.enc.js"));

  const priv = path.join(dir, "private");
  if (fs.existsSync(priv)) {
    for (const f of fs.readdirSync(priv)) {
      if (f.endsWith(".enc")) continue;
      const sealed = await seal(fs.readFileSync(path.join(priv, f), "utf8"), code);
      fs.writeFileSync(path.join(priv, f + ".enc"), JSON.stringify(sealed) + "\n");
      console.log("terkunci:", path.join(priv, f + ".enc"));
    }
  }
}

async function unlock(dir, code) {
  const encPath = path.join(dir, "config.enc.js");
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(encPath, "utf8"), sandbox);
  fs.writeFileSync(path.join(dir, "config.js"), await open(sandbox.window.GIFT_LOCKED, code));
  console.log("terbuka:", path.join(dir, "config.js"));

  const priv = path.join(dir, "private");
  if (fs.existsSync(priv)) {
    for (const f of fs.readdirSync(priv)) {
      if (!f.endsWith(".enc")) continue;
      const box = JSON.parse(fs.readFileSync(path.join(priv, f), "utf8"));
      fs.writeFileSync(path.join(priv, f.slice(0, -4)), await open(box, code));
      console.log("terbuka:", path.join(priv, f.slice(0, -4)));
    }
  }
}

/* ---------- kado couple ---------- */

const HEADER = "/* Isi kado terenkripsi. Dibuka di browser dengan kode verifikasi penerima. */\n";

function parseCodes(args) {
  const codes = {};
  for (const a of args) {
    const m = /^([a-z0-9]+)=(\d+)$/i.exec(a);
    if (!m) throw new Error("Format kode couple: <id>=<kode>");
    codes[m[1]] = m[2];
  }
  if (new Set(Object.values(codes)).size !== args.length) throw new Error("Id dan kode tiap orang harus berbeda");
  return codes;
}
// urutan argumen tidak berpengaruh
const jointCode = (codes) => Object.keys(codes).sort().map((id) => id + "=" + codes[id]).join("&");

async function lockCouple(dir, codes) {
  const src = fs.readFileSync(path.join(dir, "config.js"), "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox);
  const gifts = sandbox.window.GIFTS;
  if (!gifts) throw new Error("config.js tidak mendefinisikan window.GIFTS");
  if (Object.keys(gifts).sort().join() !== Object.keys(codes).sort().join()) {
    throw new Error("Id di config.js: " + Object.keys(gifts).join(", "));
  }
  const first = Object.values(gifts)[0];
  const digits = (first.gate && first.gate.digits) || 4;
  const boxes = [];
  for (const id of Object.keys(gifts)) {
    if (codes[id].length !== digits) throw new Error("Kode harus " + digits + " angka");
    boxes.push(await seal("window.GIFT = " + JSON.stringify(Object.assign({ id }, gifts[id])) + ";", codes[id]));
  }
  const out = { pub: { courier: first.courier, gate: first.gate || {} }, boxes };
  fs.writeFileSync(path.join(dir, "config.enc.js"), HEADER + "window.GIFT_LOCKED = " + JSON.stringify(out, null, 1) + ";\n");
  const priv = path.join(dir, "private");
  fs.mkdirSync(priv, { recursive: true });
  const files = fs.readdirSync(priv).filter((f) => !f.endsWith(".enc") && f !== "config.js");
  const plain = [["config.js", src]].concat(files.map((f) => [f, fs.readFileSync(path.join(priv, f), "utf8")]));
  for (const [f, text] of plain) {
    fs.writeFileSync(path.join(priv, f + ".enc"), JSON.stringify(await seal(text, jointCode(codes))) + "\n");
  }
  console.log("terkunci:", dir, "(" + boxes.length + " penerima)");
}

async function unlockCouple(dir, codes) {
  const priv = path.join(dir, "private");
  for (const f of fs.readdirSync(priv).filter((x) => x.endsWith(".enc"))) {
    const text = await open(JSON.parse(fs.readFileSync(path.join(priv, f), "utf8")), jointCode(codes));
    const out = f === "config.js.enc" ? path.join(dir, "config.js") : path.join(priv, f.slice(0, -4));
    fs.writeFileSync(out, text);
    console.log("terbuka:", out);
  }
}

const [cmd, dir, ...args] = process.argv.slice(2);
const couple = args.length > 1;
if (!["lock", "unlock"].includes(cmd) || !dir || !args.length) {
  console.error("Pakai: node tools/lock.js lock|unlock <folder-penerima> <kode>\n" +
    "Couple: node tools/lock.js lock|unlock <folder-penerima> <id>=<kode> <id>=<kode>");
  process.exit(1);
}
const job = couple
  ? async () => (cmd === "lock" ? lockCouple : unlockCouple)(dir, parseCodes(args))
  : () => (cmd === "lock" ? lock : unlock)(dir, args[0]);
job().catch((e) => {
  console.error(e.message.includes("decrypt") || e.name === "OperationError" ? "Kode salah." : e.message);
  process.exit(1);
});
