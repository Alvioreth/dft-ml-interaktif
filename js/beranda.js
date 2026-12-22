/* Beranda: peta kontur dan dua cuplikan */
(function () {
  "use strict";
  const { Panggung, W, bola, campur } = Lab, F = Fisika; Lab.pembuka("pembuka");
  const cup = (id, f) => { const c = document.getElementById(id), w = document.createElement("div"); w.id = "w-" + id; c.replaceWith(w); w.append(c); w.style.height = "240px"; const s = new Panggung(w.id, { hidup: true, tinggi: 240, tinggiHp: 240 }); f(s); };
  cup("k-dft", (s) => {
    const M = F.bz3([[-1, 1, 1], [1, -1, 1], [1, 1, -1]]);
    s.gambar = (g, w, h, t) => {
      const y = t * .35 + .5, x = -.32, P = (v) => { const a = v[0] * Math.cos(y) - v[1] * Math.sin(y), b = v[0] * Math.sin(y) + v[1] * Math.cos(y); return [w / 2 + a * h * .38, h / 2 - (v[2] * Math.cos(x) + b * Math.sin(x)) * h * .38, b * Math.cos(x) - v[2] * Math.sin(x)]; };
      M.map((f) => { const p = f.map(P); return { p, d: p.reduce((q, v) => q + v[2], 0) }; }).sort((a, b) => b.d - a.d).forEach((m) => { g.beginPath(); m.p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1])); g.closePath(); g.fillStyle = m.d < 0 ? "rgba(255,201,20,.3)" : "rgba(255,201,20,.07)"; g.fill(); g.strokeStyle = m.d < 0 ? W.rapat : "#6b6a45"; g.lineWidth = m.d < 0 ? 2.5 : 1.2; g.stroke(); });
    };
  });
  cup("k-ml", (s) => {
    const r = F.acak(4), N = Array.from({ length: 26 }, (_, i) => [((i * 7) % 13 + .5 + r() * .6) / 13.6, ((i * 5) % 7 + .5 + r() * .7) / 7.7]);
    s.gambar = (g, w, h, t) => {
      const P = N.map(([x, y], i) => [x * w + 5 * Math.sin(t + i), y * h + 5 * Math.cos(t * .8 + i * 2)]), u = (t * .7) % 1;
      for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d > 95) continue; g.strokeStyle = "#5b6fa6"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[j]); g.stroke(); const [a, b] = (i + j) % 2 ? [P[i], P[j]] : [P[j], P[i]]; bola(g, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 3.2, W.rapat, null); }
      P.forEach((p, i) => bola(g, ...p, 9, campur("#7f5fc4", W.orbital, .5 + .5 * Math.sin(t * 2 + i)), W.putih));
    };
  });
})();
