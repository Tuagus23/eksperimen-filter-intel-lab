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
- **OWN-WORLD:** Kuning rambu stasiun di strip atas, nomor bagian, dan penanda letak; papan klaim hitam seperti papan keberangkatan; kertas putih untuk penjelasan dan bidang abu-abu hangat untuk bukti. Satu keluarga huruf tanda jalan (Sofia Sans) dalam lebar normal dan ramping. Merah selalu Moving Average, biru selalu Butterworth. Garis lintas dengan titik perhentian menjadi penanda letak pembaca.
- **STORY:** Reviewer melihat jawabannya dulu (filternya beda tipis, ujung rekaman yang menentukan), menemukan klaim menurut nomor bagian naskah, melihat batang 50 sensor berbalik arah saat perlakuan ujungnya diganti, lalu menghitung ulang sendiri dari rekaman asli.
- **FIRST VIEWPORT:** Strip kuning 60 px berisi navigasi. Di bawahnya putih: judul dua kalimat 54 px, satu kalimat pengantar, dan tombol hitam "Hitung ulang sendiri" di kiri; di kanan gambar utama dengan bacaan "50 dari 50 sensor", pilihan perlakuan ujung, dan satu batang per sensor. Papan klaim hitam berisi delapan baris menyusul tepat di bawahnya.
- **FORM:** Jadwal kereta dan grafik perjalanan, nomor 7 dari 7 calon buatan sendiri. seed:2eee2d36e695c29a (undian tanpa katalog daring), dipilih langsung oleh pemilik proyek.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Gerak khas: batang semua sensor yang berbalik bersama saat perlakuan ujung diganti. Selain itu hanya penanda pilihan yang meluncur dan panel yang membuka.

## Revisi 28 Desember 2026

Pemilik proyek meminta warna, tata letak, dan grafiknya diperbaiki. Dunianya tetap jadwal kereta. Yang berubah: kuning tidak lagi memenuhi layar dan hanya menunjuk arah, warna data tinggal dua rona (merah MA, biru Butterworth), penjelasan dan bukti berdampingan, serta semua grafik digambar ulang dalam satu bingkai.
