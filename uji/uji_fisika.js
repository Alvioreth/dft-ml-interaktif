// Jalankan: node uji/uji_fisika.js
const F = require("../js/fisika.js"), PI = Math.PI;
let gagal = 0;
const cek = (nama, ok, ket = "") => { if (!ok) gagal++; console.log((ok ? "OK    " : "GAGAL ") + nama + "  " + ket); };
const dekat = (a, b, t) => Math.abs(a - b) < t;
// osilator harmonik
const x = Float64Array.from({ length: 401 }, (_, i) => -10 + i * 0.05), h = F.schrodinger(x, x.map((q) => q * q / 2), 4);
cek("osilator harmonik 0,5 1,5 2,5 3,5", h.eps.every((e, i) => dekat(e, i + 0.5, 0.005)), h.eps.map((e) => e.toFixed(4)).join(" "));
// eigen simetris: matriks dengan nilai eigen diketahui
const n = 12, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0)));
cek("eigSimetris rantai", F.eigSimetris(A).every((v, i) => dekat(v, 2 - 2 * Math.cos((i + 1) * PI / (n + 1)), 1e-9)));
// SCF
for (const [ion, ne] of [[[{ x: 0, Z: 2 }], 2], [[{ x: -1, Z: 1 }, { x: 1, Z: 1 }], 2], [[-5, -3, -1, 1, 3, 5].map((q) => ({ x: q, Z: 1 })), 6]]) {
  const k = new F.KS1D(ion, ne).selesaikan(0.4, 1e-8), q = k.nout.reduce((s, v) => s + v * k.dx, 0), e = k.energi();
  cek(`SCF ${ne} elektron, ${ion.length} inti`, k.galat < 1e-7 && dekat(q, ne, 1e-6), `iter=${k.iter} E=${e.total.toFixed(4)} Ts=${e.Ts.toFixed(3)} Ex=${e.Ex.toFixed(3)}`);
}
for (const L of [12, 20]) for (const b of [0.1, 0.3, 0.6, 1.0]) { const ion = [-3, -1, 1, 3].map((m) => ({ x: m * L / 6, Z: 2 })), k = new F.KS1D(ion, 8, { L, tebakan: "kiri" }); k.selesaikan(b, 1e-6, 120); console.log(`   L=${L} beta=${b}: iter=${k.iter} galat=${k.galat.toExponential(1)}`); }
// kisi balik
const a1 = [1, 0.2], a2 = [0.3, 1.1], b = F.kisiBalik2(a1, a2), z = F.bz2(...b);
cek("a.b = 2pi", dekat(a1[0] * b[0][0] + a1[1] * b[0][1], 2 * PI, 1e-9) && dekat(a1[0] * b[1][0] + a1[1] * b[1][1], 0, 1e-9));
cek("luas BZ 2D = (2pi)^2/A", dekat(z.luas, 4 * PI * PI / Math.abs(a1[0] * a2[1] - a1[1] * a2[0]), 1e-6), `sisi=${z.poli.length} pemotong=${z.pemotong.length}`);
const K = { SC: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], BCC: [[-.5, .5, .5], [.5, -.5, .5], [.5, .5, -.5]], FCC: [[0, .5, .5], [.5, 0, .5], [.5, .5, 0]], HEX: [[1, 0, 0], [-.5, Math.sqrt(3) / 2, 0], [0, 0, 1.6]] }, muka = { SC: 6, BCC: 12, FCC: 14, HEX: 8 };
for (const k in K) { const V = Math.abs(F.titik(K[k][0], F.silang(K[k][1], K[k][2]))), m = F.bz3(F.kisiBalik3(K[k])); cek(`BZ 3D ${k}: ${muka[k]} muka, volume (2pi)^3/V`, m.length === muka[k] && dekat(F.volume(m) / (8 * PI ** 3 / V), 1, 1e-6), `muka=${m.length} rasio=${(F.volume(m) * V / 8 / PI ** 3).toFixed(6)}`); }
// pita
for (const nm of ["Si", "GaAs"]) for (const s of [0, 1]) {
  let v = -99, c = 99, kc = 0, kv = 0; for (let i = 0; i <= 100; i++) { const e = F.pitaTB(nm, [0, i / 100, 0], s); if (e[7] > v) { v = e[7]; kv = i / 100; } if (e[8] < c) { c = e[8]; kc = i / 100; } }
  const g = F.pitaTB(nm, [0, 0, 0], s);
  cek(`celah ${nm} soc=${s}`, nm === "Si" ? dekat(c - v, 1.17, 0.08) && kc > 0.6 : dekat(c - v, 1.5, 0.12) && kc === 0, `Eg=${(c - v).toFixed(3)} kVBM=${kv} kCBM=${kc} belah=${(g[7] - g[3]).toFixed(3)}`);
}
// gradien jaringan saraf vs beda hingga
const m = new F.MLP(6, 3), D = [{ x: .3, E: 1, dE: -.4 }, { x: -.5, E: .2, dE: .9 }], g0 = m.gradien(D, 1, .5).g; let mx = 0;
for (const j of ["W", "b"]) for (let l = 0; l < 3; l++) for (let i = 0; i < m[j][l].length; i++) { const w = m[j][l], o = w[i], e = 1e-5; w[i] = o + e; const p = m.gradien(D, 1, .5).rugi; w[i] = o - e; const q = m.gradien(D, 1, .5).rugi; w[i] = o; mx = Math.max(mx, Math.abs((p - q) / 2 / e - g0[j][l][i])); }
cek("backprop energi + gaya", mx < 1e-6, `selisih maks ${mx.toExponential(1)}`);
{ const o = m.maju(.3), e = 1e-5; cek("dE/dx jaringan", dekat((m.maju(.3 + e).E - m.maju(.3 - e).E) / 2 / e, o.dE, 1e-7)); }
{ const e = 1e-5, p = [.4, -.3], f = F.bentang(...p); cek("gradien bentang", dekat((F.bentang(p[0] + e, p[1])[0] - F.bentang(p[0] - e, p[1])[0]) / 2 / e, f[1], 1e-6) && dekat((F.bentang(p[0], p[1] + e)[0] - F.bentang(p[0], p[1] - e)[0]) / 2 / e, f[2], 1e-6)); }
for (const c of ["sd", "bfgs", "fire"]) { const j = F.relaksasi([-1.9, 1.7], c, 1e-3), t = j[j.length - 1]; cek("relaksasi " + c, t.F < 1e-3, `${j.length - 1} langkah, E=${t.E.toFixed(4)} di (${t.p.map((v) => v.toFixed(2))})`); }
{ const P = [[0, 0], [1.2, .1], [.4, .9]], r = F.gugus(P), e = 1e-5; P[0][0] += e; const p = F.gugus(P).E; P[0][0] -= 2 * e; const q = F.gugus(P).E; cek("gaya = -dE/dx gugus", dekat(-(p - q) / 2 / e, r.F[0][0], 1e-6)); }
cek("Fx(0)=1, Fx(inf)=1,804", F.Fx(0) === 1 && dekat(F.Fx(1e4), 1.804, 1e-4));
console.log(gagal ? `\n${gagal} uji gagal` : "\nSemua uji lolos"); process.exit(gagal ? 1 : 0);
