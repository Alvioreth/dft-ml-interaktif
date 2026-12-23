/* Kerangka panggung: kanvas, kendali, grafik, navigasi, rumus. */
(function (root) {
  "use strict";
  const W = { tinta: "#0e1e3c", rapat: "#ffc914", potensial: "#45cfe0", orbital: "#c39bff", energi: "#ff7a5c", putih: "#ffffff", teks: "#d5e0f2", redup: "#7f95bd", kisi: "#2b4274" };
  const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let main = !tenang; const semua = [];
  const fmt = (v, d = 2) => (Object.is(v, -0) ? 0 : v).toFixed(d).replace(".", ",").replace("-", "−");
  const ribu = (v) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  class Panggung {
    constructor(id, o = {}) {
      const s = document.getElementById(id); this.el = s; this.o = o;
      this.kanvas = s.querySelector("canvas"); this.kendali = s.querySelector(".kendali"); this.teks = s.querySelector(".baca");
      this.g = this.kanvas.getContext("2d"); this.kotor = true; this.t = 0; this.hidup = !!o.hidup; this.tampak = false;
      this.p = null; const amati = () => this.ukur();
      new ResizeObserver(amati).observe(this.kanvas.parentElement); this.ukur();
      new IntersectionObserver((e) => { this.tampak = e[e.length - 1].isIntersecting; this.kotor = true; }, { rootMargin: "80px" }).observe(this.kanvas);
      semua.push(this);
    }
    ukur() {
      const w = Math.round(this.kanvas.parentElement.clientWidth), o = this.o;
      const h = o.isi ? this.kanvas.parentElement.clientHeight : Math.round(typeof o.tinggi === "function" ? o.tinggi(w) : w < 560 ? (o.tinggiHp || o.tinggi || 420) : o.tinggi || 420);
      if (!w || (w === this.w && h === this.h)) return;
      const r = Math.min(devicePixelRatio || 1, 2); this.w = w; this.h = h;
      this.kanvas.width = w * r; this.kanvas.height = h * r; if (!o.isi) this.kanvas.style.height = h + "px"; this.g.setTransform(r, 0, 0, r, 0, 0); this.kotor = true;
    }
    ulang() { this.kotor = true; }
    geser(label, min, max, step, nilai, tulis, on) {
      const l = document.createElement("label"), i = document.createElement("input"), u = document.createElement("output");
      l.append(label, u, i); i.type = "range"; Object.assign(i, { min, max, step, value: nilai });
      const set = () => { u.textContent = tulis(+i.value); i.setAttribute("aria-valuetext", tulis(+i.value)); };
      i.addEventListener("input", () => { set(); on(+i.value); this.kotor = true; }); set(); this.kendali.append(l);
      return { atur: (v) => { i.value = v; set(); }, get nilai() { return +i.value; }, el: l };
    }
    tombol(label, on, utama) {
      const b = document.createElement("button"); b.type = "button"; b.className = "tombol" + (utama ? " utama" : ""); b.textContent = label;
      b.addEventListener("click", () => { on(b); this.kotor = true; }); this.kendali.append(b); return b;
    }
    pilih(label, opsi, awal, on) {
      const d = document.createElement("div"); d.className = "kelompok"; d.setAttribute("role", "group"); d.setAttribute("aria-label", label);
      const t = document.createElement("span"); t.textContent = label; d.append(t);
      const bs = opsi.map(([v, nama]) => { const b = document.createElement("button"); b.type = "button"; b.className = "tombol"; b.textContent = nama; b.setAttribute("aria-pressed", v === awal);
        b.addEventListener("click", () => { bs.forEach((x) => x.setAttribute("aria-pressed", x === b)); on(v); this.kotor = true; }); d.append(b); return b; });
      this.kendali.append(d); return { atur: (v) => bs.forEach((b, i) => b.setAttribute("aria-pressed", opsi[i][0] === v)) };
    }
    baca(html) { if (this.teks && this._b !== html) { this._b = html; this.teks.innerHTML = html; } }
    seret(mulai, gerak, lepas) {      // koordinat piksel kanvas
      const c = this.kanvas; c.classList.add("seret"); let on = false;
      const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener("pointerdown", (e) => { on = mulai(...pos(e)) !== false; if (on) { c.setPointerCapture(e.pointerId); this.kotor = true; } });
      c.addEventListener("pointermove", (e) => { if (on) { gerak(...pos(e)); this.kotor = true; } });
      const u = () => { if (on && lepas) lepas(); on = false; this.kotor = true; };
      c.addEventListener("pointerup", u); c.addEventListener("pointercancel", u);
    }
  }
  let lalu = 0;
  function putar(now) {
    const dt = Math.min((now - lalu) / 1000, 0.05); lalu = now;
    for (const s of semua) {
      if (!s.tampak || !s.gambar || !s.w) continue;
      const jalan = s.hidup && main; if (jalan) s.t += dt;
      if (jalan || s.kotor) { s.kotor = false; s.g.clearRect(0, 0, s.w, s.h); s.gambar(s.g, s.w, s.h, s.t, jalan ? dt : 0); }
    }
    requestAnimationFrame(putar);
  }
  requestAnimationFrame(putar);

  /* ---------- Gambar ---------- */
  const huruf = (g, px = 14, tebal = 500) => (g.font = `${tebal} ${px}px "Schibsted Grotesk","Segoe UI",sans-serif`);
  function tulis(g, s, x, y, o = {}) {      // selalu muat di dalam kanvas
    const lebar = g.canvas.width / (g.getTransform().a || 1) - 8, al = o.rata || "left"; let px = o.px || 14; huruf(g, px, o.tebal || 500); let w = g.measureText(s).width;
    if (w > lebar - 8) { px *= (lebar - 8) / w; huruf(g, px, o.tebal || 500); w = lebar - 8; }
    const a = al === "right" ? w : al === "center" ? w / 2 : 0; x = Math.max(8 + a, Math.min(lebar - w + a, x));
    g.fillStyle = o.warna || W.teks; g.textAlign = o.rata || "left"; g.textBaseline = o.dasar || "alphabetic"; if (o.halo) { g.lineWidth = 4; g.strokeStyle = o.halo === true ? W.tinta : o.halo; g.lineJoin = "round"; g.strokeText(s, x, y); } g.fillText(s, x, y); }
  function sumbu(g, k, o) {       // k = {x,y,w,h}; o = {x:[a,b], y:[c,d], lx, ly, tx, ty}
    const X = (v) => k.x + (v - o.x[0]) / (o.x[1] - o.x[0]) * k.w, Y = (v) => k.y + k.h - (v - o.y[0]) / (o.y[1] - o.y[0]) * k.h;
    g.lineWidth = 1; g.strokeStyle = W.kisi;
    for (const [v, s] of (o.ty || []).map((q) => (Array.isArray(q) ? q : [q, fmt(q, o.dy ?? 1)]))) { g.beginPath(); g.moveTo(k.x, Y(v)); g.lineTo(k.x + k.w, Y(v)); g.stroke(); tulis(g, s, k.x - 7, Y(v), { px: 12.5, rata: "right", dasar: "middle", warna: "#a9bbdb" }); }
    for (const [v, s] of (o.tx || []).map((q) => (Array.isArray(q) ? q : [q, fmt(q, o.dx ?? 1)]))) { g.beginPath(); g.moveTo(X(v), k.y); g.lineTo(X(v), k.y + k.h); g.stroke(); tulis(g, s, X(v), k.y + k.h + 17, { px: 12.5, rata: "center", warna: "#a9bbdb" }); }
    g.strokeStyle = W.redup; g.beginPath(); g.moveTo(k.x, k.y); g.lineTo(k.x, k.y + k.h); g.lineTo(k.x + k.w, k.y + k.h); g.stroke();
    if (o.lx) tulis(g, o.lx, k.x + k.w, k.y + k.h + 35, { px: 13.5, rata: "right" });
    if (o.ly) tulis(g, o.ly, k.x - 6, k.y - 11, { px: 13.5 });
    return { X, Y };
  }
  function garis(g, xs, ys, S, warna, tebal = 2.5, putus) {
    g.save(); g.beginPath(); let a = false;
    for (let i = 0; i < xs.length; i++) { const y = ys[i]; if (y == null || !isFinite(y)) { a = false; continue; } const p = S.X(xs[i]), q = Math.max(-2e3, Math.min(4e3, S.Y(y))); a ? g.lineTo(p, q) : g.moveTo(p, q); a = true; }
    g.strokeStyle = warna; g.lineWidth = tebal; g.lineJoin = "round"; if (putus) g.setLineDash(putus); g.stroke(); g.restore();
  }
  function isi(g, xs, ys, S, dasar, warna) { g.beginPath(); g.moveTo(S.X(xs[0]), S.Y(dasar)); for (let i = 0; i < xs.length; i++) g.lineTo(S.X(xs[i]), S.Y(ys[i])); g.lineTo(S.X(xs[xs.length - 1]), S.Y(dasar)); g.closePath(); g.fillStyle = warna; g.fill(); }
  function bola(g, x, y, r, warna, tepi = W.tinta) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = warna; g.fill(); if (tepi) { g.lineWidth = 2; g.strokeStyle = tepi; g.stroke(); } }
  function panah(g, x, y, a, b, warna, tebal = 3) {
    const L = Math.hypot(a - x, b - y); if (L < 3) return; const u = (a - x) / L, v = (b - y) / L, k = Math.min(11, L * 0.6);
    g.strokeStyle = g.fillStyle = warna; g.lineWidth = tebal; g.beginPath(); g.moveTo(x, y); g.lineTo(a - u * k * .8, b - v * k * .8); g.stroke();
    g.beginPath(); g.moveTo(a, b); g.lineTo(a - u * k - v * k * .55, b - v * k + u * k * .55); g.lineTo(a - u * k + v * k * .55, b - v * k - u * k * .55); g.fill();
  }
  function kotakPotong(g, k, f) { g.save(); g.beginPath(); g.rect(k.x, k.y, k.w, k.h); g.clip(); f(); g.restore(); }
  function campur(a, b, t) { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`; }
  // garis kontur (marching squares) pada kisi teratur f[j*nx+i]
  function kontur(g, f, nx, ny, lv, sx, sy, ox = 0, oy = 0) {
    g.beginPath();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = f[j * nx + i], b = f[j * nx + i + 1], c = f[(j + 1) * nx + i + 1], d = f[(j + 1) * nx + i], k = (a > lv) | ((b > lv) << 1) | ((c > lv) << 2) | ((d > lv) << 3);
      if (!k || k === 15) continue;
      const x = ox + i * sx, y = oy + j * sy, t = (p, q) => (lv - p) / (q - p), A = [x + sx * t(a, b), y], B = [x + sx, y + sy * t(b, c)], C = [x + sx * t(d, c), y + sy], D = [x, y + sy * t(a, d)];
      const s = { 1: [D, A], 2: [A, B], 3: [D, B], 4: [B, C], 5: [D, A, B, C], 6: [A, C], 7: [D, C], 8: [C, D], 9: [C, A], 10: [A, B, C, D], 11: [C, B], 12: [B, D], 13: [B, A], 14: [A, D] }[k];
      for (let q = 0; q < s.length; q += 2) { g.moveTo(...s[q]); g.lineTo(...s[q + 1]); }
    }
    g.stroke();
  }
  class Kamera {                    // proyeksi 3D sederhana dengan seret untuk memutar
    constructor(p, y = 0.6, x = -0.35) { this.y = y; this.x = x; let a, b; p.seret((u, v) => { a = u; b = v; }, (u, v) => { this.y += (u - a) * .01; this.x = Math.max(-1.5, Math.min(1.5, this.x - (v - b) * .01)); a = u; b = v; }); }
    pro(v, cx, cy, s) { const c = Math.cos(this.y), d = Math.sin(this.y), e = Math.cos(this.x), f = Math.sin(this.x), X = v[0] * c - v[1] * d, Y = v[0] * d + v[1] * c, Z = v[2]; return [cx + X * s, cy - (Z * e + Y * f) * s, Y * e - Z * f]; }
  }

  /* ---------- Rumus dan navigasi ---------- */
  function rumus() {
    if (!root.katex) return;
    const warna = { den: W.rapat, pot: W.potensial, orb: W.orbital, ene: W.energi };
    const macros = { "\\vr": "\\mathbf{r}", "\\vk": "\\mathbf{k}", "\\vG": "\\mathbf{G}", "\\vb": "\\mathbf{b}", "\\va": "\\mathbf{a}", "\\vR": "\\mathbf{R}" };
    document.querySelectorAll("[data-tex]").forEach((e) => {
      const blok = e.classList.contains("rumus"), tex = e.dataset.tex.replace(/\\(den|pot|orb|ene)\{/g, (_, k) => (blok ? `\\textcolor{${warna[k]}}{` : "{"));
      root.katex.render(tex, e, { displayMode: blok, throwOnError: false, macros: { ...macros } });
    });
  }
  function navigasi() {
    const nav = document.querySelector(".jalur:not(.saja)"); if (!nav) return;
    const ad = [...document.querySelectorAll(".adegan")], rel = nav.querySelector(".rel"), kini = nav.querySelector(".kini > span"), n = ad.length, pos = (i) => 2 + 96 * i / (n - 1);
    const E = (u) => 19 - 11 * Math.cos(u * n * .9) * Math.cos(u * 2.3 + .4);
    let d = ""; for (let i = 0; i <= 200; i++) d += (i ? "L" : "M") + (i / 2) + " " + E(i / 200).toFixed(2);
    rel.innerHTML = `<svg viewBox="0 0 100 38" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="#ffc914" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`;
    const bulat = document.createElement("i"); bulat.style.cssText = "position:absolute;width:16px;height:16px;margin:-8px;border-radius:50%;background:#ffc914;border:3px solid #fff;pointer-events:none;transition:left .35s,top .35s"; 
    ad.forEach((s, i) => { const a = document.createElement("a"); a.className = "titik-nav"; a.href = "#" + s.id; a.style.left = pos(i) + "%"; const t = s.querySelector("h3").textContent; a.title = t; a.setAttribute("aria-label", t);
      a.innerHTML = `<i style="position:absolute;left:50%;top:${E(pos(i) / 100) / 38 * 100}%;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:#fff"></i>`; rel.append(a); });
    rel.append(bulat);
    const cek = () => { let k = 0; ad.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) k = i; }); bulat.style.left = pos(k) + "%"; bulat.style.top = E(pos(k) / 100) / 38 * 100 + "%"; const kd = document.getElementById("kode"), diKode = kd && kd.getBoundingClientRect().top < innerHeight * .4; kini.textContent = diKode ? "Runutan dan kode" : ad[k].dataset.nama || ad[k].querySelector("h3").textContent; const t = nav.querySelector(".ke-kode"); if (t) { if (diKode) t.setAttribute("aria-current", "location"); else t.removeAttribute("aria-current"); } };
    addEventListener("scroll", cek, { passive: true }); cek();
    const b = nav.querySelector("button"), lbl = () => { b.textContent = main ? "Jeda animasi" : "Jalankan animasi"; }; b.addEventListener("click", () => { main = !main; lbl(); }); lbl();
  }
  function salin() {
    document.querySelectorAll(".salin").forEach((b) => b.addEventListener("click", async () => {
      const kode = b.parentElement.querySelector("code"), kabar = (s) => { b.textContent = s; setTimeout(() => (b.textContent = "Salin kode"), 2000); };
      try { await navigator.clipboard.writeText(kode.textContent); kabar("Kode tersalin"); }
      catch { getSelection().selectAllChildren(kode); kabar("Tekan Ctrl+C"); }
    }));
  }
  /* Lompat langsung ke bagian kode, dan luruskan lagi setelah rumus serta huruf selesai dimuat */
  function lompat() {
    const ke = () => { const s = location.hash && document.getElementById(location.hash.slice(1)); if (s) s.scrollIntoView({ behavior: "instant" }); };
    document.querySelectorAll('.jalur a[href="#kode"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); history.replaceState(null, "", "#kode"); ke(); }));
    let digeser = false; ["wheel", "touchstart", "keydown", "pointerdown"].forEach((n) => addEventListener(n, () => (digeser = true), { once: true, passive: true }));
    const lurus = () => { if (!digeser) requestAnimationFrame(ke); };
    /* Tinggi halaman masih berubah selama rumus, huruf, dan kanvas dimuat; ikuti sampai 5 detik atau sampai pembaca menggeser */
    if (location.hash) { const ro = new ResizeObserver(lurus); ro.observe(document.body); addEventListener("load", () => { lurus(); setTimeout(() => ro.disconnect(), 5000); }); }
  }
  addEventListener("DOMContentLoaded", () => { salin(); lompat(); navigasi(); rumus(); if (document.fonts) document.fonts.ready.then(() => semua.forEach((s) => (s.kotor = true))); });

  /* Peta kontur kerapatan pada pembuka: kisi atom persegi, penunjuk = atom tambahan */
  function pembuka(id) {
    const s = new Panggung(id, { isi: true, hidup: true }); let m = null;
    const wadah = document.getElementById(id);
    wadah.addEventListener("pointermove", (e) => { const r = s.kanvas.getBoundingClientRect(); m = [e.clientX - r.left, e.clientY - r.top]; });
    wadah.addEventListener("pointerleave", () => (m = null));
    let ax = 0, ay = 0, am = 0;
    s.gambar = (g, w, h, t) => {
      const c = 6, nx = Math.ceil(w / c) + 1, ny = Math.ceil(h / c) + 1, f = new Float32Array(nx * ny), a = Math.max(120, Math.min(190, w / 7)), buka = Math.min(1, t / 2.6 + (main ? .15 : 1)), e = 1 - (1 - buka) ** 3;
      const tg = m || [w * (.74 + .1 * Math.sin(t * .37)), h * (.42 + .17 * Math.cos(t * .29))]; ax += (tg[0] - ax) * (ax ? .08 : 1); ay += (tg[1] - ay) * (ay ? .08 : 1); am = 1;
      const at = []; for (let i = -1; i * a < w + a; i++) for (let j = -1; j * a < h + a; j++) { at.push([i * a + a / 2, j * a + a / 2, 1.5, .23]); at.push([i * a + a, j * a + a / 2, .85, .17]); at.push([i * a + a / 2, j * a + a, .85, .17]); }
      at.push([ax, ay, 1.35 * am, .27]);
      for (const [x, y, z, q] of at) {
        const dx0 = x - ax, dy0 = y - ay, rr = Math.hypot(dx0, dy0) + 1, dor = x === ax ? 0 : 26 * Math.exp(-rr * rr / (a * a * 1.1)), X = x + dx0 / rr * dor, Y = y + dy0 / rr * dor;
        const R = a * q * (1.6 - .6 * e) * 2.6, i0 = Math.max(0, Math.floor((X - R * 1.7) / c)), i1 = Math.min(nx - 1, Math.ceil((X + R * 1.7) / c)), j0 = Math.max(0, Math.floor((Y - R * 1.7) / c)), j1 = Math.min(ny - 1, Math.ceil((Y + R * 1.7) / c)), k = 1 / (a * q * (1.6 - .6 * e));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f[j * nx + i] += z * Math.exp(-Math.hypot(i * c - X, j * c - Y) * k);
      }
      g.strokeStyle = W.tinta;
      for (let i = 0; i < 15; i++) { const lv = .16 * 1.24 ** i; g.globalAlpha = .3 + i * .045; g.lineWidth = i % 4 === 3 ? 2.2 : 1.1; kontur(g, f, nx, ny, lv, c, c); } g.globalAlpha = 1;
    };
  }
  root.Lab = { Panggung, W, fmt, ribu, tulis, sumbu, garis, isi, bola, panah, kotakPotong, campur, kontur, Kamera, pembuka, get main() { return main; } };
})(window);
