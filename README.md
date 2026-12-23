# Dari elektron ke bahan

Dibuat oleh Wahyu Satria Nusantara.

Situs interaktif berbahasa Indonesia untuk memahami teori fungsional kerapatan (DFT) dan potensial machine learning. Semua kurva dihitung langsung di peramban, bukan gambar rekaman.

- **DFT**: Hohenberg-Kohn, Kohn-Sham, siklus SCF, fungsional, teorema Bloch, zona Brillouin dan cara menentukannya, struktur pita, energi potong, pseudopotensial, titik-k, relaksasi, massa efektif, dan berkas masukan Quantum ESPRESSO.
- **Runutan dan kode**: notebook Colab siap pakai di `kode/dft.ipynb` dan `kode/ml.ipynb`, dijelaskan di akhir setiap halaman.
- **Machine learning**: gaya dari energi, deskriptor, graf kristal, message passing, pelatihan jaringan, laju belajar, relaksasi, dan pencarian struktur.

## Menjalankan

Buka `index.html` di peramban. Rumus dan huruf dimuat dari internet.

## Mengubah isi

Teks ada di `isi/dft.txt` dan `isi/ml.txt`. Permisalan ada di `isi/permisalan.txt`. Judul adegan, definisi, dan arti simbol ada di `isi/definisi.txt`. Runutan ada di `isi/praktik.txt`, dan kodenya di `kode/dft.py` serta `kode/ml.py`. Notebook dibuat otomatis dari kedua berkas itu, jadi jangan diubah langsung. Setelah mengubahnya:

    python uji/rakit.py          # menyusun ulang halaman HTML
    node uji/uji_fisika.js       # menguji mesin fisika

## Susunan

- `js/fisika.js`: penyelesai Kohn-Sham 1D, zona Brillouin 2D dan 3D, pita tight-binding, jaringan saraf
- `js/lab.js`: panggung animasi, kendali, dan navigasi
- `js/dft.js`, `js/ml.js`: adegan interaktif
- `css/gaya.css`: tampilan

Model di situs ini disederhanakan untuk belajar. Jangan pakai angkanya sebagai acuan penelitian.
