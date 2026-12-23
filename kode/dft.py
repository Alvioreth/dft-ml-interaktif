#@ pasang
# Runtime: CPU, dengan High-RAM bila ada. Quantum ESPRESSO 7.6 diambil dari conda-forge.
!mkdir -p /content/mm && curl -Ls https://micro.mamba.pm/api/micromamba/linux-64/latest | tar -xj -C /content/mm bin/micromamba
![ -x /content/qe/bin/pw.x ] || /content/mm/bin/micromamba create -y -q -r /content/mamba -p /content/qe -c conda-forge qe=7.6 openmpi > /dev/null 2>&1
!pip install -q ase
!ls -l /content/qe/bin/pw.x
from google.colab import drive
drive.mount("/content/drive")

#@ atur
import os, re, glob, gzip, json, shutil, subprocess, time, urllib.request
import numpy as np, pandas as pd
import matplotlib.pyplot as plt
from ase import Atoms
from ase.io import read, write

NAMA = "CsPbBr3"                                   # samakan dengan notebook ML
CIF = "/content/bahan.cif"                         # hanya dipakai bila tidak ada kandidat dari notebook ML
HASIL = f"/content/drive/MyDrive/dft_ml/{NAMA}"    # hasil disimpan di Drive
KERJA = f"/content/kerja/{NAMA}"                   # disk mesin Colab: cepat, tetapi hilang saat sesi berakhir
PSEUDO = "/content/pseudo"
ECUTWFC, ECUTRHO = 50.0, 400.0                     # Ry, pastikan lewat uji konvergensi
JARAK_K = dict(relaks=0.25, scf=0.165, dos=0.10)   # 1/Å, makin kecil makin rapat titik-k-nya
EG_EKSPERIMEN = None                               # eV, isi untuk koreksi scissor pada sifat optik, misalnya 2.3

# Pseudopotensial PAW. Unsur lain: cari nama berkasnya di pseudopotentials.quantum-espresso.org, lalu tambahkan.
PP = {"H": "H.pbe-kjpaw_psl.1.0.0.UPF", "C": "C.pbe-n-kjpaw_psl.1.0.0.UPF", "N": "N.pbe-n-kjpaw_psl.1.0.0.UPF",
      "Cl": "Cl.pbe-n-kjpaw_psl.1.0.0.UPF", "Br": "Br.pbe-n-kjpaw_psl.1.0.0.UPF", "I": "I.pbe-n-kjpaw_psl.1.0.0.UPF",
      "Cs": "Cs.pbe-spn-kjpaw_psl.1.0.0.UPF", "Sn": "Sn.pbe-dn-kjpaw_psl.1.0.0.UPF", "Pb": "Pb.pbe-dn-kjpaw_psl.1.0.0.UPF"}

NP = os.cpu_count()
os.environ["PATH"] = "/content/qe/bin:" + os.environ["PATH"]
os.environ.update(OPAL_PREFIX="/content/qe", OMP_NUM_THREADS="1", OMPI_ALLOW_RUN_AS_ROOT="1",
                  OMPI_ALLOW_RUN_AS_ROOT_CONFIRM="1", OMPI_MCA_hwloc_base_binding_policy="none",
                  OMPI_MCA_btl_vader_single_copy_mechanism="none", PRTE_MCA_hwloc_default_binding_policy="none",
                  PRTE_MCA_rmaps_default_mapping_policy=":oversubscribe")
for d in (HASIL, KERJA, PSEUDO):
    os.makedirs(d, exist_ok=True)

kandidat = sorted(glob.glob(f"{HASIL}/kandidat*_chgnet.cif")) or ([CIF] if os.path.exists(CIF) else [])
KANDIDAT = [read(f) for f in kandidat]
if not KANDIDAT:                                   # contoh bawaan: perovskit kubik CsPbBr3
    KANDIDAT = [Atoms("CsPbBr3", scaled_positions=[(0, 0, 0), (.5, .5, .5), (.5, .5, 0), (.5, 0, .5), (0, .5, .5)],
                      cell=[5.87] * 3, pbc=True)]
UNSUR = sorted(set(KANDIDAT[0].get_chemical_symbols()))
kurang = [u for u in UNSUR if u not in PP]
assert not kurang, f"Tambahkan pseudopotensial untuk {kurang} ke dalam PP"
for u in UNSUR:
    for f in (PP[u], PP[u].replace(".pbe-", ".rel-pbe-")):       # versi .rel- dipakai saat SOC dihitung
        if not os.path.exists(f"{PSEUDO}/{f}"):
            urllib.request.urlretrieve(f"https://pseudopotentials.quantum-espresso.org/upf_files/{f}", f"{PSEUDO}/{f}")
print(f"{len(KANDIDAT)} kandidat, unsur {UNSUR}, {NP} inti prosesor")

#@ bantu
def kisi_k(at, tahap):
    "Banyaknya titik-k di setiap arah. Sel yang panjang butuh titik-k lebih sedikit."
    return tuple(max(1, round(2 * np.pi / L / JARAK_K[tahap])) for L in at.cell.lengths())

def bagi_k(n):
    "Banyaknya kelompok titik-k yang dihitung bersamaan: pembagi NP terbesar, paling banyak 12."
    return max(d for d in range(1, max(1, min(NP, 12, int(n))) + 1) if NP % d == 0)

def masukan_pw(at, calc, nama, kisi=None, soc=False, nbnd=None, tetra=False, ecut=None, titik=None):
    "Menulis berkas masukan pw.x."
    simbol = at.get_chemical_symbols()
    jenis = [u for u in PP if u in simbol]
    ew, er = ecut or (ECUTWFC, ECUTRHO)
    relaks = calc == "vc-relax"
    kontrol = [f"calculation = '{calc}'", f"prefix = '{nama}'", f"pseudo_dir = '{PSEUDO}/'", "outdir = './out/'",
               "verbosity = 'high'"]
    if calc in ("scf", "vc-relax"):
        kontrol += ["tprnfor = .true.", "tstress = .true."]
    if relaks:
        kontrol += ["forc_conv_thr = 1.0d-3", "etot_conv_thr = 1.0d-4", "nstep = 200"]
    if calc == "nscf":
        kontrol += ["disk_io = 'low'"]
    sistem = ["ibrav = 0", f"nat = {len(at)}", f"ntyp = {len(jenis)}", f"ecutwfc = {ew}", f"ecutrho = {er}",
              "vdw_corr = 'dft-d3'"]
    sistem += ["occupations = 'tetrahedra_opt'"] if tetra else \
              ["occupations = 'smearing'", "smearing = 'gaussian'", "degauss = 0.01"]
    if nbnd:
        sistem += [f"nbnd = {nbnd}"]
    if soc:
        sistem += ["noncolin = .true.", "lspinorb = .true."]
    elektron = [f"conv_thr = {'1.0d-8' if relaks else '1.0d-9'}", "electron_maxstep = 150",
                f"mixing_beta = {0.4 if relaks else 0.35}"]
    if calc in ("bands", "nscf"):
        elektron += ["diago_full_acc = .true.", "diago_thr_init = 1.0d-8"]
    blok = lambda n, isi: f"&{n}\n" + ",\n".join("  " + x for x in isi) + "\n/\n"
    t = blok("CONTROL", kontrol) + blok("SYSTEM", sistem) + blok("ELECTRONS", elektron)
    if relaks:
        t += "&IONS\n  ion_dynamics = 'bfgs'\n/\n&CELL\n  cell_dynamics = 'bfgs',\n  press_conv_thr = 0.5\n/\n"
    massa = dict(zip(simbol, at.get_masses()))
    t += "ATOMIC_SPECIES\n" + "".join(
        f"  {u:<2} {massa[u]:8.3f}  {PP[u].replace('.pbe-', '.rel-pbe-') if soc else PP[u]}\n" for u in jenis)
    t += "\nCELL_PARAMETERS (angstrom)\n" + "".join("  %.8f  %.8f  %.8f\n" % tuple(v) for v in at.cell.array)
    t += "\nATOMIC_POSITIONS (angstrom)\n" + "".join(
        "  %-2s %13.8f %13.8f %13.8f\n" % (s, *p) for s, p in zip(simbol, at.positions))
    if titik is not None:
        return t + f"\nK_POINTS (crystal)\n  {len(titik)}\n" + "".join("  %.8f %.8f %.8f 1.0\n" % tuple(k) for k in titik)
    return t + "\nK_POINTS (automatic)\n  %d %d %d 0 0 0\n" % tuple(kisi)

def jalankan(tahap, berkas, teks, exe="pw.x", nk=1, untuk=None):
    """Menjalankan program QE. Bila hasilnya sudah ada di Drive dan masukannya sama, hitungan dilewati.
    untuk = tahap berikutnya yang membaca fungsi gelombang dari disk mesin. Selama tahap itu belum selesai,
    hitungan ini diulang pada sesi baru, karena disk mesinnya sudah kosong."""
    folder, simpan = f"{KERJA}/{tahap}", f"{HASIL}/{tahap}"
    os.makedirs(folder, exist_ok=True); os.makedirs(simpan, exist_ok=True)
    baca = lambda f: open(f, errors="replace").read() if os.path.exists(f) else ""
    beres = lambda f: "JOB DONE" in baca(f)
    aman = untuk is None or beres(f"{simpan}/{untuk}.out") or beres(f"{folder}/{berkas}.out")
    if baca(f"{simpan}/{berkas}.in") == teks and beres(f"{simpan}/{berkas}.out") and aman:
        print(f"   {berkas}: sudah pernah selesai, dipakai ulang")
        return baca(f"{simpan}/{berkas}.out")
    open(f"{folder}/{berkas}.in", "w").write(teks)
    paralel = "" if exe == "dos.x" else f"mpirun --oversubscribe -np {NP} "
    kelompok = f"-nk {nk} " if exe in ("pw.x", "epsilon.x") else ""
    print(f"   {exe} {berkas} ...", flush=True)
    t0 = lapor = time.time()
    p = subprocess.Popen(f"cd '{folder}' && {paralel}{exe} {kelompok}-in {berkas}.in > {berkas}.out 2>&1", shell=True)
    while p.poll() is None:
        time.sleep(2)
        if time.time() - lapor > 120:              # laporan kemajuan setiap 2 menit
            lapor = time.time()
            energi = re.findall(r"!\s+total energy\s+=\s+(-?[\d.]+)", baca(f"{folder}/{berkas}.out"))
            print(f"      {(lapor - t0) / 60:5.1f} menit, {len(energi)} SCF selesai", flush=True)
    out = baca(f"{folder}/{berkas}.out")
    if nk > 1 and "no k-points" in out:            # simetri tinggi: titik-k lebih sedikit daripada kelompoknya
        return jalankan(tahap, berkas, teks, exe, 1, untuk)
    for f in glob.glob(f"{folder}/*"):             # salin berkas hasil yang baru ke Drive
        if os.path.isfile(f) and os.path.getmtime(f) >= t0 - 1:
            shutil.copy2(f, simpan)
    assert "JOB DONE" in out, f"{berkas} gagal:\n{out[-1500:]}"
    print(f"      selesai dalam {(time.time() - t0) / 60:.1f} menit", flush=True)
    return out

def baca_pita(out):
    "Energi setiap pita (eV) di setiap titik-k."
    pita, kini = [], None
    for baris in out.splitlines():
        if re.match(r"\s+k =.*bands \(ev\)", baris):
            kini = []; pita.append(kini)
        elif kini is not None:
            if any(s in baris for s in ("Fermi", "highest", "Writing", "occupation numbers", "End of", "convergence")):
                kini = None
            else:
                kini.extend(float(v) for v in re.findall(r"-?\d+\.\d+", baris.replace("-", " -")))
    n = min(len(p) for p in pita)
    return np.array([p[:n] for p in pita])

def cari(pola, out):
    "Angka terakhir di keluaran yang cocok dengan pola."
    return float(re.findall(pola, out)[-1])

ENERGI, ELEKTRON = r"!\s+total energy\s+=\s+(-?[\d.]+)", r"number of electrons\s+=\s+([\d.]+)"

#@ konvergensi
at = KANDIDAT[0]
kisi = kisi_k(at, "relaks")
E = {}
for ew in range(30, 61, 5):                        # energi potong dinaikkan sedikit demi sedikit
    out = jalankan("uji", f"ecut{ew}", masukan_pw(at, "scf", f"ecut{ew}", kisi, ecut=(ew, 8 * ew)), nk=bagi_k(np.prod(kisi) // 2))
    E[ew] = cari(ENERGI, out) / len(at)
Ek = {}
for n in range(2, 8):                              # titik-k dirapatkan sedikit demi sedikit
    out = jalankan("uji", f"k{n}", masukan_pw(at, "scf", f"k{n}", (n, n, n)), nk=bagi_k(n ** 3 // 2))
    Ek[n] = cari(ENERGI, out) / len(at)

fig, ax = plt.subplots(1, 2, figsize=(10, 3.6))
for a, d, nama in zip(ax, (E, Ek), ("ecutwfc (Ry)", "n pada kisi n×n×n")):
    x, y = list(d), 1000 * (np.array(list(d.values())) - list(d.values())[-1])
    a.plot(x, y, "o-"); a.axhspan(-1, 1, color="0.9", zorder=0)              # daerah abu-abu = selisih di bawah 1 mRy
    a.set(xlabel=nama, ylabel="selisih energi (mRy/atom)")
plt.tight_layout(); plt.savefig(f"{HASIL}/uji_konvergensi.png", dpi=200); plt.show()

#@ relaks
hasil = []
for k, at in enumerate(KANDIDAT):
    kisi = kisi_k(at, "relaks")
    print(f"kandidat {k}: {len(at)} atom, titik-k {kisi}")
    out = jalankan(f"relaks{k}", "relaks", masukan_pw(at, "vc-relax", f"relaks{k}", kisi), nk=bagi_k(np.prod(kisi) // 2))
    if "End of BFGS" not in out or "maximum number of steps" in out:
        print("      belum konvergen, kandidat ini dilewati"); continue
    akhir = read(f"{HASIL}/relaks{k}/relaks.out", format="espresso-out", index=-1)
    pita = baca_pita(out)[-int(cari(r"number of k points=\s+(\d+)", out)):]
    isi = round(cari(ELEKTRON, out)) // 2          # tanpa SOC: satu pita memuat dua elektron
    hasil.append(dict(kandidat=k, E_eV_atom=akhir.get_potential_energy() / len(akhir),
                      Eg_PBE=pita[:, isi].min() - pita[:, isi - 1].max(), volume=akhir.get_volume(), struktur=akhir))
tabel = pd.DataFrame(hasil).sort_values("E_eV_atom")
tabel["selisih_meV_atom"] = 1000 * (tabel.E_eV_atom - tabel.E_eV_atom.min())
write(f"{HASIL}/akhir_dft.cif", tabel.iloc[0].struktur)                      # pemenangnya = energi terendah
tabel.drop(columns="struktur").to_csv(f"{HASIL}/peringkat_dft.csv", index=False)
print(tabel.drop(columns="struktur").round(4).to_string(index=False))

#@ scf
at = read(f"{HASIL}/akhir_dft.cif")
kisi = kisi_k(at, "scf")
out = jalankan("soc", "scf", masukan_pw(at, "scf", "soc", kisi, soc=True), nk=bagi_k(np.prod(kisi) // 2), untuk="pdos")
NISI = round(cari(ELEKTRON, out))                  # dengan SOC: satu pita memuat satu elektron
print("energi total %.6f Ry, %d elektron" % (cari(ENERGI, out), NISI))

#@ pita
jalur = at.cell.bandpath(npoints=120, eps=2e-2)    # lintasan zona Brillouin dipilih otomatis dari bentuk selnya
out = jalankan("soc", "pita", masukan_pw(at, "bands", "soc", soc=True, nbnd=NISI + 20, titik=jalur.kpts), nk=bagi_k(120), untuk="proyeksi")
E = baca_pita(out)
iv, ic = E[:, NISI - 1].argmax(), E[:, NISI].argmin()
VBM, EG = E[iv, NISI - 1], E[ic, NISI] - E[iv, NISI - 1]
print(f"Eg PBE+SOC = {EG:.3f} eV ({'langsung' if iv == ic else 'tidak langsung'})")
print("VBM di k =", jalur.kpts[iv].round(3), "  CBM di k =", jalur.kpts[ic].round(3))

# Orbital apa yang menyusun setiap pita?
pr = jalankan("soc", "proyeksi", "&PROJWFC\n  prefix = 'soc', outdir = './out/', lsym = .false.,\n"
              "  filpdos = 'pitaproj', DeltaE = 0.1, ngauss = 0, degauss = 0.01\n/\n", exe="projwfc.x")
orbital = {int(n): f"{u}-{'spdf'[int(l)]}" for n, u, l in
           re.findall(r"state #\s*(\d+): atom\s+\d+\s*\((\w+)\s*\), wfc\s+\d+\s*\(l=(\d)", pr)}
W = {o: np.zeros(E.shape) for o in sorted(set(orbital.values()))}
for ik, blok in enumerate(re.split(r"\n\s*k =\s", pr)[1:]):
    for ib, isi in enumerate(re.split(r"=+ e\(\s*\d+\) =", blok)[1:E.shape[1] + 1]):
        for w, n in re.findall(r"([\d.]+)\*\[#\s*(\d+)\]", isi.split("|psi|^2")[0]):
            W[orbital[int(n)]][ik, ib] += float(w)
utama = sorted(W, key=lambda o: -W[o][:, NISI - 6:NISI + 6].sum())[:3]       # tiga orbital terbesar di dekat celah
warna = np.array(["#257de0", "#f47230", "#00a37a"])

from matplotlib.collections import LineCollection
x, X, label = jalur.get_linear_kpoint_axis()
fig, ax = plt.subplots(figsize=(5.4, 6))
for j in range(E.shape[1]):
    titik = np.column_stack([x, E[:, j] - VBM])
    ruas = np.stack([titik[:-1], titik[1:]], axis=1)[np.diff(x) > 1e-8]      # lewati lompatan lintasan
    bobot = np.array([W[o][:-1, j] for o in utama])[:, np.diff(x) > 1e-8]
    ax.add_collection(LineCollection(ruas, colors=warna[bobot.argmax(axis=0)], linewidths=1.6))
for v in X:
    ax.axvline(v, color="k", lw=0.8, ls=":")
ax.axhline(0, color="k", lw=0.8, ls="--")
ax.set(xlim=(x[0], x[-1]), ylim=(-5, 5), ylabel="E − E$_{VBM}$ (eV)", title=f"{NAMA}, Eg = {EG:.2f} eV (PBE+SOC)")
tanda = {}                                         # titik lompat punya dua nama, misalnya X|M
for v, l in zip(X.round(6), label):
    tanda[v] = f"{tanda[v]}|{l}" if v in tanda else l
ax.set_xticks(list(tanda)); ax.set_xticklabels([l.replace("G", "Γ") for l in tanda.values()])
for o, w in zip(utama, warna):
    ax.plot([], [], color=w, lw=3, label=o)
ax.legend(loc="upper left")
plt.tight_layout(); plt.savefig(f"{HASIL}/pita.png", dpi=300); plt.show()
json.dump(dict(NISI=NISI, VBM=float(VBM), EG=float(EG), k_vbm=jalur.kpts[iv].tolist(), k_cbm=jalur.kpts[ic].tolist()),
          open(f"{HASIL}/tepi_pita.json", "w"), indent=1)

#@ massa
DK, N = 0.01, 6                                    # jarak antartitik (1/Å) dan banyaknya titik di tiap arah
HBAR2_2M = 3.80998                                 # ħ²/2m0 dalam eV Å²
EPS = 6.2                                          # permitivitas perkiraan, ganti dengan nilai bahan Anda
tepi = json.load(open(f"{HASIL}/tepi_pita.json"))
balik = 2 * np.pi * np.linalg.inv(at.cell.array).T
titik = []
for nama in ("k_vbm", "k_cbm"):
    k0 = np.round(2 * np.array(tepi[nama])) / 2    # titik simetri terdekat, misalnya Γ atau R
    if np.linalg.norm((k0 - tepi[nama]) @ balik) > 0.1:
        print(f"PERHATIAN: {nama} jauh dari titik simetri, jadi massa dari sel ini tidak berlaku")
    titik += [k0 + n * DK * np.eye(3)[j] @ at.cell.array.T / (2 * np.pi) for j in range(3) for n in range(N + 1)]
out = jalankan("soc", "massa", masukan_pw(at, "bands", "soc", soc=True, nbnd=NISI + 8, titik=titik), nk=bagi_k(len(titik)))
E, k2, m = baca_pita(out), (np.arange(N + 1) * DK) ** 2, {}
for a, (nama, i) in enumerate((("hole", NISI - 2), ("elektron", NISI))):
    balik_m = []
    for j in range(3):
        e = E[(3 * a + j) * (N + 1):(3 * a + j + 1) * (N + 1), i:i + 2].mean(axis=1)     # rata-rata pasangan pita SOC
        c = np.polyfit(k2, e, 2)[1]                # E = E0 + c k² + d k⁴
        balik_m.append((-c if nama == "hole" else c) / HBAR2_2M)
    m[nama] = 3 / sum(balik_m)
    print(f"massa {nama}: {m[nama]:.3f} m0, arah x y z:", np.round(1 / np.array(balik_m), 3))
MU = m["hole"] * m["elektron"] / (m["hole"] + m["elektron"])
print(f"massa tereduksi {MU:.3f} m0, energi ikat eksiton {13605.693 * MU / EPS ** 2:.1f} meV bila eps = {EPS}")
json.dump(dict(m, mu=MU), open(f"{HASIL}/massa_efektif.json", "w"), indent=1)

#@ dos
kisi = kisi_k(at, "dos")
jalankan("soc", "nscf", masukan_pw(at, "nscf", "soc", kisi, soc=True, nbnd=NISI + 40, tetra=True),
         nk=bagi_k(np.prod(kisi) // 2), untuk="pdos")
rentang = f"Emin = {VBM - 8:.2f}, Emax = {VBM + 8:.2f}, DeltaE = 0.02"
jalankan("soc", "dos", f"&DOS\n  prefix = 'soc', outdir = './out/', fildos = 'total.dos',\n  {rentang}\n/\n", exe="dos.x")
jalankan("soc", "pdos", f"&PROJWFC\n  prefix = 'soc', outdir = './out/', filpdos = 'pdos',\n  {rentang}, ngauss = 0, degauss = 0.003\n/\n", exe="projwfc.x")
total, pdos = np.loadtxt(f"{HASIL}/soc/total.dos"), {}
for f in glob.glob(f"{HASIL}/soc/pdos.pdos_atm#*"):
    unsur, l = re.search(r"atm#\d+\((\w+)\)_wfc#\d+\(([spdf])", f).groups()
    d = np.loadtxt(f)
    pdos[f"{unsur}-{l}"] = pdos.get(f"{unsur}-{l}", 0) + d[:, 1]
energi = d[:, 0] - VBM
dekat = abs(energi) < 5
fig, ax = plt.subplots(figsize=(6.6, 4.6))
ax.fill_between(total[:, 0] - VBM, total[:, 1], color="0.86", label="total")
for o in sorted(pdos, key=lambda o: -pdos[o][dekat].max())[:4]:
    ax.plot(energi, pdos[o], lw=1.8, label=o)
ax.axvline(0, color="k", lw=1, ls="--")
ax.set(xlim=(-6, 6), ylim=(0, 1.2 * total[abs(total[:, 0] - VBM) < 6, 1].max()), xlabel="E − E$_{VBM}$ (eV)", ylabel="DOS (keadaan/eV)", title=NAMA)
ax.legend(); plt.tight_layout(); plt.savefig(f"{HASIL}/dos.png", dpi=300); plt.show()
pd.DataFrame({"E_eV": energi, **pdos}).to_csv(f"{HASIL}/pdos.csv", index=False)

#@ optik
ECUT_NC, N_OPTIK, PITA_KOSONG = 80.0, 8, 60        # epsilon.x tidak menerima PAW, jadi dipakai pseudopotensial lain
def masukan_nc(calc, kartu_k, nbnd=None):
    baris = []
    for u in UNSUR:
        f = f"{PSEUDO}/{u}_nc.upf"
        if not os.path.exists(f):
            r = urllib.request.urlopen(f"http://www.pseudo-dojo.org/pseudos/nc-fr-04_pbe_standard/{u}.upf.gz").read()
            open(f, "wb").write(gzip.decompress(r) if r[:2] == b"\x1f\x8b" else r)
        baris.append(f"  {u} {at.get_masses()[at.get_chemical_symbols().index(u)]:.3f} {u}_nc.upf\n")
    return (f"&CONTROL\n  calculation = '{calc}', prefix = 'nc', pseudo_dir = '{PSEUDO}/', outdir = './out/', disk_io = 'low'\n/\n"
            f"&SYSTEM\n  ibrav = 0, nat = {len(at)}, ntyp = {len(UNSUR)}, ecutwfc = {ECUT_NC}, ecutrho = {4 * ECUT_NC},\n"
            "  occupations = 'fixed', noncolin = .true., lspinorb = .true.\n"
            + (f"  nbnd = {nbnd}, nosym = .true., noinv = .true.\n" if nbnd else "") + "/\n&ELECTRONS\n  conv_thr = 1.0d-8\n"
            + ("  diago_full_acc = .true., diago_thr_init = 1.0d-8\n" if nbnd else "") + "/\nATOMIC_SPECIES\n" + "".join(baris)
            + "CELL_PARAMETERS angstrom\n" + "".join("  %.9f %.9f %.9f\n" % tuple(v) for v in at.cell.array)
            + "ATOMIC_POSITIONS crystal\n" + "".join("  %s %.9f %.9f %.9f\n" % (s, *p) for s, p in
                                                     zip(at.get_chemical_symbols(), at.get_scaled_positions())) + kartu_k)

kisi = kisi_k(at, "scf")
out = jalankan("optik", "scf", masukan_nc("scf", "K_POINTS automatic\n  %d %d %d 0 0 0\n" % kisi), nk=bagi_k(np.prod(kisi) // 2), untuk="eps")
n_isi, r = round(cari(ELEKTRON, out)), range(N_OPTIK)
q = [(np.array([a, b, c]) + 0.5) / N_OPTIK for a in range(N_OPTIK // 2) for b in r for c in r]
kartu = f"K_POINTS crystal\n{len(q)}\n" + "".join("  %.8f %.8f %.8f 1.0\n" % tuple(v) for v in q)
jalankan("optik", "nscf", masukan_nc("nscf", kartu, nbnd=n_isi + PITA_KOSONG), nk=bagi_k(len(q)), untuk="eps")
jalankan("optik", "eps", "&INPUTPP\n  outdir = './out/', prefix = 'nc', calculation = 'eps'\n/\n&ENERGY_GRID\n"
         "  smeartype = 'gauss', intersmear = 0.1, wmin = 0.0, wmax = 30.0, nw = 3001\n/\n", exe="epsilon.x", nk=bagi_k(len(q)))
e1, e2 = (np.loadtxt(f"{HASIL}/optik/{f}_nc.dat") for f in ("epsr", "epsi"))
w, e1, e2 = e2[:, 0], e1[:, 1:4].mean(axis=1), e2[:, 1:4].mean(axis=1)
if EG_EKSPERIMEN:                                  # scissor: geser celah ke nilai percobaan, lalu hitung ulang e1
    e2 = np.interp(w - (EG_EKSPERIMEN - EG), w, e2, left=0)
    ganjil = lambda i: np.arange(len(w)) % 2 != i % 2                        # Kramers-Kronig, cara Maclaurin
    e1 = np.array([1 + 4 / np.pi * (w[1] - w[0]) * np.sum((w * e2)[ganjil(i)] / (w[ganjil(i)] ** 2 - v ** 2)) for i, v in enumerate(w)])
mutlak = np.hypot(e1, e2)
n, k = np.sqrt((mutlak + e1) / 2), np.sqrt(np.maximum(mutlak - e1, 0) / 2)
optik = pd.DataFrame(dict(E_eV=w, eps1=e1, eps2=e2, n=n, k=k, alpha_per_cm=2 * w * k / 1973.27 * 1e8,
                          R=((n - 1) ** 2 + k ** 2) / ((n + 1) ** 2 + k ** 2)))
optik.to_csv(f"{HASIL}/optik.csv", index=False)
fig, ax = plt.subplots(2, 2, figsize=(10, 7))
for a, kolom, judul in zip(ax.flat, (["eps1", "eps2"], ["alpha_per_cm"], ["n", "k"], ["R"]),
                           ("Fungsi dielektrik", "Koefisien absorpsi (1/cm)", "Indeks bias dan k", "Reflektivitas")):
    optik.plot("E_eV", kolom, ax=a, xlim=(0, 6), xlabel="Energi foton (eV)", title=judul)
plt.tight_layout(); plt.savefig(f"{HASIL}/optik.png", dpi=300); plt.show()

mu, eps = json.load(open(f"{HASIL}/massa_efektif.json"))["mu"], e1[0]
print(f"permitivitas {eps:.2f}, energi ikat eksiton {13605.693 * mu / eps ** 2:.1f} meV, jari-jari {0.0529177 * eps / mu:.1f} nm")
