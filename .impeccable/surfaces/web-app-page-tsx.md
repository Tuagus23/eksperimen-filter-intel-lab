---
version: 1
slug: "web-app-page-tsx"
primary_target: "web/app/page.tsx"
related_targets: []
---

# Halaman hasil (beranda) dan halaman pendukungnya

- **Mode:** Read. Reviewer datang untuk mengerti dan memeriksa klaim.
- **Pemakai dan tugas:** reviewer jurnal memegang naskah, mengambil satu klaim, mencari angkanya, lalu memeriksa asalnya. Dua bahasa.
- **Bukti:** tabel di `hasil/`, rekaman asli kedua dataset, dan perhitungan ulang di peramban.
- **Batas:** anonim, tanpa berkas naskah, tidak diindeks, terpisah dari web lama yang hijau teal. Animasi halus.

## Direction contract

- **THESIS:** Hasil penelitian dibaca seperti jadwal kereta: cari nomor bagiannya, baca barisnya, ikuti jalurnya sampai ke data. Menolak dasbor berisi kartu angka dan menolak halaman proyek paper yang serba putih di tengah.
- **OWN-WORLD:** Kuning jadwal keberangkatan memenuhi papan klaim, tinta hitam, kertas putih untuk bukti. Satu keluarga huruf tanda jalan (Sofia Sans) dalam lebar normal dan ramping. Merah selalu Moving Average, biru selalu Butterworth. Garis lintas dengan titik perhentian menjadi penanda letak pembaca.
- **STORY:** Reviewer melihat jawabannya dulu (filternya beda tipis, ujung rekaman yang menentukan), menemukan klaim menurut nomor bagian naskah, melihat 50 garis sensor berbalik arah saat pengaturan ujung diganti, lalu menghitung ulang sendiri dari rekaman asli.
- **FIRST VIEWPORT:** Seluruh layar pertama kuning. Baris navigasi 56 px, judul dua atau tiga baris sekitar 66 px rata kiri, satu kalimat pengantar dan tombol hitam "Hitung ulang sendiri" di kolom kanan, lalu tabel jadwal penuh lebar berisi delapan klaim dengan kolom naskah, klaim, Intel Lab, dan CU-BEMS. Bulatan penuh atau kosong menggantikan kolom sensor, karena jumlah sensor hanya berlaku untuk tiga dari delapan klaim; jumlahnya tampil di gambar dan tabel bagiannya.
- **FORM:** Jadwal kereta dan grafik perjalanan, nomor 7 dari 7 calon buatan sendiri. seed:2eee2d36e695c29a (undian tanpa katalog daring), dipilih langsung oleh pemilik proyek.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Gerak khas: 50 garis sensor yang miring bersama saat kebijakan tepi diganti. Selain itu hanya penanda pilihan yang meluncur dan panel yang membuka.
