# Laporan eksperimen

26 Desember 2026, diperbarui 27 Desember 2026. Data: Intel Lab (50 mote, 1.714 jendela 6 jam, 22 hari) dan CU-BEMS (23 sensor, 5.433 jendela 6 jam, 76 hari). Aturan analisisnya ditetapkan lebih dulu di [PROTOKOL.md](PROTOKOL.md).

## Jawaban singkat

1. **Noise sensornya sangat kecil.** Mediannya 0,008 °C di Intel Lab dan 0,003 °C di CU-BEMS, setara resolusi ADC. Paper terdahulu yang menambahkan noise ukur ke data ini umumnya memakai 0,2–8 °C. Di gambar, noise ditulis *derau*.
2. **Pada data asli, menghaluskan lebih banyak merusak.** Moving Average (MA) 3 sampel hanya menurunkan galat Intel Lab 0,002 °C di malam hari dan menaikkannya lebih dari dua kali lipat di siang hari. Jendela yang dipilih untuk noise 0,5 °C memberi galat 8 kali noise sensornya.
3. **Cara mengisi ujung sinyal bisa membalik pemenang.** Dengan pengaturan proyek lama, MA tampak 1,1% lebih baik; dengan pengaturan bawaan SciPy, 3,3%. Setelah tepi disamakan, Butterworth 4,1% lebih baik di semua 50 mote.
4. **Jenis filter paling kecil pengaruhnya.** Parameter yang dipilih per jendela memberi perbaikan jauh lebih besar daripada mengganti MA dengan Butterworth.

Kenaikan RMSE akibat tiap keputusan, pada noise 0,5 °C kecuali baris pertama:

| Keputusan | Intel Lab | CU-BEMS |
|---|---:|---:|
| Mengira noise 0,5 °C pada data asli (MA) | 8,2 kali | 19,5 kali |
| Satu parameter untuk semua, bukan dipilih per jendela dengan GCV (Butterworth) | +23,1% | +28,0% |
| Tepi *odd* bawaan SciPy, bukan *even* (Butterworth) | +7,3% | +9,5% |
| MA, bukan Butterworth, dengan tepi sama | +4,2% | +5,2% |

## Hasil terhadap hipotesis

| | Hipotesis | Hasil |
|---|---|---|
| H1 | Median noise < 0,05 °C | **Didukung.** 0,0083 dan 0,0031 °C |
| H2 | Noise menentukan parameter | **Didukung.** Jendela terbaik ≤ 3 sampel di 46/50 mote; salah menetapkan noise memberi galat 8,2 kali |
| H3 | Kebijakan tepi membalik pemenang | **Didukung.** −1,1% menjadi +4,1% sampai +4,3% pada keempat kebijakan yang disamakan |
| H4 | Butterworth unggul tipis dengan tepi sama | **Didukung.** +4,1% sampai +4,9%, p Holm < 0,001 di semua σ |
| H5 | Kerugian pilihan SURE ≤ 5% | **Didukung sebagian.** Di Intel Lab terpenuhi sampai σ 0,2 °C (MA) dan 0,5 °C (Butterworth). Di atas itu 6–14% |
| H6 | Arah yang sama di CU-BEMS | **Didukung** untuk H2–H4 |

## 1. Berapa noise aslinya?

![Noise terukur dan simpangan Allan](gambar/derau.png)

*Gambar 1. (a) Noise tiap sensor dibandingkan angka di paper terdahulu. He dkk. dan Safaei dkk. memakainya sebagai data rusak atau outlier buatan, bukan noise sensor. Satuan pada Yang dkk. tidak disebutkan di papernya. (b) Simpangan Allan; garis putus-putus menunjukkan bentuk yang diharapkan jika noise 0,5 °C memang ada.*

| Penaksir, median (min–maks) antarsensor | Intel Lab | CU-BEMS |
|---|---:|---:|
| Bagian tenang (penaksir utama) | 0,0083 (0,0067–0,0107) | 0,0031 (0,0030–0,0034) |
| Selisih orde 2 (batas atas) | 0,0137 (0,0079–0,0360) | 0,0043 (0,0034–0,0068) |
| Sisa rata-rata 45 menit, cara Liesegang dkk. | 0,2177 (0,1327–0,4375) | 0,1880 (0,0750–0,5128) |

- **Penaksir utama** adalah median varians lokal, sehingga tahan terhadap potongan yang suhunya bergejolak. Angka ini sudah memuat galat pembulatan ADC sebesar 0,003 °C.
- **Cara 45 menit mengukur perubahan suhu, bukan noise.** Pada simulasi tanpa noise sama sekali, cara ini tetap memberi 0,205 °C.
- **Simpangan Allan terendah ada di satu sampel pada semua 52 mote.** Pada data gabungan, perubahan suhu sudah melampaui noise pada jarak satu sampel.
- **Taksirannya berubah menurut jam.** Di Intel Lab mediannya 0,0065 °C pada pukul 23 dan 0,0155 °C pada pukul 14. Antara pukul 9 dan 18 nilainya 0,019 °C di hari kerja dan 0,008 °C di akhir pekan. Tambahan itu berpola perubahan suhu (korelasi −0,46; derau putih −0,67, jalan acak −0,50), jadi noise alat paling jelas di malam hari: 0,0067 °C.

## 2. Bagaimana noise mengubah parameter terbaik?

![Jendela terbaik dan kerugian salah noise](gambar/parameter.png)

*Gambar 2. (a) Jendela MA terbaik per sensor menurut besar noise. (b) RMSE relatif jika jendela dipilih untuk noise yang salah, Intel Lab.*

Tepi *even* untuk kedua filter. Selisih positif berarti Butterworth lebih baik; selang 95% di dalam kurung.

| σ (°C) | MA terbaik (menit) | RMSE MA | RMSE Butterworth | Selisih, Intel Lab | Mote | Selisih, CU-BEMS | Sensor |
|---:|---:|---:|---:|---|---:|---|---:|
| 0,05 | 2,5 | 0,028 | 0,027 | +4,7% (4,5–5,0) | 50/50 | +7,0% (6,1–8,9) | 23/23 |
| 0,1 | 4,5 | 0,043 | 0,041 | +4,4% (4,2–4,6) | 50/50 | +5,6% (5,2–6,0) | 23/23 |
| 0,2 | 7,5 | 0,067 | 0,064 | +4,3% (4,2–4,4) | 50/50 | +4,8% (4,4–5,5) | 23/23 |
| 0,5 | 13,5 | 0,122 | 0,117 | +4,1% (4,0–4,2) | 50/50 | +5,5% (4,7–5,7) | 23/23 |
| 1 | 20,5 | 0,192 | 0,183 | +4,9% (4,0–5,7) | 50/50 | +4,3% (4,0–4,7) | 23/23 |
| 2 | 42,5 | 0,299 | 0,284 | +4,5% (3,9–5,0) | 50/50 | +4,1% (3,9–4,3) | 23/23 |

- **Pada noise asli**, MA 3 sampel sudah memperbesar galat 1,2 kali, MA 41 sampel 12 kali, dan rata-rata bergerak 1 jam 28 kali. Jika noise ternyata setinggi batas atas (0,014 °C), MA 3 sampel membantu, tetapi MA 41 sampel tetap 7 kali lebih buruk daripada data mentah.
- **Malam dan siang berlawanan** (E8, ditambahkan setelah protokol). Dengan noise malam sebagai noise alat, MA 3 sampel menurunkan median galat Intel Lab dari 0,0067 menjadi 0,0045 °C di malam hari, tetapi menaikkannya menjadi 0,0150 °C di siang hari. Tanpa MA paling baik bagi 1 dari 42 mote di malam hari dan 38 dari 40 di siang hari; di CU-BEMS 3 dari 23 dan 23 dari 23.
- **Bandwidth −3 dB disamakan:** selisihnya tetap 4,0–4,4% di Intel Lab.
- **Filter lain:** Whittaker (Kalman smoother) setara Butterworth. Savitzky-Golay 1–2% lebih buruk daripada MA di Intel Lab dan tidak konsisten di CU-BEMS.
- **Jendela terbaik tumbuh sebagai σ^0,71** di Intel Lab dan σ^0,55 di CU-BEMS, lebih cepat daripada σ^0,4 menurut teori untuk sinyal mulus.

## 3. Seberapa besar pengaruh ujung sinyal?

![Pengaruh kebijakan tepi](gambar/tepi.png)

*Gambar 3. (a, b) Keunggulan Butterworth jika tepi sama (biru), dengan pengaturan uji awal di proyek lama (abu-abu), dan dengan bawaan SciPy (oranye). (c, d) Semua kombinasi kebijakan tepi pada noise 0,5 °C. Angka tebal = kebijakan sama; \* = uji awal; † = bawaan SciPy, yaitu* reflect *untuk MA (`uniform_filter1d`) dan* odd *9 sampel untuk Butterworth (`sosfiltfilt`).*

![Galat di dekat ujung](gambar/ujung.png)

*Gambar 4. (a) Contoh satu jam terakhir sebuah rekaman. (b) Galat Butterworth menurut jarak dari ujung.*

- **Pemenangnya bergantung pada kombinasi tepi.** Selisihnya bergerak dari −6% sampai +13% di Intel Lab, padahal filternya sama.
- **Bawaan SciPy menghasilkan kesimpulan yang salah.** MA tampak 3,3% lebih baik di Intel Lab dan 6,4% di CU-BEMS pada noise 0,5 °C, lalu 28% dan 31% pada noise 2 °C.
- ***Odd* paling buruk untuk data noisy.** Jika perpanjangannya cukup panjang, keluaran di ujung sama persis dengan sampel terakhir yang noisy. Bawaan `filtfilt` di SciPy (*odd*, 9 sampel) lebih ringan, tetapi RMSE-nya masih 7% di atas *even*. Ujung awalnya lebih parah daripada ujung akhirnya: 0,51 lawan 0,34 °C pada noise 0,5 °C.
- **Penyebabnya memang ujung.** Jika 30 menit di tiap ujung tidak dinilai, Butterworth kembali unggul 4,4% di Intel Lab dan 4,9% di CU-BEMS dengan bawaan SciPy. Pembalikannya juga tetap muncul jika noise hanya ada pada bacaan asli: MA tampak 1,6% dan 8,0% lebih baik pada noise 0,5 °C.
- ***Even* dan *shrink* hampir setara** dan mendekati Kalman smoother.
- **Makin pendek sinyalnya, makin besar distorsinya:**

| Panjang sinyal | Intel Lab: proyek lama | bawaan SciPy | tepi sama | CU-BEMS: proyek lama | bawaan SciPy | tepi sama |
|---|---:|---:|---:|---:|---:|---:|
| 6 jam | −1,1% | −3,3% | +4,1% | −3,0% | −6,4% | +5,5% |
| 3 jam | −5,8% | −10,6% | +4,1% | −9,9% | −15,1% | +5,1% |
| 2 jam | −9,7% | −17,0% | +4,0% | −15,5% | −23,2% | +4,8% |
| 1 jam | −18,0% | −31,7% | +3,7% | −27,1% | −42,2% | +4,1% |

## 4. Bisakah parameter dipilih tanpa ground truth?

![Kerugian tiap aturan pemilihan](gambar/pemilihan.png)

*Gambar 5. Kerugian RMSE terhadap pilihan terbaik yang hanya bisa diketahui setelah melihat acuan, Intel Lab.*

- **GCV dan SURE paling dekat dengan pilihan terbaik.** Untuk Butterworth, GCV rugi 1,7–8,1% di Intel Lab dan 2,3–12,1% di CU-BEMS. GCV tidak membutuhkan taksiran noise.
- **Pada rekaman bercelah, GCV harus dihitung pada bacaan asli saja.** Dengan cara itu ruginya 1,9–8,6% di Intel Lab dan 2,3–11,8% di CU-BEMS (Butterworth). Jika titik hasil interpolasi dianggap data, ruginya di Intel Lab menjadi 21–271%.
- **Satu parameter untuk semua sensor rugi 18–34%**, walaupun noise-nya diketahui.
- **Allan variance** (Haeri dkk.) rugi 23–107%. Aturannya dirancang untuk MA kausal, sedangkan di sini MA terpusat.
- **Rumus Sadeghi & Behnia** baik pada noise kecil (2–4%), tetapi rugi sampai 96% pada noise besar karena suhu nyata tidak semulus asumsinya.

## 5. Mengapa selisih antarfilter sebesar itu?

*Analisis tambahan di luar protokol, dibuat setelah hasil utama diketahui.*

![Spektrum suhu dan prediksi teori](gambar/teori.png)

*Gambar 6. (a) Spektrum suhu; garis = median antarsensor, bidang abu-abu = pita untuk menghitung kemiringan β. (b) Keunggulan tiap filter terhadap MA di bagian tengah sinyal: prediksi dari β saja (garis) dan hasil ukur pada enam tingkat noise (titik).*

- **Peringkat filter ditentukan oleh kemiringan spektrum suhu**, S(f) ∝ f^−β. β-nya 2,7 di Intel Lab dan 4,0 di CU-BEMS.
- **Jendela terbaik seharusnya tumbuh sebagai σ^(2/β)**, yaitu σ^0,73 dan σ^0,49. Yang terukur σ^0,71 dan σ^0,55.
- **Prediksinya meleset rata-rata 0,6 poin persen di Intel Lab** dan 1,9 poin persen di CU-BEMS. Tandanya benar pada 23 dan 19 dari 24 perbandingan.

## 6. Kapan temuan ini tidak berlaku?

- **Noise berkorelasi kuat.** Pada AR(1) dengan φ = 0,9 dan σ 0,1 °C, MA justru 1% lebih baik di kedua dataset.
- **Orde Butterworth.** Orde 4 hanya unggul 0,3–1,1% di Intel Lab. Orde 1 kalah 1,6% di CU-BEMS pada σ 0,1 °C.
- **Tetap berlaku** pada pembulatan 0,1 dan 1 °C, pada kelengkapan data minimal 80%, dan setelah noise milik sinyal acuan dikurangkan dari galat.
- **Bacaan yang hilang.** Noise buatan diberikan di semua titik, termasuk titik hasil interpolasi, jadi uji utamanya menirukan rekaman lengkap. Jika noise hanya ada pada bacaan asli, Butterworth tetap unggul, tetapi keunggulannya mengecil menjadi 3,1–4,1% di Intel Lab dan 4,0–6,8% di CU-BEMS.

## Temuan tentang dataset

- **Intel Lab disampel tiap 30,00 detik, bukan 31 detik seperti di dokumentasinya.** Terukur pada 329 sesi rekaman (29,999–30,005 detik per epoch). Kolom `epoch` juga lebih akurat daripada timestamp sebagai penunjuk waktu.
- **CU-BEMS kehilangan nol di depan desimal.** Nilai `25,07` tersimpan sebagai `25,7`. Ini mengenai 8,8% nilai suhu pada berkas 2018 lantai 2–7 dan menimbulkan lonjakan palsu sampai 0,8 °C.

## Yang boleh dan tidak boleh diklaim

**Boleh, sejauh penelusuran literatur kita:** ukuran noise per sensor yang dipisahkan dari perubahan suhu; kerugian akibat salah menetapkan noise; bukti bahwa kebijakan tepi membalik peringkat MA dan Butterworth pada suhu WSN; perbandingan aturan pemilihan parameter pada suhu WSN; cacat desimal CU-BEMS.

**Jangan:** efek tepi sebagai konsep, perbandingan MA dan Butterworth secara umum, atau pemakaian SURE untuk memilih jendela ([Krishnan & Seelamantula, 2013](https://doi.org/10.1109/tsp.2012.2225055)). Periode 30 detik juga jangan, karena frasa "every 30 seconds" sudah muncul di beberapa paper yang memakai Intel Lab; yang bisa dilaporkan adalah hasil ukurnya.

## Batasan

- **"Noise" di sini hanya getaran antarbacaan.** Bias kalibrasi dan drift tidak terukur, jadi angka 0,008 °C bukan akurasi sensor.
- **Noise yang ditambahkan adalah noise buatan.** Kesimpulan pada σ ≥ 0,05 °C berlaku untuk sensor yang noise-nya kira-kira putih.
- **CU-BEMS mungkin sudah dirata-ratakan per menit** oleh sistemnya, sehingga noise sensor mentahnya bisa lebih besar.
- **Sensor dalam satu gedung saling berkaitan.** Selang kepercayaan sudah mencakup bootstrap hari, tetapi generalisasi ke gedung lain baru didukung dua gedung.
- **Arah H1–H4 sudah terlihat di uji awal.** Uji utama memakai jendela lain, jadi ini konfirmasi, bukan penemuan independen.

**Penyimpangan dari protokol:** pada tabel kerugian salah noise (Gambar 2b), satu parameter dipakai untuk semua sensor karena itulah praktik yang ditiru. Versi awal E4 dan E6 juga memakai satu parameter. Keduanya sudah diperbaiki agar sesuai protokol, dan arah hasilnya tidak berubah. Uji bawaan SciPy, uji ketahanan, dan analisis spektrum ditambahkan setelah protokol ditulis.

**Bantuan AI:** kode, analisis, dan laporan ini dikerjakan dengan bantuan AI. Periksa kembali sebelum dikutip, dan cantumkan penggunaan AI sesuai aturan jurnal tujuan.

## Langkah berikutnya

1. Naskah papernya belum terbit, jadi disimpan terpisah dan tidak disertakan di repo ini.
2. Jika memungkinkan, rekam satu sensor murah (misalnya DHT22) berdampingan dengan termometer acuan. Data itu akan menguji kesimpulan pada noise sensor yang nyata, bukan buatan.
