/* Mesin fisika: semua perhitungan numerik yang dipakai animasi. Tanpa pustaka luar. */
(function (root) {
  "use strict";
  const PI = Math.PI;

  /* ---------- Aljabar linear ---------- */

  // m nilai eigen terendah matriks tridiagonal simetris (bagi dua Sturm + iterasi balik)
  function tridiagTerendah(d, e, m) {
    const n = d.length;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) {
      const r = (i ? Math.abs(e[i - 1]) : 0) + (i < n - 1 ? Math.abs(e[i]) : 0);
      lo = Math.min(lo, d[i] - r); hi = Math.max(hi, d[i] + r);
    }
    const hitung = (x) => {
      let c = 0, q = 1;
      for (let i = 0; i < n; i++) {
        q = d[i] - x - (i ? e[i - 1] * e[i - 1] / q : 0);
        if (Math.abs(q) < 1e-300) q = -1e-300;
        if (q < 0) c++;
      }
      return c;
    };
    const nilai = [], vektor = [];
    for (let k = 0; k < m; k++) {
      let a = k ? nilai[k - 1] - 1e-9 : lo, b = hi;
      for (let it = 0; it < 70 && b - a > 1e-12; it++) {
        const c = 0.5 * (a + b);
        if (hitung(c) > k) b = c; else a = c;
      }
      const lam = 0.5 * (a + b);
      nilai.push(lam);
      let v = new Float64Array(n);
      for (let i = 0; i < n; i++) v[i] = Math.sin((i + 1) * (k + 1) * PI / (n + 1)) + 0.01 * Math.cos(i * 1.7);
      for (let it = 0; it < 4; it++) {
        const c = new Float64Array(n), y = new Float64Array(n);
        let p = d[0] - lam + 1e-11;
        c[0] = e[0] / p; y[0] = v[0] / p;
        for (let i = 1; i < n; i++) {
          p = d[i] - lam + 1e-11 - e[i - 1] * c[i - 1];
          if (Math.abs(p) < 1e-14) p = 1e-14;
          c[i] = i < n - 1 ? e[i] / p : 0;
          y[i] = (v[i] - e[i - 1] * y[i - 1]) / p;
        }
        for (let i = n - 2; i >= 0; i--) y[i] -= c[i] * y[i + 1];
        for (const w of vektor) {
          let s = 0; for (let i = 0; i < n; i++) s += w[i] * y[i];
          for (let i = 0; i < n; i++) y[i] -= s * w[i];
        }
        let s = 0; for (let i = 0; i < n; i++) s += y[i] * y[i];
        s = 1 / Math.sqrt(s);
        for (let i = 0; i < n; i++) v[i] = y[i] * s;
      }
      let t = 0; for (let i = 0; i < n; i++) if (Math.abs(v[i]) > 1e-3) { t = v[i]; break; }
      if (t < 0) for (let i = 0; i < n; i++) v[i] = -v[i];
      vektor.push(v);
    }
    return { nilai, vektor };
  }

  // Semua nilai eigen matriks simetris riil (Householder + QL implisit)
  function eigSimetris(A) {
    const n = A.length, a = A.map((r) => Float64Array.from(r)), d = new Float64Array(n), e = new Float64Array(n);
    for (let i = n - 1; i > 0; i--) {
      const l = i - 1; let h = 0, skala = 0;
      if (l > 0) {
        for (let k = 0; k <= l; k++) skala += Math.abs(a[i][k]);
        if (skala === 0) e[i] = a[i][l];
        else {
          for (let k = 0; k <= l; k++) { a[i][k] /= skala; h += a[i][k] * a[i][k]; }
          let f = a[i][l]; const g = f >= 0 ? -Math.sqrt(h) : Math.sqrt(h);
          e[i] = skala * g; h -= f * g; a[i][l] = f - g; f = 0;
          for (let j = 0; j <= l; j++) {
            let s = 0;
            for (let k = 0; k <= j; k++) s += a[j][k] * a[i][k];
            for (let k = j + 1; k <= l; k++) s += a[k][j] * a[i][k];
            e[j] = s / h; f += e[j] * a[i][j];
          }
          const hh = f / (h + h);
          for (let j = 0; j <= l; j++) {
            const fj = a[i][j], gj = (e[j] -= hh * fj);
            for (let k = 0; k <= j; k++) a[j][k] -= fj * e[k] + gj * a[i][k];
          }
        }
      } else e[i] = a[i][l];
    }
    for (let i = 0; i < n; i++) d[i] = a[i][i];
    for (let i = 1; i < n; i++) e[i - 1] = e[i];
    e[n - 1] = 0;
    for (let l = 0; l < n; l++) {
      for (let iter = 0; iter < 60; iter++) {
        let m = l;
        for (; m < n - 1; m++) {
          const dd = Math.abs(d[m]) + Math.abs(d[m + 1]);
          if (Math.abs(e[m]) <= 1e-15 * dd) break;
        }
        if (m === l) break;
        let g = (d[l + 1] - d[l]) / (2 * e[l]), r = Math.hypot(g, 1);
        g = d[m] - d[l] + e[l] / (g + (g >= 0 ? Math.abs(r) : -Math.abs(r)));
        let s = 1, c = 1, p = 0, i = m - 1;
        for (; i >= l; i--) {
          const f = s * e[i], b = c * e[i];
          r = Math.hypot(f, g); e[i + 1] = r;
          if (r === 0) { d[i + 1] -= p; e[m] = 0; break; }
          s = f / r; c = g / r; g = d[i + 1] - p;
          r = (d[i] - g) * s + 2 * c * b; p = s * r; d[i + 1] = g + p; g = c * r - b;
        }
        if (r === 0 && i >= l) continue;
        d[l] -= p; e[l] = g; e[m] = 0;
      }
    }
    return Array.from(d).sort((x, y) => x - y);
  }

  // Nilai eigen matriks Hermitian Re + i Im melalui matriks riil 2n x 2n
  function eigHermitian(Re, Im) {
    const n = Re.length, M = [];
    for (let i = 0; i < 2 * n; i++) M.push(new Float64Array(2 * n));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      M[i][j] = Re[i][j]; M[i + n][j + n] = Re[i][j];
      M[i][j + n] = -Im[i][j]; M[i + n][j] = Im[i][j];
    }
    const s = eigSimetris(M), out = [];
    for (let i = 0; i < 2 * n; i += 2) out.push(0.5 * (s[i] + s[i + 1]));
    return out;
  }

  /* ---------- DFT Kohn-Sham satu dimensi (satuan atom, Coulomb lunak, LDA pertukaran) ---------- */

  const coulomb = (r) => 1 / Math.sqrt(r * r + 1);
  let tabelX = null;
  function pertukaran(n) {        // [eps_x, v_x] gas elektron homogen 1D
    if (!tabelX) {
      const N = 400, nmax = 4, ex = [];
      for (let i = 0; i <= N; i++) {
        const rho = nmax * (i / N) ** 2, kf = PI * rho / 2; let s = 0;
        const dz = 0.05;
        for (let j = 0; j < 4000; j++) {
          const z = (j + 0.5) * dz, u = kf * z, sc = u < 1e-6 ? 1 : Math.sin(u) / u;
          s += sc * sc * coulomb(z) * dz;
        }
        ex.push(-0.5 * rho * s);
      }
      tabelX = { N, nmax, ex };
    }
    const T = tabelX, f = (r) => {
      const t = Math.sqrt(Math.min(Math.max(r, 0), T.nmax * 0.999) / T.nmax) * T.N, i = Math.floor(t);
      return T.ex[i] + (t - i) * (T.ex[i + 1] - T.ex[i]);
    };
    const h = Math.max(1e-4, 0.02 * n);
    const a = Math.max(0, n - h), b = n + h;
    return [f(n), (b * f(b) - a * f(a)) / (b - a)];
  }

  class KS1D {
    constructor(ion, ne, o = {}) {
      this.L = o.L || 12; this.N = o.N || 181; this.dx = 2 * this.L / (this.N - 1);
      this.x = Float64Array.from({ length: this.N }, (_, i) => -this.L + i * this.dx);
      this.ion = ion; this.ne = ne; this.simetri = !!o.simetri; this.nocc = Math.ceil(ne / 2);
      this.vext = this.x.map((x) => -ion.reduce((s, q) => s + q.Z * coulomb(x - q.x), 0));
      this.n = this.awal(o.tebakan || "atom");
      this.iter = 0; this.riwayat = [];
      this.hitung();
    }
    normal(n) { let s = 0; for (const v of n) s += v * this.dx; return n.map((v) => v * this.ne / s); }
    awal(jenis) {
      if (jenis === "rata") return this.normal(this.x.map((x) => (Math.abs(x) < 0.8 * this.L ? 1 : 1e-6)));
      if (jenis === "kiri") return this.normal(this.x.map((x) => Math.exp(-((x + 0.45 * this.L) ** 2) / 2) + 1e-9));
      return this.normal(this.x.map((x) => this.ion.reduce((s, q) => s + q.Z * Math.exp(-((x - q.x) ** 2) / 1.6), 1e-9)));
    }
    hartree(n) {
      const v = new Float64Array(this.N);
      for (let i = 0; i < this.N; i++) { let s = 0; for (let j = 0; j < this.N; j++) s += n[j] * coulomb(this.x[i] - this.x[j]); v[i] = s * this.dx; }
      return v;
    }
    hitung() {                    // dari n masukan -> potensial -> orbital -> n keluaran
      this.vH = this.hartree(this.n);
      this.vx = this.n.map((r) => pertukaran(r)[1]);
      this.veff = this.x.map((_, i) => this.vext[i] + this.vH[i] + this.vx[i]);
      const t = 1 / (this.dx * this.dx);
      const r = tridiagTerendah(this.veff.map((v) => v + t), new Float64Array(this.N - 1).fill(-0.5 * t), this.nocc + 1);
      this.eps = r.nilai;
      this.psi = r.vektor.map((v) => v.map((c) => c / Math.sqrt(this.dx)));
      this.nout = new Float64Array(this.N);
      for (let k = 0; k < this.nocc; k++) for (let i = 0; i < this.N; i++) this.nout[i] += 2 * this.psi[k][i] ** 2;
      if (this.simetri) for (let i = 0, j = this.N - 1; i < j; i++, j--) this.nout[i] = this.nout[j] = (this.nout[i] + this.nout[j]) / 2;
      let g = 0; for (let i = 0; i < this.N; i++) g += Math.abs(this.nout[i] - this.n[i]) * this.dx;
      this.galat = g / this.ne;
      this.riwayat.push(this.galat);
    }
    langkah(beta) { this.n = this.n.map((v, i) => (1 - beta) * v + beta * this.nout[i]); this.iter++; this.hitung(); }
    selesaikan(beta = 0.4, tol = 1e-7, maks = 200) { while (this.galat > tol && this.iter < maks) this.langkah(beta); return this; }
    energi() {
      const n = this.nout, dx = this.dx; let Ts = 0, Ex = 0, Eext = 0, EH = 0, Enn = 0;
      for (let k = 0; k < this.nocc; k++) for (let i = 0; i < this.N - 1; i++) Ts += 2 * 0.5 * ((this.psi[k][i + 1] - this.psi[k][i]) / dx) ** 2 * dx;
      const vH = this.hartree(n);
      for (let i = 0; i < this.N; i++) { Eext += n[i] * this.vext[i] * dx; EH += 0.5 * n[i] * vH[i] * dx; Ex += n[i] * pertukaran(n[i])[0] * dx; }
      for (let a = 0; a < this.ion.length; a++) for (let b = 0; b < a; b++) Enn += this.ion[a].Z * this.ion[b].Z * coulomb(this.ion[a].x - this.ion[b].x);
      return { Ts, Eext, EH, Ex, Enn, total: Ts + Eext + EH + Ex + Enn };
    }
  }

  // Satu partikel dalam potensial sembarang (untuk Hohenberg-Kohn)
  function schrodinger(x, v, m) {
    const dx = x[1] - x[0], t = 1 / (dx * dx);
    const r = tridiagTerendah(v.map((u) => u + t), new Float64Array(x.length - 1).fill(-0.5 * t), m);
    return { eps: r.nilai, psi: r.vektor.map((p) => p.map((c) => c / Math.sqrt(dx))) };
  }

  /* ---------- Kisi balik dan zona Brillouin ---------- */

  const silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const titik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function kisiBalik2(a1, a2) {
    const D = a1[0] * a2[1] - a1[1] * a2[0], f = 2 * PI / D;
    return [[f * a2[1], -f * a2[0]], [-f * a1[1], f * a1[0]]];
  }
  function kisiBalik3(a) {
    const V = titik(a[0], silang(a[1], a[2])), f = 2 * PI / V;
    return [silang(a[1], a[2]), silang(a[2], a[0]), silang(a[0], a[1])].map((v) => v.map((c) => c * f));
  }
  function potong2(poli, g) {     // sisakan k.g <= |g|^2/2
    const c = (g[0] * g[0] + g[1] * g[1]) / 2, out = [];
    for (let i = 0; i < poli.length; i++) {
      const p = poli[i], q = poli[(i + 1) % poli.length], u = p[0] * g[0] + p[1] * g[1] - c, w = q[0] * g[0] + q[1] * g[1] - c;
      if (u <= 1e-10) out.push(p);
      if ((u < -1e-10 && w > 1e-10) || (u > 1e-10 && w < -1e-10)) { const t = u / (u - w); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
    }
    return out;
  }
  function bz2(b1, b2, n = 3) {
    const G = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i || j) G.push([i * b1[0] + j * b2[0], i * b1[1] + j * b2[1]]);
    G.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    const R = 50 * Math.hypot(...G[0]);
    let poli = [[-R, -R], [R, -R], [R, R], [-R, R]]; const pemotong = [];
    const luasAwal = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;
    for (const g of G) { const L0 = luasAwal(poli), baru = potong2(poli, g); if (luasAwal(baru) < L0 * (1 - 1e-9)) pemotong.push(g); poli = baru; }
    return { poli, G, pemotong, luas: luasAwal(poli) };
  }
  function bz3(b) {               // muka-muka polihedron sel Wigner-Seitz kisi balik
    const G = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++)
      if (i || j || k) G.push([0, 1, 2].map((c) => i * b[0][c] + j * b[1][c] + k * b[2][c]));
    G.sort((p, q) => titik(p, p) - titik(q, q));
    const R = 3 * Math.sqrt(titik(G[G.length - 1], G[G.length - 1])), s = [-R, R];
    let muka = [];
    for (let ax = 0; ax < 3; ax++) for (const v of s) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3;
      muka.push([[-R, -R], [R, -R], [R, R], [-R, R]].map(([p, q]) => { const o = [0, 0, 0]; o[ax] = v; o[u] = p; o[w] = q; return o; }));
    }
    const skala = Math.sqrt(titik(G[0], G[0]));
    for (const g of G) {
      const c = titik(g, g) / 2, baru = [], irisan = [];
      for (const f of muka) {
        const out = [];
        for (let i = 0; i < f.length; i++) {
          const p = f[i], q = f[(i + 1) % f.length], u = titik(p, g) - c, w = titik(q, g) - c, e = 1e-9 * skala * skala;
          if (u <= e) out.push(p);
          if (Math.abs(u) <= e) irisan.push(p);
          if ((u < -e && w > e) || (u > e && w < -e)) { const t = u / (u - w), r = p.map((a, z) => a + t * (q[z] - a)); out.push(r); irisan.push(r); }
        }
        if (out.length > 2) baru.push(out);
      }
      const unik = [];
      for (const p of irisan) if (!unik.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6 * skala)) unik.push(p);
      if (unik.length > 2 && !baru.some((f) => f.every((p) => Math.abs(titik(p, g) - c) < 1e-6 * skala * skala))) {
        const m = [0, 1, 2].map((z) => unik.reduce((t, p) => t + p[z], 0) / unik.length);
        const e1 = unik[0].map((v, z) => v - m[z]), e2 = silang(g, e1), l1 = Math.sqrt(titik(e1, e1)), l2 = Math.sqrt(titik(e2, e2));
        const sudut = (p) => { const r = p.map((v, z) => v - m[z]); return Math.atan2(titik(r, e2) / l2, titik(r, e1) / l1); };
        baru.push(unik.sort((p, q) => sudut(p) - sudut(q)));
      }
      muka = baru;
    }
    return muka;
  }
  function volume(muka) {
    let V = 0;
    for (const f of muka) for (let i = 1; i < f.length - 1; i++) V += Math.abs(titik(f[0], silang(f[i], f[i + 1]))) / 6;
    return V;
  }

  /* ---------- Struktur pita: tight-binding sp3s* (Vogl, Hjalmarson, Dow 1983) ---------- */

  const BAHAN = {
    Si: { a: 5.431, Esa: -4.2, Epa: 1.715, Esc: -4.2, Epc: 1.715, Esta: 6.685, Estc: 6.685, Vss: -8.3, Vxx: 1.715, Vxy: 4.575, Vsapc: 5.7292, Vscpa: 5.7292, Vstapc: 5.3749, Vpastc: 5.3749, Da: 0.045, Dc: 0.045 },
    GaAs: { a: 5.653, Esa: -8.3431, Epa: 1.0414, Esc: -2.6569, Epc: 3.6686, Esta: 8.5914, Estc: 6.7386, Vss: -6.4513, Vxx: 1.9546, Vxy: 5.0779, Vsapc: 4.48, Vscpa: 5.7839, Vstapc: 4.8422, Vpastc: 4.8077, Da: 0.421, Dc: 0.174 },
  };
  function pitaTB(nama, k, soc = 0) {       // k dalam 2 pi / a; soc = faktor pengali SOC
    const P = BAHAN[nama], d = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], tanda = [[1, 1, 1, 1], [1, 1, -1, -1], [1, -1, 1, -1], [1, -1, -1, 1]];
    const g = tanda.map((s) => { let re = 0, im = 0; d.forEach((v, l) => { const f = PI / 2 * titik(k, v); re += s[l] * Math.cos(f) / 4; im += s[l] * Math.sin(f) / 4; }); return [re, im]; });
    const n = 10, Re = Array.from({ length: n }, () => new Float64Array(n)), Im = Array.from({ length: n }, () => new Float64Array(n));
    // urutan: sa, pxa, pya, pza, s*a, sc, pxc, pyc, pzc, s*c
    [P.Esa, P.Epa, P.Epa, P.Epa, P.Esta, P.Esc, P.Epc, P.Epc, P.Epc, P.Estc].forEach((v, i) => (Re[i][i] = v));
    const isi = (i, j, V, q) => { Re[i][j] = Re[j][i] = V * g[q][0]; Im[i][j] = V * g[q][1]; Im[j][i] = -V * g[q][1]; };
    isi(0, 5, P.Vss, 0);
    for (let q = 1; q <= 3; q++) {
      isi(0, 5 + q, P.Vsapc, q); isi(q, 5, -P.Vscpa, q); isi(4, 5 + q, P.Vstapc, q); isi(q, 9, -P.Vpastc, q); isi(q, 5 + q, P.Vxx, 0);
    }
    isi(1, 7, P.Vxy, 3); isi(2, 6, P.Vxy, 3); isi(1, 8, P.Vxy, 2); isi(3, 6, P.Vxy, 2); isi(2, 8, P.Vxy, 1); isi(3, 7, P.Vxy, 1);
    if (!soc) { const e = eigHermitian(Re, Im), o = []; for (const v of e) o.push(v, v); return o; }
    const N = 20, R2 = Array.from({ length: N }, () => new Float64Array(N)), I2 = Array.from({ length: N }, () => new Float64Array(N));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { R2[i][j] = R2[i + n][j + n] = Re[i][j]; I2[i][j] = I2[i + n][j + n] = Im[i][j]; }
    for (const [o, D] of [[1, P.Da], [6, P.Dc]]) {
      const l = soc * D / 3, x = o, y = o + 1, z = o + 2, tb = (i, j, re, im) => { R2[i][j] += re; R2[j][i] += re; I2[i][j] += im; I2[j][i] -= im; };
      tb(x, y, 0, -l); tb(x + n, y + n, 0, l); tb(x, z + n, l, 0); tb(y, z + n, 0, -l); tb(x + n, z, -l, 0); tb(y + n, z, 0, -l);
    }
    return eigHermitian(R2, I2);
  }

  /* ---------- Jaringan saraf kecil: energi E(r) dan gaya -dE/dr, dilatih Adam ---------- */

  function acak(benih) { let s = benih >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  class MLP {
    constructor(h = 12, benih = 1) {
      const r = acak(benih), ga = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * PI * r());
      this.uk = [1, h, h, 1]; this.W = []; this.b = [];
      for (let l = 0; l < 3; l++) {
        const [p, q] = [this.uk[l], this.uk[l + 1]];
        this.W.push(Float64Array.from({ length: p * q }, () => ga() * (l === 0 ? 1.6 : 1 / Math.sqrt(p))));
        this.b.push(Float64Array.from({ length: q }, () => (l === 0 ? 1.5 * ga() : 0)));
      }
      this.t = 0; this.m = this.nol(); this.v = this.nol();
    }
    nol() { return { W: this.W.map((w) => new Float64Array(w.length)), b: this.b.map((w) => new Float64Array(w.length)) }; }
    maju(x) {                     // nilai dan turunan terhadap x sekaligus
      let h = [x], dh = [1]; const c = [{ h, dh }];
      for (let l = 0; l < 3; l++) {
        const p = this.uk[l], q = this.uk[l + 1], z = new Float64Array(q), dz = new Float64Array(q), W = this.W[l];
        for (let j = 0; j < q; j++) { let s = this.b[l][j], t = 0; for (let i = 0; i < p; i++) { s += W[j * p + i] * h[i]; t += W[j * p + i] * dh[i]; } z[j] = s; dz[j] = t; }
        if (l < 2) { h = z.map(Math.tanh); dh = dz.map((u, j) => (1 - h[j] * h[j]) * u); } else { h = z; dh = dz; }
        c.push({ h, dh, dz });
      }
      return { E: h[0], dE: dh[0], c };
    }
    gradien(data, wE, wF) {       // data: [{x, E, dE}]
      const g = this.nol(); let rugi = 0;
      for (const s of data) {
        const o = this.maju(s.x), a = o.E - s.E, b = o.dE - s.dE, M = data.length;
        rugi += (wE * a * a + wF * b * b) / M;
        let gh = [2 * wE * a / M], gd = [2 * wF * b / M];
        for (let l = 2; l >= 0; l--) {
          const p = this.uk[l], q = this.uk[l + 1], { h, dz } = o.c[l + 1], ph = o.c[l].h, pd = o.c[l].dh;
          let gz = gh, gdz = gd;
          if (l < 2) { gz = gh.map((u, j) => (1 - h[j] * h[j]) * (u - 2 * h[j] * gd[j] * dz[j])); gdz = gd.map((u, j) => u * (1 - h[j] * h[j])); }
          const nh = new Array(p).fill(0), nd = new Array(p).fill(0);
          for (let j = 0; j < q; j++) {
            g.b[l][j] += gz[j];
            for (let i = 0; i < p; i++) { g.W[l][j * p + i] += gz[j] * ph[i] + gdz[j] * pd[i]; nh[i] += this.W[l][j * p + i] * gz[j]; nd[i] += this.W[l][j * p + i] * gdz[j]; }
          }
          gh = nh; gd = nd;
        }
      }
      return { g, rugi };
    }
    latih(data, lr, wE, wF) {
      const { g, rugi } = this.gradien(data, wE, wF); this.t++;
      const c1 = 1 - 0.9 ** this.t, c2 = 1 - 0.999 ** this.t;
      for (const jn of ["W", "b"]) for (let l = 0; l < 3; l++) {
        const w = this[jn][l], G = g[jn][l], m = this.m[jn][l], v = this.v[jn][l];
        for (let i = 0; i < w.length; i++) { m[i] = 0.9 * m[i] + 0.1 * G[i]; v[i] = 0.999 * v[i] + 0.001 * G[i] * G[i]; w[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8); }
      }
      return rugi;
    }
  }

  /* ---------- Fungsional, bentang energi, gugus atom ---------- */

  const Fx = (s, k = 0.804, m = 0.2195) => 1 + k - k / (1 + m * s * s / k);
  const kasar = [[-1.1, -0.7, 0.55, 0.42, -2.0], [0.9, 0.75, 0.6, 0.5, -2.6], [1.05, -0.95, 0.35, 0.4, -1.35], [-0.75, 0.95, 0.42, 0.34, -1.6]];
  function bentang(x, y) {        // permukaan energi 2D dengan empat lembah; [E, dE/dx, dE/dy]
    let E = 0.22 * (x * x + y * y), gx = 0.44 * x, gy = 0.44 * y;
    for (const [a, b, p, q, A] of kasar) { const e = A * Math.exp(-((x - a) ** 2) / (2 * p * p) - ((y - b) ** 2) / (2 * q * q)); E += e; gx -= e * (x - a) / (p * p); gy -= e * (y - b) / (q * q); }
    return [E, gx, gy];
  }
  function relaksasi(p0, cara, tol, maks = 400, langkahSD = 0.12) {
    let p = p0.slice(), H = [1, 0, 0, 1], v = [0, 0], dt = 0.12, al = 0.1, np = 0, f = bentang(...p); const jejak = [{ p: p.slice(), E: f[0], F: Math.hypot(f[1], f[2]) }];
    for (let i = 0; i < maks && jejak[jejak.length - 1].F > tol; i++) {
      let s;
      if (cara === "bfgs") {
        s = [-(H[0] * f[1] + H[1] * f[2]), -(H[2] * f[1] + H[3] * f[2])];
        if (s[0] * f[1] + s[1] * f[2] >= 0) { H = [1, 0, 0, 1]; s = [-f[1], -f[2]]; }
        const l = Math.hypot(...s); if (l > 0.3) s = s.map((c) => c * 0.3 / l);
        for (let q = 0; q < 12 && bentang(p[0] + s[0], p[1] + s[1])[0] > f[0]; q++) s = s.map((c) => c / 2);
      } else if (cara === "fire") {
        const F = [-f[1], -f[2]], P = F[0] * v[0] + F[1] * v[1], nF = Math.hypot(...F) || 1, nv = Math.hypot(...v);
        if (P > 0) { v = v.map((c, z) => (1 - al) * c + al * nv * F[z] / nF); if (++np > 5) { dt = Math.min(dt * 1.1, 0.35); al *= 0.99; } }
        else { v = [0, 0]; dt *= 0.5; al = 0.1; np = 0; }
        v = v.map((c, z) => c + dt * F[z]); s = v.map((c) => c * dt); const l = Math.hypot(...s); if (l > 0.2) s = s.map((c) => c * 0.2 / l);
      } else s = [-langkahSD * f[1], -langkahSD * f[2]];
      const q = [p[0] + s[0], p[1] + s[1]], h = bentang(...q);
      if (cara === "bfgs") {
        const y = [h[1] - f[1], h[2] - f[2]], sy = s[0] * y[0] + s[1] * y[1];
        if (sy > 1e-10) {
          const r = 1 / sy, A = [1 - r * s[0] * y[0], -r * s[0] * y[1], -r * s[1] * y[0], 1 - r * s[1] * y[1]];
          const T = [A[0] * H[0] + A[1] * H[2], A[0] * H[1] + A[1] * H[3], A[2] * H[0] + A[3] * H[2], A[2] * H[1] + A[3] * H[3]];
          H = [T[0] * A[0] + T[1] * A[1] + r * s[0] * s[0], T[0] * A[2] + T[1] * A[3] + r * s[0] * s[1], T[2] * A[0] + T[3] * A[1] + r * s[1] * s[0], T[2] * A[2] + T[3] * A[3] + r * s[1] * s[1]];
        }
      }
      p = q; f = h; jejak.push({ p: p.slice(), E: f[0], F: Math.hypot(f[1], f[2]) });
      if (Math.hypot(...p) > 20) break;
    }
    return jejak;
  }
  const morse = (r, D = 1, a = 1.6, r0 = 1) => { const u = Math.exp(-a * (r - r0)); return [D * (u * u - 2 * u), D * 2 * a * (u - u * u)]; };
  function gugus(pos, r0 = 1, a = 3.2) {    // energi dan gaya pasangan Morse
    const F = pos.map(() => [0, 0]); let E = 0;
    for (let i = 0; i < pos.length; i++) for (let j = 0; j < i; j++) {
      const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1], r = Math.max(0.35, Math.hypot(dx, dy)), [e, d] = morse(r, 1, a, r0);
      E += e; const f = -d / r; F[i][0] += f * dx; F[i][1] += f * dy; F[j][0] -= f * dx; F[j][1] -= f * dy;
    }
    return { E, F };
  }

  const API = { tridiagTerendah, eigSimetris, eigHermitian, coulomb, pertukaran, KS1D, schrodinger, kisiBalik2, kisiBalik3, bz2, bz3, volume, titik, silang, BAHAN, pitaTB, MLP, acak, Fx, bentang, relaksasi, morse, gugus };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Fisika = API;
})(typeof self !== "undefined" ? self : this);
