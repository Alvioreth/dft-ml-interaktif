/* Adegan halaman DFT */
(function () {
  "use strict";
  const { Panggung, W, fmt, ribu, tulis, sumbu, garis, isi, bola, panah, kotakPotong, campur, Kamera } = Lab, F = Fisika, PI = Math.PI;
  const linsp = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const pangkat = (n) => String(n).replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).replace("-", "⁻");
  const adegan = {};
  Lab.pembuka("pembuka");

  adegan.banyak = () => {
    const s = new Panggung("p-banyak", { tinggi: 430, tinggiHp: 520, hidup: true }); let N = 4; const el = [], rnd = F.acak(5);
    const tambah = () => { while (el.length < N) el.push({ x: rnd() * .8 + .1, y: rnd() * .8 + .1, u: 0, v: 0 }); el.length = N; };
    s.geser("Jumlah elektron", 1, 30, 1, N, (v) => v + "", (v) => { N = v; tambah(); }); tambah();
    s.gambar = (g, w, h, t, dt) => {
      const sempit = w < 560, k = sempit ? { x: 16, y: 16, w: w - 32, h: h - 235 } : { x: 20, y: 20, w: w * .5, h: h - 40 }, inti = [[.32, .5], [.68, .5]];
      for (let q = 0; q < 2; q++) for (const a of el) {
        let fx = 0, fy = 0; for (const b of el) if (a !== b) { const x = a.x - b.x, y = a.y - b.y, r = x * x + y * y + .002; fx += .012 * x / r ** 1.5 * .35; fy += .012 * y / r ** 1.5 * .35; }
        for (const [p, m] of inti) { const x = a.x - p, y = a.y - m, r = x * x + y * y + .012; fx -= .02 * x / r ** 1.5 * .6; fy -= .02 * y / r ** 1.5 * .6; }
        fx += .1 * (Math.max(0, .06 - a.x) - Math.max(0, a.x - .94)) * 90; fy += .1 * (Math.max(0, .06 - a.y) - Math.max(0, a.y - .94)) * 90;
        a.u = Math.max(-.7, Math.min(.7, a.u + fx * dt)); a.v = Math.max(-.7, Math.min(.7, a.v + fy * dt)); a.x = Math.max(.02, Math.min(.98, a.x + a.u * dt / 2)); a.y = Math.max(.02, Math.min(.98, a.y + a.v * dt / 2));
      }
      g.strokeStyle = W.kisi; g.strokeRect(k.x, k.y, k.w, k.h); const P = (a) => [k.x + a.x * k.w, k.y + a.y * k.h];
      for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const [a, b] = P(el[i]), [c, d] = P(el[j]), r = Math.hypot(a - c, b - d); g.globalAlpha = Math.min(.75, 45 / r / Math.sqrt(N / 4 + 1)); g.strokeStyle = W.energi; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.globalAlpha = 1;
      for (const [x, y] of inti) { bola(g, k.x + x * k.w, k.y + y * k.h, 13, W.putih); tulis(g, "+", k.x + x * k.w, k.y + y * k.h + 1, { warna: W.tinta, rata: "center", dasar: "middle", tebal: 800, px: 18 }); }
      for (const a of el) bola(g, ...P(a), 7, W.rapat);
      const q = sempit ? { x: 20, y: h - 190, w: w - 40, h: 150 } : { x: k.x + k.w + 40, y: 70, w: w - k.w - 85, h: h - 160 }, e = 3 * N, L = q.w / 92;
      tulis(g, "Banyak angka yang disimpan", q.x, q.y - 14, { px: 14 });
      [["Fungsi gelombang", e, W.orbital], ["Kerapatan elektron", 3, W.rapat]].forEach(([nm, p, c], i) => { const y = q.y + 24 + i * Math.min(100, q.h * .45); tulis(g, nm, q.x, y, { px: 15, tebal: 600 }); g.fillStyle = c; g.fillRect(q.x, y + 10, p * L, 26); tulis(g, "10" + pangkat(p), Math.min(q.x + p * L + 8, q.x + q.w - 40), y + 29, { px: 16, tebal: 700, warna: W.putih, halo: true }); });
      const x80 = q.x + 80 * L; g.setLineDash([4, 4]); g.strokeStyle = W.redup; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x80, q.y + 4); g.lineTo(x80, q.y + q.h); g.stroke(); g.setLineDash([]); tulis(g, "atom di alam semesta", x80 + 6, q.y + q.h + 16, { px: 13, rata: "right" });
    };
    const lama = s.gambar; s.gambar = (...a) => { lama(...a); s.baca(`<b>${N}</b> elektron punya ${N * (N - 1) / 2} pasang tolakan. Fungsi gelombangnya butuh <b>10${pangkat(3 * N)}</b> angka, kerapatannya tetap 1.000 angka.`); };
  };

  adegan.kerapatan = () => {
    const s = new Panggung("p-kerapatan", { tinggi: 460, tinggiHp: 400 }), x = Float64Array.from(linsp(-6, 6, 241)), kx = linsp(-4.8, 4.8, 9);
    const pra = { satu: kx.map((q) => 3 * q * q / 23), dua: [3, 1.2, -.4, 1.4, 2.2, 1.4, -.4, 1.2, 3], miring: [3, 1.6, 1, .2, .6, .4, -1, .4, 3] }; let y = pra.satu.slice(), tuju = null, psi, eps, v;
    const lagrange = (q) => { if (q <= kx[0]) return y[0] + (kx[0] - q) * 2.4; if (q >= kx[8]) return y[8] + (q - kx[8]) * 2.4; const i = Math.min(7, Math.floor((q - kx[0]) / 1.2)), t = (q - kx[i]) / 1.2, a = y[Math.max(0, i - 1)], b = y[i], c = y[i + 1], d = y[Math.min(8, i + 2)]; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
    const hit = () => { v = x.map(lagrange); const r = F.schrodinger(x, v, 1); psi = r.psi[0]; eps = r.eps[0]; }; hit();
    const c = s.pilih("Bentuk awal", [["satu", "Satu sumur"], ["dua", "Dua sumur"], ["miring", "Tidak simetris"]], "satu", (k) => { tuju = pra[k]; s.hidup = true; if (!Lab.main) { y = tuju.slice(); tuju = null; hit(); } });
    let S, pil = -1; s.seret((a, b) => { pil = kx.findIndex((q, i) => Math.hypot(S.X(q) - a, S.Y(y[i]) - b) < 30); if (pil < 0) return false; tuju = null; c.atur(null); }, (a, b) => { const lo = S.o[0], hi = S.o[1]; y[pil] = Math.max(-1.8, Math.min(3.6, lo + (S.k.y + S.k.h - b) / S.k.h * (hi - lo))); hit(); });
    s.gambar = (g, w, h, t, dt) => {
      if (tuju) { let d = 0; y = y.map((q, i) => { const u = q + (tuju[i] - q) * .12; d += Math.abs(tuju[i] - u); return u; }); if (d < .01) { tuju = null; s.hidup = false; } hit(); }
      const k = { x: 26, y: 34, w: w - 52, h: h - 70 }; S = sumbu(g, k, { x: [-6, 6], y: [-2, 4.2], lx: "posisi" }); S.k = k; S.o = [-2, 4.2];
      const n = Array.from(psi, (p) => 2 * p * p), R = { X: S.X, Y: (q) => k.y + k.h - q * k.h * .52 };
      isi(g, x, n, R, 0, "rgba(255,201,20,.42)"); garis(g, x, n, R, W.rapat, 3);
      kotakPotong(g, k, () => garis(g, x, v, S, W.potensial, 3));
      kx.forEach((q, i) => bola(g, S.X(q), S.Y(y[i]), i === pil ? 11 : 9, W.potensial, W.putih));
      tulis(g, "potensial", S.X(-5.6), S.Y(3.75), { warna: W.potensial, tebal: 700, px: 15, halo: true }); let m = 0; n.forEach((q, i) => { if (q > n[m]) m = i; }); tulis(g, "kerapatan", S.X(x[m]), R.Y(n[m]) - 10, { warna: W.rapat, tebal: 700, px: 15, rata: "center", halo: true });
      let ka = 0; n.forEach((q, i) => { if (x[i] > 0) ka += q * .05; }); s.baca(`Dua elektron, energi keadaan dasar <b>${fmt(2 * eps)}</b> hartree. Sebanyak ${fmt(100 * ka / 2, 0)}% kerapatan ada di sisi kanan.`);
    };
  };

  adegan.variasi = () => {
    const s = new Panggung("p-variasi", { tinggi: 420, tinggiHp: 560 }); let la = Math.log(3.2), cari = false;
    const sl = s.geser("Kesempitan awan (α)", -2, 2, .01, la, (v) => fmt(Math.exp(v)), (v) => { la = v; cari = false; });
    s.tombol("Cari minimum", () => { cari = true; s.hidup = true; if (!Lab.main) la = 0; }, true); const x = linsp(-4, 4, 161), al = linsp(-2, 2, 121);
    s.gambar = (g, w, h, t, dt) => {
      const a = Math.exp(la), T = a / 4, V = 1 / (4 * a); if (cari) { la -= 2.2 * dt * (T - V) / (T + V); if (Math.abs(la) < .004) { la = 0; cari = false; s.hidup = false; } sl.atur(la); }
      const st = w < 560, k = st ? { x: 24, y: 34, w: w - 48, h: h * .36 } : { x: 24, y: 40, w: w * .44, h: h - 90 }, q = st ? { x: 46, y: h * .55, w: w - 66, h: h * .33 } : { x: w * .5 + 40, y: 40, w: w * .5 - 64, h: h - 90 };
      const S = sumbu(g, k, { x: [-4, 4], y: [0, 1.7], lx: "posisi" }), n = x.map((u) => Math.sqrt(a / PI) * Math.exp(-a * u * u)); kotakPotong(g, k, () => { garis(g, x, x.map((u) => u * u * .2), S, W.potensial, 2.5); isi(g, x, n, S, 0, "rgba(255,201,20,.42)"); garis(g, x, n, S, W.rapat, 3); }); garis(g, x, x.map((u) => Math.exp(-u * u) / Math.sqrt(PI)), S, W.putih, 1.5, [5, 5]);
      tulis(g, "putus-putus: kerapatan sebenarnya", k.x + 6, k.y + 14, { px: 13 });
      const R = sumbu(g, q, { x: [-2, 2], y: [0, 2.1], ty: [0, .5, 1, 1.5, 2], tx: [[-1.386, "0,25"], [0, "1"], [1.386, "4"]], lx: "α", ly: "Energi (hartree)" });
      kotakPotong(g, q, () => { garis(g, al, al.map((u) => Math.exp(u) / 4), R, W.orbital, 2, [6, 4]); garis(g, al, al.map((u) => Math.exp(-u) / 4), R, W.potensial, 2, [6, 4]); garis(g, al, al.map((u) => (Math.exp(u) + Math.exp(-u)) / 4), R, W.energi, 3.2); });
      tulis(g, "kinetik", R.X(1.95), R.Y(1.42), { warna: W.orbital, rata: "right", halo: true, tebal: 600 }); tulis(g, "potensial", R.X(-1.95), R.Y(1.42), { warna: W.potensial, halo: true, tebal: 600 }); tulis(g, "total", R.X(0), R.Y(.62), { warna: W.energi, rata: "center", halo: true, tebal: 700 });
      bola(g, R.X(la), R.Y(T + V), 9, W.rapat, W.putih); s.baca(`Kinetik ${fmt(T, 3)} + potensial ${fmt(V, 3)} = <b>${fmt(T + V, 3)} hartree</b>, yaitu ${T + V < .5005 ? "tepat di dasar" : fmt(T + V - .5, 3) + " di atas energi keadaan dasar"}.`);
    };
  };

  adegan.kohnsham = () => {
    const s = new Panggung("p-kohnsham", { tinggi: 470, tinggiHp: 640 }), Rs = linsp(0, 6, 25); let data = null, i = 8, suku = "total";
    const nama = { total: "Total", Ts: "Kinetik", Eext: "Tarikan inti", EH: "Hartree", Ex: "Pertukaran", Enn: "Tolakan inti" };
    s.geser("Jarak antarinti", 0, 24, 1, i, (v) => fmt(Rs[v]) + " bohr", (v) => (i = v)); s.pilih("Suku energi", Object.entries(nama), "total", (k) => (suku = k));
    s.gambar = (g, w, h) => {
      if (!data) data = Rs.map((R) => { const k = new F.KS1D([{ x: -R / 2, Z: 1 }, { x: R / 2, Z: 1 }], 2, { N: 141, L: 10, simetri: true }).selesaikan(.5, 1e-6); return { k, e: k.energi() }; });
      const st = w < 560, { k, e } = data[i], A = st ? { x: 20, y: 36, w: w - 40, h: h * .37 } : { x: 24, y: 40, w: w * .46, h: h - 84 }, B = st ? { x: 50, y: h * .55, w: w - 66, h: h * .35 } : { x: w * .5 + 58, y: 40, w: w * .5 - 82, h: h - 100 };
      const S = sumbu(g, A, { x: [-8, 8], y: [-1.6, 1.1], lx: "posisi (bohr)" }), D = { X: S.X, Y: (v) => S.Y(-1.55 + v * 1.9) };
      kotakPotong(g, A, () => { garis(g, k.x, k.vext, S, W.potensial, 1.5, [5, 4]); garis(g, k.x, k.veff, S, W.potensial, 3); isi(g, k.x, k.nout, D, 0, "rgba(255,201,20,.45)"); garis(g, k.x, k.nout, D, W.rapat, 3); garis(g, k.x, k.psi[0].map((v) => k.eps[0] + v * .8), S, W.orbital, 2.5); garis(g, [-8, 8], [k.eps[0], k.eps[0]], S, W.energi, 1.5, [3, 4]); });
      tulis(g, "orbital di tingkat energinya", S.X(-7.7), S.Y(k.eps[0]) - 8, { warna: W.orbital, px: 13, halo: true }); tulis(g, "potensial efektif (tipis: dari inti saja)", S.X(-7.7), S.Y(.92), { warna: W.potensial, px: 13, halo: true });
      for (const c of k.ion) bola(g, S.X(c.x), S.Y(-1.55), 7, W.putih);
      const ys = data.map((d) => d.e[suku]), lo = Math.min(...ys), hi = Math.max(...ys), m = (hi - lo) * .12 + .01, P = sumbu(g, B, { x: [0, 6], y: [lo - m, hi + m], tx: [0, 2, 4, 6].map((v) => [v, v + ""]), ty: linsp(lo, hi, 5), dy: 2, lx: "jarak antarinti (bohr)", ly: nama[suku] + " (hartree)" });
      garis(g, Rs, ys, P, suku === "total" ? W.energi : W.putih, 3); bola(g, P.X(Rs[i]), P.Y(ys[i]), 9, W.rapat, W.putih);
      const im = data.reduce((a, d, j) => (d.e.total < data[a].e.total ? j : a), 0); if (suku === "total") { bola(g, P.X(Rs[im]), P.Y(ys[im]), 5, W.energi, W.putih); tulis(g, "jarak ikatan", P.X(Rs[im]), P.Y(ys[im]) + 22, { rata: "center", px: 13, halo: true }); }
      const arti = { total: "Dasar kurva total adalah panjang ikatan.", Ts: "Turun saat orbital melebar ke dua inti sekaligus.", Eext: "Makin negatif saat elektron dekat dengan kedua inti.", EH: "Tolakan antarawan elektron, naik saat atom berimpit.", Ex: "Selalu negatif: elektron berspin sama saling menghindar.", Enn: "Tolakan inti dengan inti, mencegah atom runtuh." };
      s.baca(`${nama[suku]} = <b>${fmt(ys[i], 3)} hartree</b> pada jarak ${fmt(Rs[i])} bohr. ${arti[suku]}`);
    };
  };

  adegan.scf = () => {
    const s = new Panggung("p-scf", { tinggi: 520, tinggiHp: 700, hidup: true }); let jen = "4", beta = .3, tol = 6, teb = "kiri", K, jalan = false, jam = 0, fase = 0, selesai = false;
    const susun = { 2: [[-2, 2], [2, 2]], 4: [[-6, 2], [-2, 2], [2, 2], [6, 2]], 6: [[-7.5, 1], [-4.5, 1], [-1.5, 1], [1.5, 1], [4.5, 1], [7.5, 1]] };
    const ulang = () => { const a = susun[jen]; K = new F.KS1D(a.map(([x, Z]) => ({ x, Z })), a.reduce((q, c) => q + c[1], 0), { L: 12, N: 161, tebakan: teb }); jalan = false; jam = fase = 0; selesai = false; tb.textContent = "Jalankan"; };
    const tb = s.tombol("Jalankan", (b) => { if (selesai || K.iter >= 80) { ulang(); } jalan = !jalan; b.textContent = jalan ? "Berhenti" : "Jalankan"; }, true);
    s.tombol("Satu langkah", () => { if (!selesai) maju(); }); s.tombol("Ulangi", ulang);
    s.geser("mixing_beta", .05, 1, .05, beta, (v) => fmt(v), (v) => (beta = v)); s.geser("conv_thr", 2, 9, 1, tol, (v) => "10" + pangkat(-v), (v) => { tol = v; selesai = K.galat < 10 ** -tol; });
    s.pilih("Atom", [["2", "2"], ["4", "4"], ["6", "6"]], jen, (v) => { jen = v; ulang(); }); s.pilih("Tebakan awal", [["atom", "Atom bebas"], ["rata", "Rata"], ["kiri", "Menumpuk di kiri"]], teb, (v) => { teb = v; ulang(); });
    const maju = () => { K.langkah(beta); selesai = K.galat < 10 ** -tol; if (selesai || K.iter >= 80) { jalan = false; tb.textContent = "Jalankan lagi"; } }; ulang();
    s.gambar = (g, w, h, t, dt) => {
      if (jalan) { jam += dt || (Lab.main ? 0 : .05); if (!Lab.main) s.ulang(); fase = Math.min(3, Math.floor(jam / .13)); if (jam > .52) { jam = 0; maju(); } } else fase = -1;
      const st = w < 640, lb = st ? w - 40 : w * .6 - 30, A = { x: 22, y: 86, w: lb, h: st ? 190 : h * .36 }, V = { x: 22, y: A.y + A.h + 34, w: lb, h: st ? 130 : h - A.y - A.h - 76 }, G = st ? { x: 54, y: V.y + V.h + 62, w: w - 72, h: h - V.y - V.h - 112 } : { x: w * .6 + 58, y: 96, w: w * .4 - 80, h: h - 158 };
      const lk = ["Kerapatan masuk", "Potensial", "Orbital", "Kerapatan keluar"], wn = [W.rapat, W.potensial, W.orbital, W.putih], lw = (w - 44) / 4; huruf(g, st);
      lk.forEach((n, i) => { const on = fase === i, x = 22 + i * lw; g.fillStyle = on ? wn[i] : "#1a2e55"; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + lw - 14, 18); g.lineTo(x + lw - 3, 36); g.lineTo(x + lw - 14, 54); g.lineTo(x, 54); g.lineTo(x + 11, 36); g.fill(); tulis(g, st ? ["n masuk", "v", "ψ", "n keluar"][i] : n, x + lw / 2, 41, { rata: "center", px: st ? 12.5 : 14, tebal: 600, warna: on ? W.tinta : wn[i] }); });
      const nm = Math.max(...K.n, ...K.nout, .4) * 1.12, S = sumbu(g, A, { x: [-12, 12], y: [0, nm] });
      isi(g, K.x, K.n, S, 0, "rgba(255,201,20,.42)"); garis(g, K.x, K.n, S, W.rapat, 3); garis(g, K.x, K.nout, S, W.putih, 2, [6, 4]); tulis(g, "kerapatan masuk (kuning) dan keluar (putih)", A.x + 8, A.y + 15, { px: 13, halo: true });
      const vm = Math.min(...K.veff), S2 = sumbu(g, V, { x: [-12, 12], y: [vm * 1.08 - .1, Math.max(.35, ...K.eps) + .5], lx: "posisi (bohr)" }), a = (Math.max(.35, ...K.eps) + .5 - vm) * .1;
      kotakPotong(g, V, () => { garis(g, K.x, K.veff, S2, W.potensial, 3); for (let j = 0; j < K.nocc; j++) { garis(g, [-12, 12], [K.eps[j], K.eps[j]], S2, W.energi, 1, [3, 5]); garis(g, K.x, K.psi[j].map((q) => K.eps[j] + a * q), S2, W.orbital, 2); } }); for (const c of K.ion) bola(g, S2.X(c.x), V.y + V.h, 6, W.putih); tulis(g, "potensial efektif dan orbital terisi", V.x + 8, V.y + 15, { px: 13, halo: true });
      const nx = Math.max(20, K.riwayat.length), P = sumbu(g, G, { x: [0, nx], y: [-9.3, .6], ty: [0, -2, -4, -6, -8].map((q) => [q, "10" + pangkat(q)]), tx: [0, Math.round(nx / 2), nx].map((q) => [q, q + ""]), lx: "iterasi", ly: "Galat kerapatan" });
      garis(g, [0, nx], [-tol, -tol], P, W.rapat, 1.5, [6, 4]); tulis(g, "conv_thr", G.x + G.w - 4, P.Y(-tol) - 6, { warna: W.rapat, rata: "right", px: 13 }); const lr = K.riwayat.map((q) => Math.log10(q + 1e-12)); garis(g, lr.map((_, i) => i), lr, P, W.energi, 3); bola(g, P.X(lr.length - 1), P.Y(lr[lr.length - 1]), 6, W.energi, W.putih);
      const r = K.riwayat, macet = K.iter > 14 && K.galat > .3; s.baca(selesai ? `<b>Konvergen setelah ${K.iter} iterasi.</b> Energi total ${fmt(K.energi().total, 4)} hartree. Kerapatan masuk dan keluar sudah berimpit.` : macet ? `Iterasi ${K.iter}: <b>muatan berayun</b> dan galat tidak turun. Kecilkan mixing_beta, lalu tekan Ulangi.` : `Iterasi ${K.iter}. Galat kerapatan ${fmt(r[r.length - 1], 6)}. ${jalan ? "" : "Tekan Jalankan untuk memulai siklus."}`);
    };
    function huruf() {}
  };

  adegan.xc = () => {
    const s = new Panggung("p-xc", { tinggi: 440, tinggiHp: 400 }); let mode = "pbe", u = 1, r = 3.8;
    s.pilih("Tampilkan", [["pbe", "Koreksi gradien PBE"], ["d3", "Koreksi dispersi D3"]], mode, (v) => { mode = v; a.el.hidden = v !== "pbe"; b.el.hidden = v === "pbe"; });
    const a = s.geser("Gradien tereduksi s", 0, 5, .05, u, (v) => fmt(v), (v) => (u = v)), b = s.geser("Jarak antaratom", 2.9, 8, .02, r, (v) => fmt(v) + " Å", (v) => (r = v)); b.el.hidden = true;
    const re = (x) => 260 * Math.exp(-2.35 * x) * 9, d = (x) => -100 / x ** 6 / (1 + 6 * (x / (1.217 * 3.1)) ** -14);
    s.gambar = (g, w, h) => {
      const k = { x: 56, y: 42, w: w - 80, h: h - 100 };
      if (mode === "pbe") {
        const x = linsp(0, 5, 200), S = sumbu(g, k, { x: [0, 5], y: [.9, 1.95], tx: [0, 1, 2, 3, 4, 5].map((v) => [v, v + ""]), ty: [1, 1.2, 1.4, 1.6, 1.8], lx: "s (makin besar, kerapatan makin cepat berubah)", ly: "Faktor peningkat pertukaran" });
        g.fillStyle = "rgba(255,201,20,.16)"; g.fillRect(S.X(0), k.y, S.X(3) - S.X(0), k.h); tulis(g, "rentang penting untuk atom dan padatan", S.X(1.5), k.y + 18, { rata: "center", px: 13, warna: W.rapat });
        garis(g, [0, 5], [1.804, 1.804], S, W.redup, 1.5, [5, 5]); tulis(g, "batas atas 1,804", S.X(4.95), S.Y(1.83), { rata: "right", px: 13 }); garis(g, [0, 5], [1, 1], S, W.potensial, 3); garis(g, x, x.map((q) => F.Fx(q)), S, W.energi, 3.5); tulis(g, "LDA", S.X(4.6), S.Y(1.03), { warna: W.potensial, tebal: 700, px: 16 }); tulis(g, "PBE", S.X(4.6), S.Y(F.Fx(4.6)) + 28, { warna: W.energi, tebal: 700, px: 16 });
        bola(g, S.X(u), S.Y(F.Fx(u)), 9, W.rapat, W.putih); s.baca(`Pada s = ${fmt(u)}, PBE memperkuat energi pertukaran setempat sebesar <b>${fmt(100 * (F.Fx(u) - 1), 1)}%</b> dibanding LDA. Kalau kerapatan rata (s = 0), keduanya sama.`);
      } else {
        const x = linsp(2.9, 8, 260), S = sumbu(g, k, { x: [2.9, 8], y: [-26, 26], tx: [3, 4, 5, 6, 7, 8].map((v) => [v, v + ""]), ty: [-20, -10, 0, 10, 20], dy: 0, lx: "jarak (Å)", ly: "Energi pasangan, model (meV)" }), sk = 1000;
        kotakPotong(g, k, () => { garis(g, x, x.map((q) => re(q) * 10), S, W.potensial, 2.5, [7, 5]); garis(g, x, x.map((q) => d(q) * sk), S, W.rapat, 2.5, [7, 5]); garis(g, x, x.map((q) => re(q) * 10 + d(q) * sk), S, W.energi, 3.5); }); garis(g, [2.9, 8], [0, 0], S, W.redup, 1.5);
        tulis(g, "tanpa dispersi: hanya tolakan", S.X(4.35), S.Y(12), { warna: W.potensial, px: 14 }); tulis(g, "suku D3, sebanding −C₆/r⁶", S.X(4.7), S.Y(-13), { warna: W.rapat, px: 14 }); tulis(g, "jumlah: ada lembah ikatan lemah", S.X(5.2), S.Y(3), { warna: W.energi, px: 14 });
        const e = re(r) * 10 + d(r) * sk; bola(g, S.X(r), Math.max(k.y, Math.min(k.y + k.h, S.Y(e))), 9, W.rapat, W.putih); s.baca(`Pada ${fmt(r)} Å: tolakan ${fmt(re(r) * 10, 1)} meV, dispersi ${fmt(d(r) * sk, 1)} meV, jumlah <b>${fmt(e, 1)} meV</b>. Tanpa dispersi, dua molekul ini tidak akan saling menempel.`);
      }
    };
  };

  adegan.bloch = () => {
    const s = new Panggung("p-bloch", { tinggi: 400, tinggiHp: 360, hidup: true }); let k = .25, setara = true; s.geser("k (satuan π/a)", 0, 2, .01, k, (v) => fmt(v), (v) => (k = v)); s.tombol("Gelombang setara", (b) => { setara = !setara; b.setAttribute("aria-pressed", setara); }).setAttribute("aria-pressed", true);
    s.gambar = (g, w, h, t) => {
      const M = w < 560 ? 7 : 11, a = w / M, cy = h * .47, A = h * .32, f = t * 1.4, x = linsp(0, w, Math.round(w / 1.5)), S = { X: (v) => v, Y: (v) => cy - v * A }, n0 = Math.floor(M / 2), ph = (X, q) => Math.cos(PI * q * (X / a - .5 - n0) - f), u = (X) => { const z = ((X / a) % 1 + 1) % 1 - .5; return Math.exp(-z * z * 34) * .95 + .1; };
      g.strokeStyle = W.kisi; for (let i = 0; i <= M; i++) { g.beginPath(); g.moveTo(i * a, 20); g.lineTo(i * a, h - 48); g.stroke(); } garis(g, x, x.map((X) => ph(X, k)), S, W.potensial, 2); if (setara && k !== 1) garis(g, x, x.map((X) => ph(X, k - 2)), S, W.putih, 1.6, [5, 5]);
      const y = x.map((X) => ph(X, k) * u(X)); isi(g, x, y, S, 0, "rgba(195,155,255,.35)"); garis(g, x, y, S, W.orbital, 3);
      for (let i = 0; i < M; i++) { const X = (i + .5) * a, v = ph(X, k); if (setara) bola(g, X, S.Y(v), 5, W.rapat); bola(g, X, h - 26, 11, v > 0 ? campur(W.tinta, W.rapat, v) : campur(W.tinta, W.energi, -v), W.putih); }
      tulis(g, "fase e^(ikx)", 12, 22, { warna: W.potensial, tebal: 600, halo: true }); tulis(g, "orbital Bloch", 112, 22, { warna: W.orbital, tebal: 600, halo: true });
      const l = k < .005 ? "tak hingga" : fmt(2 / k, 1) + " sel"; s.baca(k <= 1 ? `Panjang gelombang <b>${l}</b>. ${k === 0 ? "Semua sel sefase, ini titik Γ." : k === 1 ? "Sel bertetangga berlawanan tanda, ini tepi zona." : "Fase berputar " + fmt(180 * k, 0) + "° tiap pindah satu sel."}` : `k = ${fmt(k)} ada di luar zona pertama. Gelombang dengan k = <b>${fmt(k - 2)}</b> memberi nilai sama di setiap atom, jadi keduanya keadaan yang sama.`);
    };
  };

  adegan.kisibalik = () => {
    const s = new Panggung("p-kisibalik", { tinggi: (w) => (w < 640 ? 760 : Math.min(560, w * .5)) }), pra = { persegi: [[1, 0], [0, 1]], panjang: [[1.45, 0], [0, .9]], heksa: [[1, 0], [.5, Math.sqrt(3) / 2]], miring: [[1.1, .1], [.35, 1]] };
    let a = pra.heksa.map((v) => v.slice()), lk = 4, zona = 1, tw = 1, tuju = null, pil = -1, geo = {}; const T = Date.now;
    const pr = s.pilih("Kisi", [["persegi", "Persegi"], ["panjang", "Persegi panjang"], ["heksa", "Heksagonal"], ["miring", "Miring"]], "heksa", (k) => { tuju = pra[k]; s.hidup = true; if (!Lab.main) { a = tuju.map((v) => v.slice()); tuju = null; } });
    const L = s.geser("Langkah", 1, 4, 1, lk, (v) => ["", "1. Titik kisi balik", "2. Garis ke tetangga", "3. Garis potong tegak", "4. Zona pertama"][v], (v) => { lk = v; tw = 0; s.hidup = true; auto = false; }); let auto = false, jam = 0;
    s.tombol("Putar dari awal", () => { lk = 1; tw = 0; auto = true; jam = 0; L.atur(1); s.hidup = true; if (!Lab.main) { lk = 4; tw = 1; L.atur(4); auto = false; } }, true); s.pilih("Zona yang diwarnai", [[1, "Ke-1"], [2, "Sampai ke-2"], [3, "Sampai ke-3"]], 1, (v) => { zona = v; lk = 4; tw = 1; L.atur(4); });
    s.seret((x, y) => { pil = a.findIndex((v) => Math.hypot(geo.x + v[0] * geo.s - x, geo.y - v[1] * geo.s - y) < 32); if (pil < 0) return false; tuju = null; pr.atur(null); }, (x, y) => { const v = [(x - geo.x) / geo.s, (geo.y - y) / geo.s], o = a[1 - pil], c = Math.abs(v[0] * o[1] - v[1] * o[0]), l = Math.hypot(...v); if (l > .55 && l < 1.75 && c / l / Math.hypot(...o) > .42) a[pil] = v; });
    s.gambar = (g, w, h, t, dt) => {
      if (tuju) { let d = 0; a = a.map((v, i) => v.map((c, j) => { const q = c + (tuju[i][j] - c) * .13; d += Math.abs(q - tuju[i][j]); return q; })); if (d < .002) { a = tuju.map((v) => v.slice()); tuju = null; } } tw = Math.min(1, tw + (Lab.main ? dt * 1.1 : 1)); if (auto) { jam += dt; if (jam > 1.7 && lk < 4) { lk++; tw = 0; jam = 0; L.atur(lk); } if (lk === 4 && tw === 1) auto = false; } if (!tuju && !auto && tw === 1) s.hidup = false;
      const st = w < 640, A = st ? { x: 0, y: 0, w, h: h * .42 } : { x: 0, y: 0, w: w * .44, h }, B = st ? { x: 0, y: h * .42, w, h: h * .58 } : { x: w * .44, y: 0, w: w * .56, h };
      const sa = Math.min(A.w, A.h) / 4.6; geo = { x: A.x + A.w * .4, y: A.y + A.h * .62, s: sa };
      kotakPotong(g, A, () => { for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const x = geo.x + (i * a[0][0] + j * a[1][0]) * sa, y = geo.y - (i * a[0][1] + j * a[1][1]) * sa; bola(g, x, y, 5, "#8fa6cf", null); } g.fillStyle = "rgba(255,255,255,.09)"; g.beginPath(); [[0, 0], a[0], [a[0][0] + a[1][0], a[0][1] + a[1][1]], a[1]].forEach((v, i) => g[i ? "lineTo" : "moveTo"](geo.x + v[0] * sa, geo.y - v[1] * sa)); g.fill();
        a.forEach((v, i) => { const x = geo.x + v[0] * sa, y = geo.y - v[1] * sa; panah(g, geo.x, geo.y, x, y, i ? W.potensial : W.energi, 4); bola(g, x, y, 10, i ? W.potensial : W.energi, W.putih); tulis(g, i ? "a₂" : "a₁", x + 15, y - 9, { tebal: 700, px: 17, warna: i ? W.potensial : W.energi, halo: true }); }); });
      tulis(g, "Ruang nyata: seret ujung panah", A.x + 20, A.y + 28, { px: 15, tebal: 700, warna: W.putih, halo: true });
      g.strokeStyle = W.kisi; g.lineWidth = 1.5; g.beginPath(); st ? (g.moveTo(16, B.y), g.lineTo(w - 16, B.y)) : (g.moveTo(B.x, 20), g.lineTo(B.x, h - 20)); g.stroke();
      const b = F.kisiBalik2(...a), z = F.bz2(...b), sb = Math.min(B.w, B.h) / 24, ox = B.x + B.w / 2, oy = B.y + B.h / 2 + 8, P = (v) => [ox + v[0] * sb, oy - v[1] * sb];
      kotakPotong(g, B, () => {
        if (zona > 1 && lk === 4) { const px = 4, wr = ["", "rgba(255,201,20,.55)", "rgba(69,207,224,.4)", "rgba(195,155,255,.42)"], Gs = z.G.slice(0, 30); for (let X = B.x; X < B.x + B.w; X += px) for (let Y = B.y; Y < B.y + B.h; Y += px) { const kx = (X + px / 2 - ox) / sb, ky = (oy - Y - px / 2) / sb; let n = 1; for (const G of Gs) if (kx * G[0] + ky * G[1] > (G[0] * G[0] + G[1] * G[1]) / 2) { if (++n > zona) break; } if (n <= zona) { g.fillStyle = wr[n]; g.fillRect(X, Y, px, px); } } }
        else if (lk === 4) { g.globalAlpha = tw; g.beginPath(); z.poli.forEach((v, i) => g[i ? "lineTo" : "moveTo"](...P(v))); g.closePath(); g.fillStyle = "rgba(255,201,20,.5)"; g.fill(); g.globalAlpha = 1; }
        const tet = z.pemotong; if (lk >= 2) tet.forEach((G) => { const e = lk === 2 ? tw : 1, [x, y] = P(G); g.strokeStyle = "#8fa6cf"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + (x - ox) * e, oy + (y - oy) * e); g.stroke(); });
        if (lk >= 3) tet.forEach((G) => { const e = (lk === 3 ? tw : 1) * 9 / Math.hypot(...G), m = [G[0] / 2, G[1] / 2], p = P([m[0] - G[1] * e, m[1] + G[0] * e]), q = P([m[0] + G[1] * e, m[1] - G[0] * e]); g.strokeStyle = W.potensial; g.globalAlpha = lk === 4 ? .45 : 1; g.lineWidth = 2; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); g.globalAlpha = 1; bola(g, ...P(m), 3.5, W.potensial, null); });
        for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const v = [i * b[0][0] + j * b[1][0], i * b[0][1] + j * b[1][1]], e = lk === 1 ? Math.max(0, Math.min(1, tw * 2.4 - Math.hypot(...v) / 14)) : 1; if (e > 0) bola(g, ...P(v), 4.5 * e, W.putih, null); }
        if (lk === 4) { g.beginPath(); z.poli.forEach((v, i) => g[i ? "lineTo" : "moveTo"](...P(v))); g.closePath(); g.strokeStyle = W.rapat; g.lineWidth = 3; g.globalAlpha = tw; g.stroke(); g.globalAlpha = 1; }
        b.forEach((v, i) => { panah(g, ox, oy, ...P(v), i ? W.potensial : W.energi, 3); const q = P(v); tulis(g, i ? "b₂" : "b₁", q[0] + 9, q[1] - 8, { tebal: 700, px: 17, warna: i ? W.potensial : W.energi, halo: true }); }); tulis(g, "Γ", ox - 17, oy + 18, { px: 17, tebal: 700, warna: W.putih, halo: true });
      });
      tulis(g, "Ruang balik", B.x + 20, B.y + 28, { px: 15, tebal: 700, warna: W.putih, halo: true }); const Lr = Math.abs(a[0][0] * a[1][1] - a[0][1] * a[1][0]);
      s.baca(`Luas sel nyata ${fmt(Lr)} a², luas zona <b>${fmt(z.luas)}</b> = (2π)²/${fmt(Lr)}. Zona pertama punya ${z.poli.length} sisi.`);
    };
  };

  /* Data zona 3D (koordinat dalam 2π/a) */
  const r3 = Math.sqrt(3), ZONA = {
    SC: { nama: "Kubus sederhana", a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: { Γ: [0, 0, 0], X: [0, .5, 0], M: [.5, .5, 0], R: [.5, .5, .5] }, j: ["Γ X M Γ R X", "M R"] },
    FCC: { nama: "FCC", a: [[0, .5, .5], [.5, 0, .5], [.5, .5, 0]], t: { Γ: [0, 0, 0], X: [0, 1, 0], W: [.5, 1, 0], K: [.75, .75, 0], L: [.5, .5, .5], U: [.25, 1, .25] }, j: ["Γ X W K Γ L U W L K", "U X"] },
    BCC: { nama: "BCC", a: [[-.5, .5, .5], [.5, -.5, .5], [.5, .5, -.5]], t: { Γ: [0, 0, 0], H: [0, 1, 0], N: [.5, .5, 0], P: [.5, .5, .5] }, j: ["Γ H N Γ P H", "P N"] },
    HEX: { nama: "Heksagonal", a: [[1, 0, 0], [-.5, r3 / 2, 0], [0, 0, 1.6]], t: null, f: { Γ: [0, 0, 0], M: [.5, 0, 0], K: [1 / 3, 1 / 3, 0], A: [0, 0, .5], L: [.5, 0, .5], H: [1 / 3, 1 / 3, .5] }, j: ["Γ M K Γ A L H A", "L M", "K H"] },
  };
  for (const z of Object.values(ZONA)) { z.b = F.kisiBalik3(z.a).map((v) => v.map((c) => c / 2 / PI)); z.muka = F.bz3(z.b); if (!z.t) z.t = Object.fromEntries(Object.entries(z.f).map(([k, f]) => [k, [0, 1, 2].map((c) => f[0] * z.b[0][c] + f[1] * z.b[1][c] + f[2] * z.b[2][c])])); z.R = Math.max(...z.muka.flat().map((v) => Math.hypot(...v))); }
  function gambarZona(g, z, kam, cx, cy, sk, o = {}) {
    const P = (v) => kam.pro(v, cx, cy, sk), mk = z.muka.map((f) => { const p = f.map(P), m = f.reduce((q, v) => q.map((c, i) => c + v[i] / f.length), [0, 0, 0]); return { p, d: P(m)[2] }; }).sort((x, y) => y.d - x.d);
    const jl = (p) => { g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1])); g.closePath(); };
    for (const m of mk) if (m.d >= 0) { jl(m.p); g.fillStyle = "rgba(127,149,189,.10)"; g.fill(); g.strokeStyle = "#56709f"; g.lineWidth = 1.3; g.setLineDash([4, 5]); g.stroke(); g.setLineDash([]); }
    if (o.tengah) o.tengah(P); for (const m of mk) if (m.d < 0) { jl(m.p); g.fillStyle = `rgba(143,166,207,${.08 + .13 * Math.min(1, -m.d / z.R)})`; g.fill(); g.strokeStyle = "#dbe6f8"; g.lineWidth = 2; g.stroke(); }
    if (o.atas) o.atas(P);
  }
  const ruas = (z) => z.j.flatMap((q) => { const n = q.split(" "); return n.slice(1).map((e, i) => [n[i], e]); });

  adegan.bz3 = () => {
    const s = new Panggung("p-bz3", { tinggi: 520, tinggiHp: 420, hidup: true }); let j = "FCC", G = false, u = 0, putar = true; const kam = new Kamera(s, .5, -.32);
    s.kanvas.addEventListener("pointerdown", () => (putar = false));
    s.pilih("Kisi nyata", Object.entries(ZONA).map(([k, z]) => [k, z.nama]), j, (v) => { j = v; u = 0; }); s.tombol("Titik kisi balik", (b) => { G = !G; b.setAttribute("aria-pressed", G); }).setAttribute("aria-pressed", false);
    s.gambar = (g, w, h, t, dt) => {
      const z = ZONA[j], R = ruas(z), sk = Math.min(w, h) * (G ? .27 : .41) / z.R, cx = w / 2, cy = h / 2; if (putar) kam.y += dt * .22; u = (u + dt * .45) % R.length; const [p, q] = R[Math.floor(u)], f = u % 1, tk = z.t[p].map((c, i) => c + f * (z.t[q][i] - c));
      gambarZona(g, z, kam, cx, cy, sk, { atas: (P) => {
        if (G) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const v = [0, 1, 2].map((i) => a * z.b[0][i] + b * z.b[1][i] + c * z.b[2][i]), n = Math.hypot(...v); if (!n || n > 2.05 * z.R) continue; const o = P(v), m = P([0, 0, 0]); g.strokeStyle = "rgba(69,207,224,.4)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(o[0], o[1]); g.stroke(); bola(g, o[0], o[1], 5, W.potensial); }
        g.strokeStyle = W.energi; g.lineWidth = 3.5; for (const [a, b] of R) { const c = P(z.t[a]), d = P(z.t[b]); g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke(); }
        for (const [n, v] of Object.entries(z.t)) { const c = P(v); bola(g, c[0], c[1], 5.5, W.putih); tulis(g, n, c[0] + 10, c[1] - 8, { px: 19, tebal: 800, warna: W.putih, halo: true }); } const c = P(tk); bola(g, c[0], c[1], 9, W.rapat, W.putih); } });
      s.baca(`${z.muka.length} muka. Lintasan: <b>${z.j.map((q) => q.replace(/ /g, "–")).join(" | ")}</b>. Sedang berjalan dari ${p} ke ${q}.`);
    };
  };

  adegan.pita = () => {
    const s = new Panggung("p-pita", { tinggi: 540, tinggiHp: 760, hidup: true }), z = ZONA.FCC, kam = new Kamera(s, .55, -.3), J = [["L", "Γ"], ["Γ", "X"], ["X", "W"], ["W", "K"], ["K", "Γ"]]; let bh = "GaAs", soc = 0, u = 0, tahan = false, kot; const simpan = {};
    const ks = [], xs = [], batas = [0]; { let L = 0; J.forEach(([a, b], n) => { const p = z.t[a], q = z.t[b], l = Math.hypot(...p.map((c, i) => c - q[i])), M = Math.max(8, Math.round(l * 34)); for (let i = n ? 1 : 0; i <= M; i++) { ks.push(p.map((c, d) => c + i / M * (q[d] - c))); xs.push(L + l * i / M); } L += l; batas.push(L); }); }
    const ambil = () => { const id = bh + soc; if (!simpan[id]) { const E = ks.map((k) => F.pitaTB(bh, k, soc)); let v = -99, c = 99, iv = 0, ic = 0; E.forEach((e, i) => { if (e[7] > v + 1e-6) { v = e[7]; iv = i; } if (e[8] < c - 1e-6) { c = e[8]; ic = i; } }); simpan[id] = { E, v, c, iv, ic }; } return simpan[id]; };
    s.pilih("Bahan", [["GaAs", "GaAs"], ["Si", "Silikon"]], bh, (v) => (bh = v)); s.pilih("Spin–orbit", [[0, "Mati"], [1, "Nyata"], [4, "Diperbesar 4×"]], 0, (v) => (soc = v));
    s.kanvas.addEventListener("pointerdown", (e) => { const r = s.kanvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (kot && x > kot.x - 10 && y > kot.y && y < kot.y + kot.h + 30) { tahan = true; atur(e); } }); const atur = (e) => { const r = s.kanvas.getBoundingClientRect(); u = Math.max(0, Math.min(1, (e.clientX - r.left - kot.x) / kot.w)); s.ulang(); }; s.kanvas.addEventListener("pointermove", (e) => { if (tahan) { atur(e); } }); addEventListener("pointerup", () => (tahan = false));
    s.gambar = (g, w, h, t, dt) => {
      const st = w < 640, D = ambil(), k = kot = st ? { x: 46, y: h * .46, w: w - 62, h: h * .54 - 44 } : { x: w * .4 + 52, y: 34, w: w * .6 - 76, h: h - 78 }, Lm = batas[5]; if (!tahan && !s.jeda) u = (u + dt * .055) % 1; const x0 = u * Lm; let i = xs.findIndex((x) => x >= x0); if (i < 0) i = 0;
      gambarZona(g, z, kam, st ? w / 2 : w * .2 + 6, st ? h * .22 : h / 2, (st ? h * .19 : Math.min(w * .19, h * .4)) / z.R, { atas: (P) => { g.strokeStyle = W.energi; g.lineWidth = 3; for (const [a, b] of J) { const c = P(z.t[a]), d = P(z.t[b]); g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke(); } for (const n of ["Γ", "X", "W", "K", "L"]) { const c = P(z.t[n]); bola(g, c[0], c[1], 4.5, W.putih); tulis(g, n, c[0] + 9, c[1] - 7, { px: 17, tebal: 800, warna: W.putih, halo: true }); } const c = P(ks[i]); bola(g, c[0], c[1], 9, W.rapat, W.putih); } });
      const S = sumbu(g, k, { x: [0, Lm], y: [-6, 6], ty: [-6, -4, -2, 0, 2, 4, 6].map((v) => [v, fmt(v, 0)]), tx: batas.map((b, n) => [b, ["L", "Γ", "X", "W", "K", "Γ"][n]]), ly: "Energi (eV)" });
      g.fillStyle = "rgba(255,122,92,.14)"; g.fillRect(k.x, S.Y(D.c - D.v), k.w, S.Y(0) - S.Y(D.c - D.v)); tulis(g, "celah pita", k.x + 8, (S.Y(0) + S.Y(D.c - D.v)) / 2 + 5, { warna: W.energi, tebal: 700 });
      kotakPotong(g, k, () => { for (let n = 0; n < 20; n++) garis(g, xs, D.E.map((e) => e[n] - D.v), S, n < 8 ? W.orbital : W.potensial, 2); }); bola(g, S.X(xs[D.iv]), S.Y(0), 6, W.orbital, W.putih); bola(g, S.X(xs[D.ic]), S.Y(D.c - D.v), 6, W.potensial, W.putih);
      g.strokeStyle = W.rapat; g.lineWidth = 2; g.beginPath(); g.moveTo(S.X(xs[i]), k.y); g.lineTo(S.X(xs[i]), k.y + k.h); g.stroke(); for (const e of D.E[i]) if (Math.abs(e - D.v) < 6) bola(g, S.X(xs[i]), S.Y(e - D.v), 4, W.rapat); const e = D.E[i], lang = D.iv === D.ic;
      const gm = F.pitaTB(bh, [0, 0, 0], soc); s.baca(`${bh === "Si" ? "Silikon" : bh}: celah <b>${fmt(D.c - D.v)} eV</b>, ${lang ? "langsung di Γ" : "tidak langsung"}. Di titik k ini jarak vertikalnya ${fmt(e[8] - e[7])} eV.${soc ? ` Belahan spin–orbit di Γ: ${fmt(gm[7] - gm[3])} eV.` : ""}`);
    };
  };

  adegan.lipat = () => {
    const s = new Panggung("p-lipat", { tinggi: 450, tinggiHp: 400 }); let N = 2, e = 0, tuju = null; const f = s.geser("Pelipatan", 0, 1, .01, 0, (v) => fmt(100 * v, 0) + "%", (v) => { e = v; tuju = null; }); s.pilih("Sel diperbesar", [[1, "1×"], [2, "2×"], [3, "3×"], [4, "4×"]], 2, (v) => { N = v; });
    s.tombol("Lipat atau buka", () => { tuju = e > .5 ? 0 : 1; s.hidup = true; if (!Lab.main) { e = tuju; f.atur(e); tuju = null; } }, true); const wr = [W.orbital, W.rapat, W.potensial, W.energi];
    s.gambar = (g, w, h, t, dt) => {
      if (tuju !== null) { e += Math.sign(tuju - e) * Math.min(dt * .7, Math.abs(tuju - e)); f.atur(e); if (e === tuju) { tuju = null; s.hidup = false; } } const em = e * e * (3 - 2 * e);
      const k = { x: 50, y: 40, w: w - 72, h: h - 96 }, S = sumbu(g, k, { x: [-1, 1], y: [-1.25, 1.25], tx: [[-1, "−π/a"], [0, "Γ"], [1, "π/a"]], lx: "k", ly: "Energi" }); g.fillStyle = "rgba(255,201,20,.14)"; g.fillRect(S.X(-1 / N), k.y, S.X(1 / N) - S.X(-1 / N), k.h);
      g.strokeStyle = W.rapat; g.lineWidth = 2; for (const q of [-1 / N, 1 / N]) { g.beginPath(); g.moveTo(S.X(q), k.y); g.lineTo(S.X(q), k.y + k.h); g.stroke(); } if (N > 1) tulis(g, "zona supersel", S.X(0), k.y + 17, { rata: "center", warna: W.rapat, tebal: 600, halo: true });
      for (let m = -N; m <= N; m++) { const lo = Math.max(-1, (2 * m - 1) / N), hi = Math.min(1, (2 * m + 1) / N); if (hi <= lo + 1e-9) continue; const x = linsp(lo, hi, 60), y = x.map((q) => -Math.cos(PI * q)); if (m) garis(g, x, y, S, "rgba(127,149,189,.45)", 1.5, [4, 4]); garis(g, x.map((q) => q - em * 2 * m / N), y, S, wr[Math.abs(m) % 4], 4); }
      for (const q of [-1, 1]) { const m = Math.round(q * N / 2 - (N % 2 ? 0 : 0) + 1e-9), g0 = N % 2 ? q * (N - 1) / N : q; bola(g, S.X(q - em * g0), S.Y(1), 8, W.energi, W.putih); }
      s.baca(N === 1 ? "Sel primitif: <b>satu pita</b>, zona penuh dari −π/a sampai π/a." : `Zona mengecil ${N} kali dan pitanya menjadi <b>${N} pita</b>. Puncak pita (titik merah) yang semula di tepi zona kini ${N % 2 ? "ada di tepi zona baru" : "mendarat di Γ"}.`);
    };
  };

  adegan.ecut = () => {
    const s = new Panggung("p-ecut", { tinggi: 470, tinggiHp: 640 }), a = 10.26, b1 = 2 * PI / a; let E = 20, sg = .35; const V = a ** 3 / 4;
    s.geser("ecutwfc", 4, 100, 1, E, (v) => v + " Ry", (v) => (E = v)); s.pilih("Bentuk orbital", [[.62, "Halus (Si 3p)"], [.35, "Tajam (O 2p)"], [.22, "Sangat tajam (3d)"]], sg, (v) => (sg = v));
    const asli = (x) => { let q = 0; for (const c of [.3, .7]) for (const o of [-1, 0, 1]) { const u = (x - c - o) * a; q += (c < .5 ? 1 : .75) * Math.exp(-u * u / 2 / sg / sg); } return q; }, x = linsp(0, 1, 300);
    const koef = (n) => { const G = n * b1, q = sg * Math.sqrt(2 * PI) / a * Math.exp(-G * G * sg * sg / 2); return [q * (Math.cos(2 * PI * n * .3) + .75 * Math.cos(2 * PI * n * .7)), q * (Math.sin(2 * PI * n * .3) + .75 * Math.sin(2 * PI * n * .7))]; };
    const galat = (e) => { let q = 0, m = 0; for (let n = 0; n < 70; n++) { const [c, d] = koef(n), p = (n ? 2 : 1) * (c * c + d * d); q += p; if ((n * b1) ** 2 > e) m += p; } return Math.sqrt(m / q); };
    s.gambar = (g, w, h) => {
      const st = w < 640, Q = st ? Math.min(w * .42, 170) : Math.min(w * .34, h * .56), cx = st ? w * .26 : Q * .5 + 34, cy = st ? 130 : Q * .5 + 56, nm = Math.sqrt(100) / b1, sk = Q / 2 / nm, R = Math.sqrt(E) / b1; tulis(g, "Ruang balik: tiap titik satu gelombang", 20, 26, { px: 14, tebal: 600 });
      for (let i = -17; i <= 17; i++) for (let j = -17; j <= 17; j++) { const r = Math.hypot(i, j); if (r > nm + .3) continue; const on = r <= R; g.fillStyle = on ? W.rapat : "#3f5788"; g.beginPath(); g.arc(cx + i * sk, cy + j * sk, on ? 3 : 1.8, 0, 7); g.fill(); } g.strokeStyle = W.rapat; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * sk, 0, 7); g.stroke();
      const B = st ? { x: w * .62, y: 60, w: w * .34, h: 150 } : { x: 64, y: cy + Q / 2 + 46, w: Q - 30, h: h - cy - Q / 2 - 96 }, es = linsp(4, 100, 97), S = sumbu(g, B, { x: [0, 100], y: [-4.2, .2], tx: [[0, "0"], [50, "50"], [100, "100"]], ty: [0, -2, -4].map((q) => [q, "10" + pangkat(q)]), lx: "Ry", ly: "Galat bentuk" }); kotakPotong(g, B, () => garis(g, es, es.map((e) => Math.log10(galat(e) + 1e-9)), S, W.energi, 2.5)); bola(g, S.X(E), Math.min(B.y + B.h, S.Y(Math.log10(galat(E) + 1e-9))), 6, W.rapat, W.putih);
      const k = st ? { x: 20, y: 290, w: w - 40, h: h - 340 } : { x: Q + 100, y: 54, w: w - Q - 128, h: h - 104 }, P = sumbu(g, k, { x: [0, 1], y: [-.32, 1.25], lx: "posisi di dalam sel" }), nx = Math.floor(R), y = x.map((q) => { let v = koef(0)[0]; for (let n = 1; n <= nx; n++) { const [c, d] = koef(n); v += 2 * (c * Math.cos(2 * PI * n * q) + d * Math.sin(2 * PI * n * q)); } return v; });
      isi(g, x, x.map(asli), P, 0, "rgba(195,155,255,.28)"); garis(g, x, x.map(asli), P, W.orbital, 2, [6, 4]); garis(g, x, y, P, W.rapat, 3); tulis(g, "ungu: orbital asli, kuning: hasil susunan", k.x + 6, k.y - 10, { px: st ? 11.5 : 13.5 }); for (const c of [.3, .7]) bola(g, P.X(c), P.Y(-.24), 7, W.putih);
      const G = galat(E); s.baca(`Pada ${E} Ry, sel primitif silikon memakai sekitar <b>${ribu(V * E ** 1.5 / 6 / PI ** 2)} gelombang datar</b> per titik-k. Galat bentuk orbital ${fmt(100 * G, G < .01 ? 3 : 1)}%. ${G > .1 ? "Belum layak pakai." : G > .01 ? "Mulai baik, perlu diuji lagi." : "Sudah konvergen."}`);
    };
  };

  adegan.pseudo = () => {
    const s = new Panggung("p-pseudo", { tinggi: 450, tinggiHp: 640 }); let rc = 2.2; const Z = 4, R = (r) => (27 - 18 * Z * r + 2 * Z * Z * r * r) * Math.exp(-Z * r / 3), h0 = 1e-3, r = linsp(1e-4, 9, 1800), dr = r[1] - r[0], qs = linsp(.05, 14, 220); s.geser("Jari-jari potong r_c", 1.9, 3.2, .02, rc, (v) => fmt(v) + " bohr", (v) => { rc = v; hit(); });
    let ps, sa, sp, ea, ep; const spek = (f) => { const v = qs.map((q) => { let t = 0; for (let i = 0; i < r.length; i += 2) t += r[i] * f[i] * Math.sin(q * r[i]) / q * 2 * dr; return (q * t) ** 2; }), m = v.reduce((a, b) => a + b, 0); return v.map((c) => c / m); }, ec = (v) => { let t = 0; for (let i = 0; i < v.length; i++) { t += v[i]; if (t > .999) return qs[i] ** 2; } return qs[219] ** 2; };
    const ae = r.map(R), hit = () => { const v = R(rc), d = (R(rc + h0) - R(rc - h0)) / 2 / h0, dd = (R(rc + h0) + R(rc - h0) - 2 * v) / h0 / h0, c = (dd - d / rc) / (8 * rc * rc), b = (d - 4 * c * rc ** 3) / 2 / rc, a = v - b * rc * rc - c * rc ** 4; ps = r.map((q) => (q < rc ? a + b * q * q + c * q ** 4 : R(q))); sp = spek(ps); ep = ec(sp); }; sa = spek(ae); ea = ec(sa); hit();
    s.gambar = (g, w, h) => {
      const st = w < 640, k = st ? { x: 24, y: 44, w: w - 48, h: h * .42 } : { x: 30, y: 44, w: w * .56, h: h - 96 }, q = st ? { x: 54, y: h * .64, w: w - 72, h: h * .27 } : { x: w * .56 + 98, y: 44, w: w * .44 - 122, h: h - 96 }, S = sumbu(g, k, { x: [0, 6], y: [-9, 14], tx: [0, 2, 4, 6].map((v) => [v, v + ""]), lx: "jarak dari inti (bohr)", ly: "Orbital" });
      g.fillStyle = "rgba(69,207,224,.13)"; g.fillRect(k.x, k.y, S.X(rc) - k.x, k.h); garis(g, [0, 6], [0, 0], S, W.redup, 1); kotakPotong(g, k, () => { garis(g, r, ae, S, "#8f78bd", 2.5, [7, 4]); garis(g, r, ps, S, W.orbital, 4); }); g.strokeStyle = W.potensial; g.lineWidth = 2; g.beginPath(); g.moveTo(S.X(rc), k.y); g.lineTo(S.X(rc), k.y + k.h); g.stroke(); tulis(g, "daerah inti", S.X(rc) - 8, k.y + 18, { rata: "right", warna: W.potensial, tebal: 600, halo: true }); tulis(g, "keduanya berimpit di sini", S.X(Math.max(3.4, rc + .3)), S.Y(4.4), { px: 13.5 }); tulis(g, "semua-elektron", S.X(.28), S.Y(12), { warna: "#b9a3e6", px: 13.5, halo: true }); tulis(g, "pseudo", S.X(.5), S.Y(ps[0]) + (ps[0] < 0 ? 22 : -10), { warna: W.orbital, tebal: 700, halo: true }); bola(g, S.X(0), S.Y(0), 8, W.putih);
      const P = sumbu(g, q, { x: [0, 200], y: [-8, 0], tx: [0, 50, 100, 150, 200].map((v) => [v, v + ""]), ty: [0, -2, -4, -6, -8].map((v) => [v, "10" + pangkat(v)]), lx: "energi gelombang (Ry)", ly: "Bobot dalam spektrum" }), e = qs.map((v) => v * v); kotakPotong(g, q, () => { garis(g, e, sa.map((v) => Math.log10(v + 1e-12)), P, "#8f78bd", 2.5, [7, 4]); garis(g, e, sp.map((v) => Math.log10(v + 1e-12)), P, W.orbital, 3.5); });
      s.baca(`Untuk menangkap 99,9% orbital, versi semua-elektron butuh sekitar ${fmt(ea, 0)} Ry, versi pseudo hanya <b>${fmt(ep, 0)} Ry</b>. Jari-jari potong besar membuatnya makin lunak, tetapi kurang teliti saat atom berdekatan.`);
    };
  };

  adegan.titikk = () => {
    const s = new Panggung("p-titikk", { tinggi: 500, tinggiHp: 720 }); let n = 6, jn = "logam", sg = 0, geser = 0, kur = null; const erf = (x) => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
    const eps = (x, y) => -2 * (Math.cos(x) + Math.cos(y)), isiF = (e, q) => (q ? (1 - erf(e / q)) / 2 : e < -1e-9 ? 1 : e > 1e-9 ? 0 : .5), En = (m, q, gs) => { let t = 0; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const e = eps(2 * PI * (i + gs / 2) / m, 2 * PI * (j + gs / 2) / m); t += jn === "logam" ? 2 * e * isiF(e, q) : -2 * Math.hypot(e, 2.2); } return t / m / m; };
    const ub = () => (kur = null); s.geser("Kisi titik-k", 1, 24, 1, n, (v) => `${v} × ${v}`, (v) => (n = v)); const d = s.geser("degauss", 0, 1, .02, sg, (v) => fmt(v), (v) => { sg = v; ub(); }); s.pilih("Bahan", [["logam", "Logam"], ["isolator", "Isolator"]], jn, (v) => { jn = v; d.el.hidden = v !== "logam"; ub(); }); s.pilih("Letak kisi", [[0, "Berpusat Γ"], [1, "Digeser"]], 0, (v) => { geser = v; ub(); });
    let peta = null; s.gambar = (g, w, h) => {
      if (!kur) { const q = jn === "logam" ? sg : 0; kur = { acu: En(500, 0, 1), y: linsp(1, 24, 24).map((m) => En(m, q, geser)) }; } const st = w < 640, Q = st ? Math.min(w - 60, 320) : Math.min(w * .42, h - 90), ox = st ? (w - Q) / 2 : 34, oy = 44, C = 64; tulis(g, "Zona Brillouin, warna = energi", ox, 28, { px: 14, tebal: 600 });
      if (!peta) { peta = document.createElement("canvas"); peta.width = peta.height = C; const p = peta.getContext("2d"); for (let i = 0; i < C; i++) for (let j = 0; j < C; j++) { p.fillStyle = campur("#17305f", "#4b6fb5", (eps((i + .5) / C * 2 * PI - PI, (j + .5) / C * 2 * PI - PI) + 4) / 8); p.fillRect(i, j, 1, 1); } } g.imageSmoothingEnabled = true; g.drawImage(peta, ox, oy, Q, Q); const X = (k) => ox + (k / 2 / PI + .5) * Q, Y = (k) => oy + (.5 - k / 2 / PI) * Q; g.strokeStyle = W.putih; g.lineWidth = 2; g.strokeRect(ox, oy, Q, Q);
      if (jn === "logam") { g.beginPath(); g.moveTo(X(PI), Y(0)); g.lineTo(X(0), Y(PI)); g.lineTo(X(-PI), Y(0)); g.lineTo(X(0), Y(-PI)); g.closePath(); g.strokeStyle = W.energi; g.lineWidth = 3; g.stroke(); tulis(g, "permukaan Fermi", X(0), Y(PI * .78), { rata: "center", warna: W.energi, tebal: 600, halo: true }); }
      const u = new Set(), lip = (k) => { let v = k; while (v > PI + 1e-9) v -= 2 * PI; return v; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = lip(2 * PI * (i + geser / 2) / n), y = lip(2 * PI * (j + geser / 2) / n), f = jn === "logam" ? isiF(eps(x, y), sg) : 1; u.add([Math.abs(x), Math.abs(y)].sort().map((q) => q.toFixed(4)).join()); bola(g, X(x), Y(y), Math.max(3, Math.min(8, Q / n / 5)), campur("#0e1e3c", W.rapat, f), W.putih); }
      const k = st ? { x: 56, y: Q + 110, w: w - 74, h: h - Q - 160 } : { x: Q + 112, y: 44, w: w - Q - 138, h: h - 100 }, lg = kur.y.map((q) => Math.log10(Math.abs(q - kur.acu) + 1e-6)), S = sumbu(g, k, { x: [1, 24], y: [-5.2, .6], tx: [1, 6, 12, 18, 24].map((q) => [q, q + ""]), ty: [0, -1, -2, -3, -4, -5].map((q) => [q, "10" + pangkat(q)]), lx: "titik-k per arah", ly: "Galat energi (satuan t)" }); kotakPotong(g, k, () => garis(g, linsp(1, 24, 24), lg, S, W.energi, 2.5)); lg.forEach((q, i) => bola(g, S.X(i + 1), Math.min(S.Y(q), k.y + k.h), i + 1 === n ? 8 : 3.5, i + 1 === n ? W.rapat : W.energi, i + 1 === n ? W.putih : null));
      s.baca(`${n * n} titik, tetapi simetri hanya menyisakan <b>${u.size} titik unik</b> yang dihitung. Galat energi ${fmt(Math.abs(kur.y[n - 1] - kur.acu), 4)} t. ${!geser && n % 2 === 0 ? "Kisi ini memuat titik di tepi zona." : "Kisi ini tidak memuat titik di tepi zona."}`);
    };
  };

  adegan.relaks = () => {
    const s = new Panggung("p-relaks", { tinggi: 520, tinggiHp: 720, hidup: true }); let awal = [-1.9, 1.75], cara = "bfgs", ex = 3, J, u = 0, geo; const LIM = 2.15, ul = () => { J = F.relaksasi(awal, cara, 10 ** -ex, 300); u = Lab.main ? 0 : J.length - 1; }; ul();
    s.pilih("Algoritma", [["bfgs", "BFGS"], ["sd", "Turun curam"]], cara, (v) => { cara = v; ul(); }); s.geser("forc_conv_thr", 1, 5, 1, ex, (v) => "10" + pangkat(-v), (v) => { ex = v; ul(); }); s.tombol("Ulangi", ul, true); s.kanvas.style.cursor = "crosshair";
    s.kanvas.addEventListener("click", (e) => { const r = s.kanvas.getBoundingClientRect(), x = (e.clientX - r.left - geo.x) / geo.q * 2 * LIM - LIM, y = LIM - (e.clientY - r.top - geo.y) / geo.q * 2 * LIM; if (Math.abs(x) < LIM && Math.abs(y) < LIM) { awal = [x, y]; ul(); s.ulang(); } });
    s.gambar = (g, w, h, t, dt) => {
      const st = w < 640, Q = st ? Math.min(w - 32, 380) : Math.min(w * .5, h - 40), o = geo = { x: st ? (w - Q) / 2 : 20, y: 20, q: Q }; u = Math.min(J.length - 1, u + dt * 7); petaEnergi(g, o, LIM); const X = (v) => o.x + (v + LIM) / 2 / LIM * Q, Y = (v) => o.y + (LIM - v) / 2 / LIM * Q, i = Math.floor(u), f = u - i, a = J[i], b = J[Math.min(i + 1, J.length - 1)], p = a.p.map((c, q) => c + f * (b.p[q] - c));
      g.strokeStyle = W.putih; g.lineWidth = 2.5; g.beginPath(); J.slice(0, i + 1).forEach((q, n) => g[n ? "lineTo" : "moveTo"](X(q.p[0]), Y(q.p[1]))); g.lineTo(X(p[0]), Y(p[1])); g.stroke(); J.slice(0, i + 1).forEach((q) => bola(g, X(q.p[0]), Y(q.p[1]), 3.5, W.putih, null)); const G = F.bentang(...p), l = Math.hypot(G[1], G[2]), m = Math.min(60, l * 45) / (l || 1); panah(g, X(p[0]), Y(p[1]), X(p[0]) - G[1] * m, Y(p[1]) + G[2] * m, W.energi, 4); bola(g, X(p[0]), Y(p[1]), 9, W.rapat, W.putih); tulis(g, "klik untuk memilih struktur awal", o.x + 10, o.y + Q - 12, { px: 13.5, halo: true, warna: W.putih });
      const kx = st ? 54 : o.x + Q + 64, kw = w - kx - 24, y0 = st ? Q + 64 : 44, kh = ((st ? h - Q - 64 : h - 44) - 100) / 2, nx = Math.max(10, J.length - 1), A = { x: kx, y: y0, w: kw, h: kh }, B = { x: kx, y: y0 + kh + 52, w: kw, h: kh }, E = J.map((q) => q.E), lo = Math.min(...E), hi = Math.max(...E, lo + .1), S = sumbu(g, A, { x: [0, nx], y: [lo - .1, hi + .1], ty: [lo, (lo + hi) / 2, hi], dy: 1, ly: "Energi (satuan model)" }), R = sumbu(g, B, { x: [0, nx], y: [-5.4, 1], tx: [0, Math.round(nx / 2), nx].map((q) => [q, q + ""]), ty: [0, -2, -4].map((q) => [q, "10" + pangkat(q)]), lx: "langkah", ly: "Gaya terbesar" }), xs = J.slice(0, i + 1).map((_, n) => n);
      garis(g, xs, E, S, W.energi, 3); garis(g, [0, nx], [-ex, -ex], R, W.rapat, 1.5, [6, 4]); kotakPotong(g, B, () => garis(g, xs, J.map((q) => Math.log10(q.F + 1e-7)), R, W.energi, 3)); const sl = i === J.length - 1; s.baca(sl ? `<b>Selesai dalam ${J.length - 1} langkah</b> dengan energi ${fmt(a.E, 3)}. ${a.E > -2.4 ? "Ada lembah lain yang lebih dalam. Coba titik awal lain." : "Ini lembah terdalam."}` : `Langkah ${i}: energi ${fmt(a.E, 3)}, gaya ${fmt(a.F, 4)}.`);
    };
  };
  let petaKv = null; function petaEnergi(g, o, LIM) {
    if (!petaKv) { const n = 120; petaKv = document.createElement("canvas"); petaKv.width = petaKv.height = n; const p = petaKv.getContext("2d"), f = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = F.bentang(-LIM + 2 * LIM * (i + .5) / n, LIM - 2 * LIM * (j + .5) / n)[0]; f[j * n + i] = e; const q = Math.max(0, Math.min(1, (e + 2.6) / 3.9)); p.fillStyle = q < .5 ? campur("#5a2f6b", "#24407a", q * 2) : campur("#24407a", "#132a55", q * 2 - 1); p.fillRect(i, j, 1, 1); } petaKv.f = f; }
    g.imageSmoothingEnabled = true; g.drawImage(petaKv, o.x, o.y, o.q, o.q); g.strokeStyle = "rgba(213,224,242,.35)"; g.lineWidth = 1; for (let l = -2.4; l < 1.6; l += .3) Lab.kontur(g, petaKv.f, 120, 120, l, o.q / 120, o.q / 120, o.x + o.q / 240, o.y + o.q / 240);
  }

  adegan.massa = () => {
    const s = new Panggung("p-massa", { tinggi: 500, tinggiHp: 460 }); let dk = .01, n = 6, er = 12.9; const a = F.BAHAN.GaAs.a, C = 3.80998, E = (k) => F.pitaTB("GaAs", [k * a / 2 / PI, 0, 0], 1), kx = linsp(-.2, .2, 81), pita = kx.map((k) => E(Math.abs(k))), v0 = E(0)[7];
    s.geser("Jarak antartitik Δk", .005, .03, .001, dk, (v) => fmt(v, 3) + " Å⁻¹", (v) => (dk = v)); s.geser("Jumlah titik", 2, 6, 1, n, (v) => v + "", (v) => (n = v)); s.geser("Permitivitas ε", 3, 25, .1, er, (v) => fmt(v, 1), (v) => (er = v));
    const cocok = (b) => { let sx = 0, sy = 0, sxx = 0, sxy = 0; for (let i = 0; i <= n; i++) { const x = (i * dk) ** 2, y = E(i * dk)[b]; sx += x; sy += y; sxx += x * x; sxy += x * y; } const M = n + 1, c = (M * sxy - sx * sy) / (M * sxx - sx * sx); return [c, (sy - c * sx) / M]; };
    s.gambar = (g, w, h) => {
      const k = { x: 56, y: 40, w: w - 80, h: h - 96 }, S = sumbu(g, k, { x: [-.2, .2], y: [-.75, 3], tx: [-.2, -.1, 0, .1, .2].map((v) => [v, fmt(v, 1)]), ty: [0, 1, 2, 3], dy: 0, lx: "k (Å⁻¹) dari Γ ke arah X", ly: "Energi (eV)" }), [cc, c0] = cocok(8), [cv, d0] = cocok(7), me = C / cc, mh = -C / cv, mu = me * mh / (me + mh);
      kotakPotong(g, k, () => { for (let b = 0; b < 10; b++) garis(g, kx, pita.map((e) => e[b] - v0), S, b < 8 ? W.orbital : W.potensial, 3); garis(g, kx, kx.map((q) => c0 + cc * q * q - v0), S, W.energi, 2.5, [7, 5]); garis(g, kx, kx.map((q) => d0 + cv * q * q - v0), S, W.energi, 2.5, [7, 5]); for (let i = -n; i <= n; i++) { const e = E(Math.abs(i * dk)); bola(g, S.X(i * dk), S.Y(e[8] - v0), 5, W.rapat); bola(g, S.X(i * dk), S.Y(e[7] - v0), 5, W.rapat); } });
      tulis(g, "pita konduksi", S.X(-.19), S.Y(2.72), { warna: W.potensial, tebal: 600, halo: true }); tulis(g, "pita valensi", S.X(-.19), S.Y(.14), { warna: W.orbital, tebal: 600, halo: true });
      s.baca(`Elektron <b>${fmt(me, 3)} m₀</b>, hole <b>${fmt(mh, 3)} m₀</b>, tereduksi ${fmt(mu, 3)} m₀. Dengan ε = ${fmt(er, 1)}, energi ikat eksiton sekitar <b>${fmt(13605.7 * mu / er / er, 1)} meV</b> (energi termal suhu ruang: 25,7 meV).`);
    };
  };

  adegan.berkas = () => {
    const B = [["&CONTROL"], ["  calculation = 'scf'", "Jenis perhitungan", "Memberi tahu program pekerjaan apa yang harus dilakukan, seperti judul di atas resep. Pada scf, atomnya diam dan program mencari kerapatan elektronnya. Pada vc-relax, atom dan ukuran selnya ikut digeser.", { Pilihan: "scf, relax, vc-relax, nscf, bands", Ingat: "bands dan nscf butuh hasil scf dengan prefix dan outdir yang sama." }], ["  prefix = 'silikon'", "Nama perhitungan", "Seperti nama di sampul buku catatan. Tidak ada arti fisikanya, tetapi harus sama di setiap tahap supaya program menemukan catatan yang benar.", {}], ["  forc_conv_thr = 1.0d-3", "Ambang gaya", "Memberi tahu kapan atom boleh berhenti digeser. Seperti bola di dalam lembah: kalau dorongannya sudah hampir nol, berarti bola sudah sampai di dasar.", { Satuan: "Ry/bohr", "Terlalu longgar": "Strukturnya belum stabil, jadi hasil berikutnya ikut salah.", "Terlalu ketat": "Banyak langkah tanpa perubahan berarti." }], ["/"], ["&SYSTEM"], ["  ibrav = 2", "Jenis kisi Bravais", "Bentuk kotak kecil yang diulang untuk membangun kristal, seperti memilih bentuk ubin lantai. Angka 1 berarti kubus sederhana, 2 FCC, 3 BCC, 4 heksagonal, dan 0 berarti bentuknya ditulis sendiri.", { Akibat: "Sel primitif membuat atom lebih sedikit dan perhitungan lebih cepat." }], ["  celldm(1) = 10.26", "Parameter kisi", "Ukuran ubinnya, yaitu panjang rusuk sel kubusnya. Makin besar selnya, makin kecil zona Brillouinnya.", { Satuan: "bohr (1 bohr = 0,529 Å)" }], ["  nat = 2, ntyp = 1", "Jumlah atom dan jenis atom", "Ada berapa atom di dalam satu sel, dan ada berapa macam. Di sini ada 2 atom, semuanya silikon. Makin banyak atomnya, makin lama perhitungannya.", { Akibat: "Atom dua kali lipat, waktu sekitar delapan kali lipat." }], ["  ecutwfc = 40", "Energi potong orbital", "Seberapa halus orbital digambar, seperti ukuran balok Lego atau ketajaman foto. Makin besar angkanya, makin halus gambarnya dan makin lama menghitungnya.", { Satuan: "Ry", "Nilai lazim": "30 sampai 80, bergantung pada pseudopotensialnya.", "Terlalu kecil": "Energi, tekanan, dan parameter kisi salah.", "Terlalu besar": "Hasil sama, waktu dan memori membengkak." }], ["  ecutrho = 320", "Energi potong kerapatan", "Sama seperti ecutwfc, tetapi untuk kerapatan. Kerapatan adalah kuadrat orbital, jadi lekuknya lebih tajam dan perlu balok yang lebih halus. Nilai bawaannya 4 kali ecutwfc.", { "Untuk PAW dan ultrasoft": "8 sampai 12 kali ecutwfc." }], ["  occupations = 'smearing'", "Cara mengisi pita", "Cara membagikan elektron ke kursi yang tersedia. Pada isolator semua kursi bawah terisi penuh, jadi cukup fixed. Pada logam sebagian kursi terisi, jadi batasnya perlu dihaluskan dengan smearing. Pilihan tetrahedra_opt cocok untuk menghitung rapat keadaan.", { Ingat: "Pilihan ini menentukan apa arti energi Fermi pada keluaran." }], ["  smearing = 'gaussian'", "Bentuk pengaburan", "Tanpa smearing, batas antara kursi terisi dan kosong setajam anak tangga. Smearing menggantinya dengan jalan landai. Baris ini memilih bentuk landaiannya. Untuk logam sering dipakai mv atau mp, karena energinya lebih sedikit bergeser.", {}], ["  degauss = 0.005", "Lebar pengaburan", "Seberapa panjang jalan landai tadi. Kalau pendek, hasilnya lebih tepat tetapi lebih sulit dihitung. Kalau panjang, lebih mudah dihitung tetapi hasilnya bergeser.", { Satuan: "Ry (0,01 Ry = 0,136 eV)", "Terlalu besar": "Bahan bercelah sempit bisa tampak seperti logam.", "Terlalu kecil": "Logam sulit konvergen." }], ["  nbnd = 16", "Jumlah pita", "Ada berapa lantai gedung yang ingin dilihat, termasuk lantai kosong di atas. Satu sel silikon punya 8 elektron valensi. Setiap pita memuat 2 elektron, jadi 4 pita terisi dan sisanya kosong.", { "Dengan spin–orbit": "Satu pita berisi satu elektron, jadi jumlahnya harus dua kali lipat." }], ["  noncolin = .true.", "Spinor dua komponen", "Spin bisa dibayangkan sebagai jarum kompas kecil pada elektron. Biasanya jarum itu hanya boleh menunjuk atas atau bawah. Dengan pilihan ini ia boleh menunjuk ke segala arah. Ini wajib kalau memakai spin–orbit.", { Biaya: "Matriks dua kali lebih besar, waktu beberapa kali lipat." }], ["  lspinorb = .true.", "Interaksi spin–orbit", "Memperhitungkan pengaruh gerak elektron terhadap jarum kompasnya. Akibatnya, beberapa pita yang tadinya berimpit menjadi terpisah.", { "Kapan perlu": "Unsur berat, seperti Sn, I, Pb, Bi, atau logam 5d.", Syarat: "Pseudopotensial relativistik penuh." }], ["  vdw_corr = 'dft-d3'", "Koreksi dispersi", "Menambahkan gaya tarik lemah antara atom yang berjauhan, yang tidak terlihat oleh PBE. Gaya sejenis ini yang membuat cicak bisa menempel di dinding.", { "Kapan perlu": "Molekul, bahan berlapis, dan kristal hibrida organik–anorganik.", Ingat: "Pita energi tidak berubah kecuali lewat perubahan geometri." }], ["/"], ["&ELECTRONS"], ["  conv_thr = 1.0d-8", "Ambang konvergensi SCF", "Seberapa dekat tebakan harus cocok sebelum siklus SCF boleh berhenti. Seperti memutuskan kapan suhu air pancuran sudah cukup pas.", { Satuan: "Ry", "Untuk energi": "10⁻⁶ cukup.", "Untuk gaya dan fonon": "10⁻⁸ atau lebih ketat." }], ["  mixing_beta = 0.4", "Porsi pencampuran kerapatan", "Seberapa banyak keran diputar setiap kali. Angka 0,4 berarti tebakan berikutnya memakai 40% hasil baru dan 60% tebakan lama.", { "Kalau galat berayun": "Turunkan ke 0,1 sampai 0,3.", "Kalau terlalu lambat": "Naikkan ke 0,5 sampai 0,7." }], ["/"], ["ATOMIC_SPECIES"], ["  Si 28.086 Si.rel-pbe-n-kjpaw_psl.1.0.0.UPF", "Pseudopotensial", "Berkas yang mewakili bagian dalam atom, seperti kap yang menutup mesin mobil. Namanya punya arti: rel berarti bisa dipakai untuk spin–orbit, pbe adalah fungsionalnya, dan kjpaw berarti jenisnya PAW.", { Ingat: "Massa atom tidak memengaruhi energi, hanya dinamika dan fonon." }], ["ATOMIC_POSITIONS crystal"], ["  Si 0.00 0.00 0.00", "Letak atom", "Alamat atom di dalam sel. Karena ditulis crystal, angkanya berupa bagian dari panjang sel: 0 berarti di pojok, 0,5 berarti di tengah.", {}], ["  Si 0.25 0.25 0.25", "Letak atom kedua", "Atom kedua bergeser seperempat jalan dari atom pertama. Dua atom ini, kalau diulang terus, membentuk kristal silikon.", {}], ["K_POINTS automatic"], ["  8 8 8  0 0 0", "Kisi titik-k Monkhorst–Pack", "Berapa sendok sup yang dicicipi. Tiga angka pertama adalah jumlah titik di setiap arah. Tiga angka terakhir adalah geserannya: 0 berarti titik Γ ikut dihitung, 1 berarti kisinya digeser setengah langkah.", { "Sel lebih besar": "Zona lebih kecil, titik bisa dikurangi sebanding.", Logam: "Butuh kisi jauh lebih rapat daripada isolator." }]];
    const el = document.getElementById("p-berkas"), ol = el.querySelector("ol"), ar = el.querySelector(".arti"), tb = []; const buka = (b, d) => { tb.forEach((x) => x.setAttribute("aria-pressed", x === b)); ar.innerHTML = `<h4>${d[1]}</h4><p>${d[2]}</p><dl>${Object.entries(d[3]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`; };
    for (const d of B) { const li = document.createElement("li"), x = document.createElement(d[1] ? "button" : "span"); x.textContent = d[0]; if (d[1]) { x.type = "button"; x.addEventListener("click", () => buka(x, d)); tb.push(x); if (d[0].includes("ecutwfc")) setTimeout(() => buka(x, d)); } li.append(x); ol.append(li); }
  };
  for (const k in adegan) { try { adegan[k](); } catch (e) { console.error("adegan " + k, e); } }
})();
