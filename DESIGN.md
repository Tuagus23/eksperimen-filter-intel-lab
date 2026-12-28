---
name: Jadwal Bukti
description: Hasil penelitian dibaca seperti jadwal kereta, dari nomor bagian naskah sampai ke datanya.
colors:
  kuning-rambu: "#ffce00"
  kuning-tua: "#f2b900"
  kuning-muda: "#fff2bf"
  tinta: "#17140b"
  tinta-redup: "#5c584a"
  tinta-tanda: "#8a8676"
  kertas: "#ffffff"
  panel: "#f6f5f1"
  panel-dalam: "#e8e6de"
  garis: "#dcd9cf"
  ma-1: "#ffebea"
  ma-2: "#ffcecf"
  ma-3: "#fba7a9"
  ma-4: "#f16f78"
  merah-ma: "#cf2845"
  ma-6: "#920528"
  ma-7: "#5a0416"
  bw-1: "#e8f1fe"
  bw-2: "#c8defd"
  bw-3: "#9dc4f8"
  bw-4: "#69a0eb"
  biru-butterworth: "#2573d2"
  bw-6: "#044b97"
  bw-7: "#022c5e"
typography:
  display:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "3.375rem"
    fontWeight: 780
    lineHeight: 1.02
    letterSpacing: "-0.032em"
  headline:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "2rem"
    fontWeight: 750
    lineHeight: 1.12
    letterSpacing: "-0.018em"
  title:
    fontFamily: '"Sofia Sans", "Segoe UI", sans-serif'
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.008em"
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
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
components:
  tombol:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.kertas}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "48px"
  tombol-di-bidang-gelap:
    backgroundColor: "{colors.kuning-rambu}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "48px"
  tombol-tipis:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "38px"
  segmen:
    backgroundColor: "{colors.panel-dalam}"
    textColor: "{colors.tinta-redup}"
    rounded: "{rounded.lg}"
    padding: "2px"
  segmen-terpilih:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    padding: "0 11px"
    height: "34px"
  bingkai-grafik:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.xl}"
    padding: "22px 24px 20px"
  papan-klaim:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.kertas}"
    rounded: "{rounded.xl}"
    padding: "26px 28px 20px"
  nomor-bagian:
    backgroundColor: "{colors.kuning-rambu}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.sm}"
  panel-asal-angka:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.lg}"
    padding: "16px 18px 18px"
    width: "380px"
---

# Design System: Jadwal Bukti

## Overview

**Creative North Star: "Peron stasiun"**

Reviewer memperlakukan halaman ini seperti stasiun: papan keberangkatan memberi tahu ke mana harus pergi, rambu kuning menunjukkan jalannya, dan peta jalur menandai letaknya sekarang. Halamannya sendiri putih dan tenang, supaya grafik dan angkanya yang berbicara.

Penjelasan dan buktinya selalu berdampingan. Pembaca tidak perlu menggulir untuk mencocokkan kalimat dengan grafiknya. Navigasi, tombol, tabel, dan formulirnya memakai bentuk standar yang sudah dikenal.

**Key Characteristics:**
- Satu warna, satu arti: kuning menunjuk arah, merah Moving Average, biru Butterworth.
- Teks di atas kertas putih, bukti di dalam bingkai abu-abu hangat.
- Setiap grafik punya judul, keterangan satuan, dan cara membaca yang tidak bergantung pada warna saja.
- Terpisah dari web proyek lama ("Meja Ukur", hijau teal), dalam nama maupun rupa.

## Colors

Putih dan tinta sebagai dasar, satu kuning untuk petunjuk, dan dua rona untuk data.

### Primary
- **Kuning Rambu** (kuning-rambu): strip atas 60 px, nomor bagian, perhentian yang sedang dibaca, nomor dan bulatan di papan klaim, serta tombol di bidang gelap. Kuning muda hanya untuk angka yang disentuh.

### Secondary
- **Merah MA** (merah-ma) dan **Biru Butterworth** (biru-butterworth): data kedua filter, dan siapa yang unggul. Tangga ma-1 sampai ma-7 dan bw-1 sampai bw-7 dipakai saat selisih atau kerugiannya bertingkat: makin gelap, makin besar.

### Neutral
- **Tinta** (tinta): teks, garis nol, tombol utama, papan klaim, kaki halaman.
- **Tinta Redup** (tinta-redup): keterangan, label sumbu. **Tinta Tanda** (tinta-tanda): deret pembanding dan titik bacaan.
- **Kertas** (kertas): halaman dan bidang gambar. **Panel** (panel): bingkai grafik. **Panel Dalam** (panel-dalam): rel pilihan dan wilayah khusus di dalam grafik.

### Named Rules
**Aturan Penunjuk Arah.** Kuning hanya menjawab "di mana" dan "ke mana". Kuning tidak pernah menjadi warna data, warna pilihan aktif, atau latar bidang besar.
**Aturan Dua Filter.** Merah dan biru tidak dipakai untuk dataset, waktu, atau hiasan. Siang dan malam pada galat MA memakai dua tingkat merah, karena keduanya galat MA.
**Aturan Dataset.** Intel Lab bertanda penuh, CU-BEMS bertanda kosong. Bedanya bentuk, bukan warna.
**Aturan Teks Tinta.** Teks memakai warna tinta; warna data hadir sebagai garis, titik, atau petak di sebelahnya.

## Typography

**Display dan Body Font:** Sofia Sans, huruf identitas sebuah kota yang bersaudara dengan huruf rambu.
**Label dan Angka:** Sofia Sans Condensed dengan angka selebar sama, seperti kolom jadwal.

### Hierarchy
- **Display** (780, 54 px, ponsel 38 px): judul halaman hasil, tiap kalimat mulai di baris baru.
- **Headline** (750, 32 px, ponsel 26 px): klaim tiap bagian, didahului nomor bagian.
- **Title** (700, 19 px): judul grafik; di bawahnya keterangan satuan 15 px.
- **Body** (400, 17 px, 1,6): kolom penjelasan 340 px di samping grafik.
- **Angka tabel** (ramping, 17–18 px) dan teks sumbu (ramping, 15 px).

## Layout

Isi selebar 1240 px dengan tepi `clamp(16px, 4vw, 40px)`. Semua halaman memakai kisi yang sama: 340 px untuk penjelasan, sisanya untuk bukti, jarak 48 px. Penjelasan menempel selama grafiknya masih terlihat. Di bawah 1000 px keduanya bertumpuk.

Peta jalur mendatar menempel di atas isi; di bawah 1090 px berubah menjadi satu pilihan bagian. Bagian dipisahkan garis tipis dengan jarak 64 px di atas dan 44 px di bawahnya.

Isi bingkai mengikuti lebar bingkainya (`@container panel`), bukan lebar layar. Di bawah 620 px bacaan pindah ke bawah grafik dan tabel memakai susunan rapat.

## Elevation & Depth

Tidak ada bayangan. Kedalaman berasal dari bidang: kertas putih, panel abu-abu hangat, dan papan hitam. Hanya panel asal angka dan keterangan grafik yang mengambang.

## Shapes

Sudut 4 px untuk petak, 6 px untuk kontrol, 8 px untuk rel pilihan dan keterangan, 12 px untuk bingkai dan papan. Di ponsel bingkai dan papan memenuhi lebar layar tanpa sudut. Lingkaran hanya untuk perhentian, titik data, dan kenop. Batang membulat hanya di ujung datanya.

## Components

### Buttons
Hitam di atas putih, kuning di atas bidang gelap, tinggi 48 px. Versi tipis berlatar putih dengan garis abu-abu yang menjadi tinta saat disentuh.

### Segmented control
Rel abu-abu; pilihan aktif berupa kertas putih bergaris tinta yang meluncur ke pilihan baru. Dataset yang dipilih berlaku untuk semua gambar.

### Bingkai grafik
Judul menyebut apa yang digambar, keterangan menyebut satuannya, kendali duduk di kanan selama muat, dan cara membaca ada di kaki. Garis bantu 1 px pejal; garis putus hanya untuk ambang dan median yang diberi nama. Setiap grafik garis dan batang punya keterangan saat disentuh, dan angkanya selalu tersedia juga sebagai tabel atau label.

### Papan klaim
Papan keberangkatan hitam: nomor kuning, klaim putih, angka ramping. Seluruh baris menuju buktinya, angkanya membuka panel asal. Bulatan penuh berarti bisa dihitung ulang di peramban, bulatan kosong berarti dari tabel Python.

### Peta jalur
Ruas yang sudah dilewati bergaris tinta, penanda kuning meluncur ke bagian yang sedang dibaca. Bentuk yang sama dipakai untuk kemajuan perhitungan.

### Petak warna
Tabel yang selnya diberi tangga merah atau biru. Angkanya selalu tertulis di petak, dengan kontras teks sedikitnya 4,5 banding 1.

### Gerak
Pegas dari token Animate UI. Gerak khasnya satu: batang semua sensor berbalik bersama saat perlakuan ujung diganti. Tanda di grafik bergerak dengan `spring.progress`, yang tidak pernah melewati nilai tujuannya. Saat pengguna meminta gerak dikurangi, semuanya langsung di tempat.

## Do's and Don'ts

### Do:
- **Do** tulis klaim beserta syaratnya, misalnya "pada derau 0,5 °C".
- **Do** ambil angka dari tabel lewat `A("kunci")`.
- **Do** pakai `tangga()` di `web/lib/warna.ts` untuk petak warna, supaya teksnya pasti terbaca.
- **Do** beri semua batang di satu tabel skala yang sama.

### Don't:
- **Don't** mengetik angka hasil langsung di teks.
- **Don't** memakai merah atau biru untuk hal selain kedua filter.
- **Don't** memakai kuning untuk data, pilihan aktif, atau latar satu layar penuh.
- **Don't** menampilkan nama penulis, kampus, atau tautan akun selama naskah ditelaah.
