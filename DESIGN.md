---
name: Jadwal Bukti
description: Hasil penelitian dibaca seperti jadwal kereta, dari nomor bagian naskah sampai ke datanya.
colors:
  kuning-jadwal: "#ffce00"
  kuning-tua: "#f0b800"
  kuning-muda: "#fff1b8"
  tinta: "#17140b"
  tinta-redup: "#5a5646"
  tinta-di-kuning: "#4d4200"
  kertas: "#ffffff"
  abu: "#f4f4f1"
  garis: "#dbdad3"
  garis-tegas: "#8d8a7c"
  merah-ma: "#c8102e"
  biru-butterworth: "#0054b4"
typography:
  display:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "clamp(2.375rem, 5.1vw, 4.125rem)"
    fontWeight: 780
    lineHeight: 1
    letterSpacing: "-0.032em"
  headline:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "2.125rem"
    fontWeight: 750
    lineHeight: 1.12
    letterSpacing: "-0.018em"
  title:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "1.375rem"
    fontWeight: 750
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.3
  angka-tabel:
    fontFamily: '"Sofia Sans Condensed", "Sofia Sans", "Arial Narrow", sans-serif'
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.2
    fontFeature: '"tnum" 1'
rounded:
  sm: "3px"
  md: "4px"
  lg: "6px"
  xl: "8px"
components:
  tombol:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.kertas}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "48px"
  tombol-tipis:
    backgroundColor: "transparent"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  segmen-terpilih:
    backgroundColor: "{colors.kuning-jadwal}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "38px"
  nomor-bagian:
    backgroundColor: "{colors.kuning-jadwal}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
  panel-asal-angka:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.lg}"
    padding: "16px 18px 18px"
    width: "380px"
  kaki-bagian:
    backgroundColor: "{colors.abu}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.xl}"
    padding: "22px 24px 20px"
---

# Design System: Jadwal Bukti

## Overview

**Creative North Star: "Jadwal keberangkatan"**

Reviewer memperlakukan halaman ini seperti jadwal di stasiun: cari nomor bagian naskah, baca barisnya, lalu ikuti jalurnya sampai ke data. Papan klaim memenuhi layar pertama dengan kuning jadwal dan tinta hitam. Bukti di bawahnya duduk di kertas putih, tenang, dengan kolom bacaan yang sempit dan gambar yang lebar.

Dunianya berhenti di bingkai: warna, huruf, nomor perhentian, dan garis lintas. Navigasi, tombol, tabel, dan formulirnya tetap bentuk standar yang sudah dikenal pembaca.

**Key Characteristics:**
- Kuning menandai klaim dan letak pembaca; putih memuat bukti.
- Merah selalu Moving Average, biru selalu Butterworth.
- Angka bergaris titik selalu bisa ditekan untuk melihat asalnya.
- Terpisah dari web proyek lama ("Meja Ukur", hijau teal), dalam nama maupun rupa.

## Colors

Satu kuning jenuh, tinta kecokelatan, dan dua warna data.

### Primary
- **Kuning Jadwal** (kuning-jadwal): kepala halaman, papan klaim, kaki halaman, nomor bagian, pilihan yang aktif, dan titik sensor. Kuning tua untuk baris yang disentuh, kuning muda untuk sorotan di atas putih.

### Secondary
- **Merah MA** (merah-ma) dan **Biru Butterworth** (biru-butterworth): hanya untuk data kedua filter dan untuk menyatakan siapa yang unggul.

### Neutral
- **Tinta** (tinta): teks, garis tegas, tombol. Di atas kuning, teks sekunder memakai tinta-di-kuning; di atas putih, tinta-redup.
- **Kertas** dan **Abu** (kertas, abu): bidang bukti dan bidang catatan.
- **Garis** dan **Garis Tegas** (garis, garis-tegas): garis bantu bagan, dan deret pembanding yang bukan MA atau Butterworth.

### Named Rules
**Aturan Dua Filter.** Merah dan biru tidak dipakai untuk dataset, perlakuan ujung, atau hiasan. Jika semua garis di satu bagan milik Butterworth, bedakan dengan biru, tinta, abu-abu, dan pola garis.
**Aturan Teks Tinta.** Teks selalu memakai warna tinta; warna data hadir sebagai garis atau titik di sebelahnya.

## Typography

**Display dan Body Font:** Sofia Sans, huruf identitas sebuah kota yang bersaudara dengan huruf rambu.
**Label dan Angka:** Sofia Sans Condensed dengan angka selebar sama, seperti kolom jadwal.

### Hierarchy
- **Display** (780, 38–66 px, 1): judul halaman hasil, dua kalimat.
- **Headline** (750, 34 px, ponsel 28 px): klaim tiap bagian, didahului nomor bagian dalam kotak kuning.
- **Title** (750, 22 px): judul di dalam bagian.
- **Body** (400, 17 px, 1,6): kolom bacaan paling lebar 58ch, sekitar 75 huruf.
- **Angka tabel** (ramping, 18 px): semua sel angka dan teks sumbu bagan (15 px).

## Layout

Isi selebar 1240 px dengan tepi `clamp(16px, 4vw, 40px)`. Halaman hasil dan metode memakai rel 200 px di kiri dan isi di kanan; di bawah 1080 px rel berubah menjadi pilihan bagian yang menempel di atas layar. Jarak antarbagian 88 px (ponsel 64 px), lebih besar di atas judul daripada di bawahnya. Bagan mengukur lebarnya sendiri. Di bawah 640 px semua tabel hasil muat tanpa digeser; hanya daftar sensor yang bergulir mendatar dengan kolom pertama menempel.

## Elevation & Depth

Tidak ada bayangan. Kedalaman berasal dari bidang warna, garis tinta 1,5–3 px, dan satu panel mengambang bergaris tinta untuk asal angka.

## Shapes

Sudut kecil seperti papan rambu: 3–4 px untuk kontrol, 6 px untuk panel, 8 px untuk bidang catatan. Lingkaran hanya untuk perhentian, titik data, dan kenop.

## Components

### Buttons
Hitam di atas kuning maupun putih, tinggi 48 px. Versi tipis bergaris tinta 1,5 px untuk tindakan kedua. Fokus papan ketik selalu terlihat: biru di atas putih, tinta di atas kuning.

### Segmented control
Satu baris pilihan di bidang abu-abu; penanda kuning meluncur ke pilihan baru (Animate UI `ToggleGroup`). Dataset yang dipilih berlaku untuk semua gambar.

### Papan jadwal
Baris klaim setinggi sekitar 46 px dengan garis tipis. Seluruh baris menuju buktinya, sedangkan angkanya membuka panel asal. Bulatan penuh berarti bisa dihitung ulang di peramban, bulatan kosong berarti dari tabel Python.

### Rel
Garis tinta dengan perhentian bulat; bulatan kuning besar meluncur ke bagian yang sedang dibaca. Bentuk yang sama dipakai untuk kemajuan perhitungan.

### Asal angka
Setiap angka di teks berasal dari `web/lib/angka.ts` dan membawa nama tabel, baris, dan kolomnya.

### Gerak
Pegas dari token Animate UI. Tanda di bagan bergerak dengan `spring.progress`, yang tidak pernah melewati nilai tujuannya. Teks yang berganti di tempat memakai `transition.swap`. Saat pengguna meminta gerak dikurangi, semuanya langsung di tempat.

## Do's and Don'ts

### Do:
- **Do** tulis klaim beserta syaratnya, misalnya "pada derau 0,5 °C".
- **Do** ambil angka dari tabel lewat `A("kunci")`.
- **Do** letakkan batasan di sebelah hasilnya, di bidang abu-abu tiap bagian.

### Don't:
- **Don't** mengetik angka hasil langsung di teks.
- **Don't** memakai merah atau biru untuk hal selain kedua filter.
- **Don't** memakai kuning sebagai warna garis atau teks di atas putih; isi titiknya dengan kuning dan beri garis tinta.
- **Don't** menampilkan nama penulis, kampus, atau tautan akun selama naskah ditelaah.
