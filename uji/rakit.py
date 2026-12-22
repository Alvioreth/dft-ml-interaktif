"""Merakit index.html, dft.html, ml.html dari potongan isi. Jalankan: python uji/rakit.py"""
import pathlib, re, html
A = pathlib.Path(__file__).resolve().parent.parent
KEPALA = """<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{judul}</title>
<meta name="author" content="Wahyu Satria Nusantara">
<meta name="description" content="{desk}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23ffc914'/%3E%3Cg fill='none' stroke='%230e1e3c' stroke-width='2.4'%3E%3Ccircle cx='16' cy='16' r='4'/%3E%3Ccircle cx='16' cy='16' r='10'/%3E%3C/g%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400..900&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<link rel="stylesheet" href="css/gaya.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<script defer src="js/fisika.js"></script>
<script defer src="js/lab.js"></script>
<script defer src="js/{js}"></script>
</head>
<body>
"""
NAV = """<nav class="jalur" aria-label="Daftar adegan"><a class="rumah" href="index.html">Dari elektron ke bahan</a><div class="rel"></div><div class="kini"><span></span><button class="tombol" type="button">Jeda animasi</button></div></nav>
"""
KAKI = """<footer class="kaki"><div>{isi}<p class="pembuat">Dibuat oleh Wahyu Satria Nusantara</p></div></footer>
<div class="tanda-air" aria-hidden="true">Dibuat oleh Wahyu Satria Nusantara</div>
</body>
</html>
"""
def tex(s): return re.sub(r"\$(.+?)\$", lambda m: '<span data-tex="%s"></span>' % html.escape(m[1], quote=True), s)
def baca_definisi(teks):
    """Hasil: {id: (judul, kotak definisi dan arti simbol)}"""
    out = {}
    for blok in re.split(r"^(?=@)", teks, flags=re.M)[1:]:
        kep, *baris = [b.strip() for b in blok.splitlines() if b.strip()]
        kunci, judul = [x.strip() for x in kep[1:].split("|")]
        sim = [b.split(" : ", 1) for b in baris if b.startswith("$")]
        d = [b.split(" = ", 1) for b in baris if not b.startswith("$")]
        assert all(len(x) == 2 for x in sim + d), kunci
        h = '<div class="definisi"><h4>Definisi</h4><dl>' + "".join(f"<div><dt><dfn>{a}</dfn></dt><dd>{tex(b)}</dd></div>" for a, b in d) + "</dl></div>"
        if sim: h += '<div class="definisi simbol"><h4>Arti simbol</h4><dl>' + "".join(f"<div><dt>{tex(a)}</dt><dd>{tex(b)}</dd></div>" for a, b in sim) + "</dl></div>"
        out[kunci] = (judul, h)
    return out
def paragraf(s):
    s = re.sub(r"^\$\$(.+?)\$\$$", lambda m: '<div class="rumus" data-tex="%s"></div>' % html.escape(m[1], quote=True), s.strip(), flags=re.M)
    return "\n".join(l if (not l.strip() or re.match(r"\s*<(?!b>|i>|code>|span)", l)) else f"<p>{l}</p>" for l in tex(s).splitlines())
MISAL = {k: paragraf(v) for k, v in re.findall(r"^@(\w+)\n(.+?)(?=^@|\Z)", (A / "isi" / "permisalan.txt").read_text(encoding="utf-8"), flags=re.M | re.S)}
DEF = baca_definisi((A / "isi" / "definisi.txt").read_text(encoding="utf-8"))
def adegan(teks):
    """@adegan id | nama pendek | judul | [penuh]  lalu baris inti, lalu isi catatan sampai @adegan/@bagian berikutnya."""
    out = []
    for blok in re.split(r"^(?=@(?:adegan|bagian) )", teks, flags=re.M):
        blok = blok.strip()
        if not blok: continue
        kep, _, sisa = blok.partition("\n"); inti, _, isi = sisa.strip().partition("\n")
        if kep.startswith("@bagian"):
            out.append(f'<section class="bagian"><div><h2>{kep[8:].strip()}</h2><p>{inti}</p></div></section>\n'); continue
        f = [x.strip() for x in kep[8:].split("|")]
        judul, definisi = DEF[f[0]]
        cerita, _, catatan = isi.partition("\n---\n"); assert catatan, f[0]
        cerita, catatan, inti = paragraf(cerita), paragraf(catatan), tex(inti)
        panggung = '<div class="berkas"><ol></ol><div class="arti" aria-live="polite"></div></div>' if "berkas" in f[3:] else '<div><canvas role="img" aria-label="Animasi: %s"></canvas></div><div class="kendali"></div><p class="baca"></p>' % html.escape(f[2])
        out.append(f'<section class="adegan" id="{f[0]}" data-nama="{f[1]}"><h3>{judul}</h3><div class="misal"><h4>Bayangkan begini</h4>{MISAL[f[0]]}</div><div class="cerita">{cerita}</div><p class="inti">{inti}</p><div class="susun{" penuh" if len(f) > 3 else ""}"><div class="panggung" id="p-{f[0]}">{panggung}</div><div class="catatan">\n{catatan}\n</div></div><details class="kamus"><summary>Definisi dan arti simbol</summary>{definisi}</details></section>\n')
    return "".join(out)
def halaman(nama, judul, desk, js, badan, kaki, nav=True):
    (A / nama).write_text(KEPALA.format(judul=judul, desk=desk, js=js) + (NAV if nav else "") + badan + KAKI.format(isi=kaki), encoding="utf-8")
PEMBUKA = '<header class="pembuka" id="pembuka"><canvas aria-hidden="true"></canvas><div class="isi"><div class="plat">{}</div></div></header>\n'
LEGENDA = '<ul class="legenda"><li><i style="background:#ffc914"></i>Kerapatan elektron</li><li><i style="background:#45cfe0"></i>Potensial</li><li><i style="background:#c39bff"></i>Orbital</li><li><i style="background:#ff7a5c"></i>Energi dan gaya</li></ul>'
KD = """<p>Semua animasi dihitung langsung di peramban ini, bukan rekaman. Sistemnya sengaja dibuat kecil (satu dimensi, dua dimensi, atau model tight-binding) supaya bisa diubah-ubah seketika. Polanya sama dengan perhitungan sungguhan, tetapi angkanya jangan dikutip sebagai hasil DFT.</p>"""
isi = A / "isi"
halaman("index.html", "Dari elektron ke bahan: DFT dan machine learning", "Belajar teori fungsional kerapatan dan potensial machine learning lewat animasi interaktif berbahasa Indonesia.", "beranda.js",
  PEMBUKA.format('<h1>Dari elektron ke bahan</h1><p>Belajar DFT dan potensial machine learning dengan menggeser, menyeret, dan merusaknya sendiri. Gerakkan kursor: garis kontur di belakang tulisan ini adalah kerapatan elektron yang ikut berubah.</p>')
  + '<main class="pilihan"><a class="pintu" href="dft.html"><canvas id="k-dft" aria-hidden="true"></canvas><div><h2>Teori fungsional kerapatan</h2><p>Mulai dari persoalan banyak elektron, lalu zona Brillouin dan cara menentukannya, sampai arti setiap parameter di berkas masukan.</p></div></a>'
  + '<a class="pintu" href="ml.html"><canvas id="k-ml" aria-hidden="true"></canvas><div><h2>Machine learning untuk atom</h2><p>Bagaimana jaringan saraf belajar energi dan gaya dari DFT, dari graf kristal sampai relaksasi struktur.</p></div></a></main>',
  KD, nav=False)
halaman("dft.html", "DFT interaktif: fisika, zona Brillouin, dan parameter", "Animasi interaktif teori fungsional kerapatan: Kohn–Sham, SCF, zona Brillouin, struktur pita, dan arti parameter komputasi.", "dft.js",
  PEMBUKA.format('<h1>Teori fungsional kerapatan</h1><p>Bagaimana komputer menghitung sifat bahan hanya dari letak atomnya? Kita mulai dari nol, dengan permisalan sehari-hari. Setiap warna selalu punya arti yang sama di rumus dan animasi.</p>' + LEGENDA)
  + "<main>" + adegan((isi / "dft.txt").read_text(encoding="utf-8")) + "</main>",
  KD + '<p>Rujukan: Hohenberg dan Kohn (1964); Kohn dan Sham (1965); Perdew, Burke, dan Ernzerhof (1996); Monkhorst dan Pack (1976); Blöchl (1994); Grimme dkk. (2010). Parameter tight-binding Si dan GaAs dari Vogl, Hjalmarson, dan Dow (1983). Lanjut ke <a href="ml.html">machine learning untuk atom</a>.</p>')
halaman("ml.html", "Potensial machine learning interaktif", "Animasi interaktif potensial antaratom machine learning: deskriptor, graf kristal, message passing, pelatihan, dan relaksasi.", "ml.js",
  PEMBUKA.format('<h1>Machine learning untuk atom</h1><p>DFT memberi jawaban yang teliti, tetapi mahal. Machine learning seperti murid yang belajar dari jawaban DFT, lalu bisa menjawab sendiri ribuan kali lebih cepat. Di sini Anda melatih murid itu sampai pintar.</p>' + LEGENDA)
  + "<main>" + adegan((isi / "ml.txt").read_text(encoding="utf-8")) + "</main>",
  KD + '<p>Rujukan: Behler dan Parrinello (2007); Batzner dkk. (2022); Deng dkk. (2023) untuk CHGNet; Bitzek dkk. (2006) untuk FIRE. Kembali ke <a href="dft.html">teori fungsional kerapatan</a>.</p>')
print("selesai")
