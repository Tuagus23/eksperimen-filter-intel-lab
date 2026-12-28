# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js + React + TypeScript, di folder `web/`, di-deploy ke Vercel (permintaan pemilik proyek).

## Users

Utama: reviewer jurnal yang sedang menilai naskah. Mereka membuka tautan dari naskah untuk memeriksa apakah klaim, angka, dan metodenya benar. Naskah tersedia dalam bahasa Inggris (JuLIET) dan Indonesia, jadi web-nya juga dua bahasa.

Kedua (disimpulkan dari permintaan "agar hasil eksperimen bisa dicek dengan lebih mudah"): penulisnya sendiri.

## Product Purpose

Membuat hasil eksperimen penghalusan suhu (Moving Average lawan Butterworth pada Intel Lab dan CU-BEMS) mudah diperiksa tanpa memasang program apa pun. Berhasil jika reviewer bisa mengambil satu klaim dari naskah, menemukan angkanya di web, melihat dari sensor dan rekaman mana angka itu berasal, dan menghitung ulang sebagian sendiri di peramban.

## Positioning

Kedua filter, keempat kebijakan tepi, dan pemilihan parameternya berjalan langsung di peramban pada rekaman sensor asli. Angka yang dihitung peramban bisa dibandingkan dengan angka program Python yang dipakai di naskah.

## Operating Context

Reviewer biasanya memegang naskah PDF di samping web. Waktunya terbatas dan sikapnya skeptis: mencari cara angka dihitung, berapa sensor yang mendukung, dan apa batasannya. Tidak ada login dan tidak ada data yang dikirim ke server.

## Capabilities and Constraints

- Urutan isi mengikuti naskah: data, metode, hasil, ketahanan hasil, batasan, rujukan.
- Lima temuan: besar derau, akibat salah menetapkan derau, MA lawan Butterworth dengan tepi sama, pengaruh kebijakan tepi, dan pemilihan parameter tanpa acuan bersih.
- Angka per sensor untuk 52 sensor Intel Lab dan 23 sensor CU-BEMS, bisa diurutkan, disaring, dan diunduh.
- Daftar rujukan beserta bukti isi kutipannya.
- Semua angka berasal dari folder `hasil/` proyek ini. Tidak ada angka yang diketik tangan di web.
- Anonim: tidak memuat nama penulis, kampus, atau tautan akun, supaya aman untuk penelaahan tertutup.
- Naskah belum terbit, jadi berkas naskah tidak diunggah ke web dan mesin pencari diminta tidak mengindeksnya.
- Istilah: derau (noise), rekaman (6-h record), jendela (window), kebijakan tepi (edge policy), galat (error, RMSE).

## Brand Commitments

- Terpisah dari proyek lama `noise-data-intel-lab` dan web-nya ("Meja Ukur", hijau teal): nama, rupa, repo, dan alamat harus berbeda agar tidak tertukar (permintaan pemilik proyek).
- Animasi halus: gerak hanya untuk menjelaskan perubahan (pilihan pemilik proyek).
- Bahasa sederhana. Istilah teknis dijelaskan saat pertama muncul.

## Evidence on Hand

- `hasil/`: 38 tabel CSV dan `ringkasan_*.json`, keluaran `jalankan.py`.
- `data/data.txt.gz` (Intel Lab) dan data CU-BEMS yang diunduh program.
- Naskah Indonesia dan Inggris beserta pemeriksa angkanya, disimpan di luar repo karena belum terbit.
- `crosscheck/`: enam berkas Excel untuk memeriksa kelima temuan dan rujukan.
- `literatur/referensi.bib`.
- Tidak ada: testimoni, tanggapan reviewer, atau pengukuran dengan termometer acuan. Jangan dibuat-buat.

## Product Principles

1. Setiap klaim berdiri di sebelah angkanya, dan setiap angka bisa dilacak ke tabel atau rekaman asalnya.
2. Yang bisa dihitung ulang di peramban, hitung ulang. Jangan hanya menampilkan gambar hasil.
3. Batasan dan hasil yang tidak mendukung ditulis di tempat yang sama jelasnya dengan hasil utama.
4. Jawaban dulu, rincian menyusul.
