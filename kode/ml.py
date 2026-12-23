#@ pasang
# Runtime: GPU T4 bila ada, CPU juga bisa (lebih lambat)
!pip install -q chgnet==0.4.2 pymatgen ase scipy
from google.colab import drive
drive.mount("/content/drive")

#@ struktur
import os, csv, shutil
import numpy as np
from ase.io import read
from ase.neighborlist import natural_cutoffs, neighbor_list
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial.transform import Rotation

NAMA = "bahan_saya"                                # satu nama untuk satu CIF, menjadi nama folder di Drive
CIF = ""                                           # kosong = pilih berkas lewat tombol, atau isi "/content/drive/MyDrive/bahan.cif"
HASIL = f"/content/drive/MyDrive/dft_ml/{NAMA}"
os.makedirs(HASIL, exist_ok=True)

def baca_cif(berkas):
    "Membaca CIF dan menolak yang belum bisa dihitung."
    at = read(berkas)
    isi = at.info.get("occupancy", {}).values()    # posisi yang ditempati sebagian atau bergantian
    assert all(len(o) == 1 and min(o.values()) > 0.99 for o in isi), \
        "CIF ini berisi posisi yang terisi sebagian. Buat dulu susunan atom yang tertata, misalnya dengan VESTA."
    d = at.get_all_distances(mic=True)[np.triu_indices(len(at), 1)]
    assert len(d) == 0 or d.min() > 0.6, f"Ada atom yang bertumpuk (jarak {d.min():.2f} Å). Periksa CIF-nya."
    return at

MASUKAN = f"{HASIL}/masukan.cif"                   # salinan CIF Anda, dipakai bersama oleh notebook ML dan DFT
asal = CIF or MASUKAN
if not CIF and os.path.exists(MASUKAN):
    print("memakai CIF yang sudah tersimpan di Drive untuk", NAMA)
elif not CIF:
    from google.colab import files
    asal = "/content/unggahan.cif"
    open(asal, "wb").write(next(iter(files.upload().values())))              # muncul tombol Choose Files
awal = baca_cif(asal)
if asal != MASUKAN:
    shutil.copy(asal, MASUKAN)                     # disimpan hanya bila CIF-nya lolos pemeriksaan
print(awal.get_chemical_formula(), len(awal), "atom, kisi", awal.cell.cellpar().round(3))

#@ acak
JUMLAH_AWAL = 20                                   # banyaknya struktur awal
GESER = 0.08                                       # Å, besar pergeseran acak setiap atom
JARAK_MIN = 1.2                                    # Å, jarak minimum molekul terhadap atom lain
SEED = 42                                          # angka acak tetap, supaya hasilnya bisa diulang

def cari_molekul(at):
    "Kelompok atom C, N, O, H yang saling berikatan, beserta posisinya yang utuh (tidak terpotong tepi sel)."
    organik = np.isin(at.get_chemical_symbols(), ["C", "N", "O", "H"])
    i, j, D = neighbor_list("ijD", at, natural_cutoffs(at, mult=1.1))
    ok = organik[i] & organik[j]
    i, j, D = i[ok], j[ok], D[ok]
    n, label = connected_components(coo_matrix((np.ones(len(i)), (i, j)), shape=(len(at),) * 2), directed=False)
    molekul = []
    for m in range(n):
        anggota = np.where((label == m) & organik)[0]
        if len(anggota) < 2:
            continue
        pos, antre = {anggota[0]: at.positions[anggota[0]]}, [anggota[0]]
        while antre:                               # telusuri ikatan satu per satu dari atom pertama
            a = antre.pop()
            for b, d in zip(j[i == a], D[i == a]):
                if b not in pos:
                    pos[b] = pos[a] + d; antre.append(b)
        molekul.append((np.array(list(pos)), np.array(list(pos.values()))))
    return molekul

def acak(at, molekul, rng):
    "Putar setiap molekul sebagai benda tegar, lalu geser semua atom sedikit."
    baru = at.copy()
    for idx, pos in molekul:
        pusat = pos.mean(axis=0)
        putar = Rotation.random(random_state=int(rng.integers(1_000_000_000)))
        baru.positions[idx] = pusat + putar.apply(pos - pusat)
    baru.positions += rng.normal(0, GESER, baru.positions.shape)
    return baru

def bebas_tumbukan(at, molekul):
    "Atom molekul tidak boleh terlalu dekat dengan atom di luar molekulnya."
    d = at.get_all_distances(mic=True)
    return all(np.delete(d[idx], idx, axis=1).min() > JARAK_MIN for idx, _ in molekul if len(idx) < len(at))

rng, molekul, STRUKTUR, tolak = np.random.default_rng(SEED), cari_molekul(awal), [], 0
while len(STRUKTUR) < JUMLAH_AWAL and tolak < 100 * JUMLAH_AWAL:
    uji = acak(awal, molekul, rng)
    if bebas_tumbukan(uji, molekul):
        STRUKTUR.append(uji)
    else:
        tolak += 1
print(f"{len(molekul)} molekul ditemukan, {len(STRUKTUR)} struktur awal, {tolak} ditolak karena bertumbukan")

#@ relaks
from chgnet.model import StructOptimizer
from pymatgen.io.ase import AseAtomsAdaptor
FMAX = 0.1                                         # eV/Å, berhenti bila gaya terbesar sudah di bawah ini
LANGKAH = 1000                                     # batas langkah

optimasi = StructOptimizer()                       # model CHGNet yang sudah terlatih
peringkat = []
for n, at in enumerate(STRUKTUR, 1):
    r = optimasi.relax(AseAtomsAdaptor.get_structure(at), fmax=FMAX, steps=LANGKAH, relax_cell=True, verbose=False)
    energi = r["trajectory"].energies
    peringkat.append((float(energi[-1]) / len(at), r["final_structure"], len(energi)))
    print(f"  {n:2d}/{len(STRUKTUR)}  E = {peringkat[-1][0]:.5f} eV/atom, {len(energi)} langkah", flush=True)
peringkat.sort(key=lambda p: p[0])                 # energi terendah di urutan pertama

#@ simpan
TERBAIK = 3                                        # banyaknya kandidat yang diperiksa ulang dengan DFT
BEDA_MIN = 0.1                                     # meV/atom, di bawah ini dianggap struktur kembar

pilihan = []
for e, s, _ in peringkat:
    if len(pilihan) < TERBAIK and all(1000 * (e - e0) > BEDA_MIN for e0, _ in pilihan):
        pilihan.append((e, s))
for k, (_, s) in enumerate(pilihan):
    s.to(filename=f"{HASIL}/kandidat{k}_chgnet.cif")

with open(f"{HASIL}/peringkat_chgnet.csv", "w", newline="") as f:
    tabel = csv.writer(f)
    tabel.writerow(["peringkat", "E_eV_per_atom", "dE_meV_per_atom", "langkah", "a_A", "b_A", "c_A"])
    for k, (e, s, n) in enumerate(peringkat):
        tabel.writerow([k, f"{e:.6f}", f"{1000 * (e - peringkat[0][0]):.2f}", n, *[f"{v:.4f}" for v in s.lattice.abc]])
print(f"{len(pilihan)} kandidat tersimpan di {HASIL}. Lanjutkan ke notebook DFT.")
