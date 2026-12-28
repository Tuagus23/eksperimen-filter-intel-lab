# Protokol eksperimen

Ditulis 26 Desember 2026, sebelum hasil utama dihitung. Tujuannya mencegah aturan analisis diubah setelah hasil terlihat.

## Pertanyaan

1. Berapa noise tiap sensor suhu Intel Lab, dan seberapa jauh dari angka yang dipakai paper terdahulu?
2. Bagaimana parameter filter terbaik berubah jika besar noise berubah, dan berapa kerugian jika noise salah ditetapkan?
3. Berapa selisih Moving Average (MA) dan Butterworth setelah kebijakan tepi dan bandwidth disamakan?
4. Bisakah parameter dipilih per sensor tanpa ground truth?

## Data

**Intel Lab.** Mote 1–54, suhu 0–50 °C, tegangan minimal 2,4 V.

- Indeks sampel memakai kolom `epoch`, bukan timestamp. Pengukuran pada 363 blok data menunjukkan satu epoch = 30,00 detik, bukan 31 detik seperti di dokumentasi dataset.
- Satu jendela = 720 epoch (6 jam), tidak saling tumpang tindih, kelengkapan minimal 60%, celah maksimal 10 epoch (5 menit).
- Celah diisi interpolasi linear hanya sebagai masukan filter. Galat dihitung pada sampel asli saja.
- Lonjakan satu sampel di atas 0,3 °C yang tetangganya sepakat dianggap hilang.
- Segmen yang dipakai uji awal di proyek lama dikeluarkan, sehingga uji utama memakai data baru.

**CU-BEMS** (Bangkok, 2018, 1 menit) sebagai dataset kedua, dengan jendela 6 jam dan aturan yang sama. Nilai seperti `25,07` tersimpan sebagai `25,7` di berkas aslinya; ini diperbaiki dengan memilih kemungkinan yang paling dekat dengan tetangganya.

## Filter

| Filter | Parameter | Catatan |
|---|---|---|
| Moving Average | jendela 3–241 sampel | terpusat |
| Butterworth | orde 2, dua arah | pembanding utama |
| Savitzky-Golay | polinomial orde 2 | pembanding tambahan |
| Whittaker | penalti selisih orde 2 | setara Kalman smoother dengan tren acak; tidak butuh pengisian tepi |

Parameter semua filter dinyatakan dalam frekuensi −3 dB efektif supaya sebanding.

**Kebijakan tepi:** *even* (cermin), *odd* (cermin terbalik), *replicate* (nilai ujung diulang), dan *shrink* (rata-rata terbobot dari data yang ada). Kebijakan utama adalah *even*, karena pada uji awal memberi RMSE terendah untuk kedua filter. Empat-empatnya dilaporkan.

## Ukuran

- Semua filter linear, sehingga MSE harapan dihitung eksak: bias² + σ² × gain noise. Tidak perlu ulangan Monte Carlo.
- Acuan adalah bacaan asli. Noise acuan sendiri (sekitar 0,01 °C) kecil terhadap σ ≥ 0,05 °C.
- Pada noise asli tidak ada noise yang ditambahkan. Risiko ditaksir dengan SURE.
- Unit statistik adalah sensor. RMSE dirata-ratakan dulu antarjendela di dalam sensor.
- Parameter untuk satu sensor dipilih dari sensor lain (*leave-one-sensor-out*).
- Uji Wilcoxon berpasangan dua sisi dengan koreksi Holm. Selang kepercayaan 95% dari bootstrap sensor dan bootstrap hari; yang dilaporkan adalah yang terlebar.

## Hipotesis dan aturan keputusan

| | Hipotesis | Didukung jika |
|---|---|---|
| H1 | Noise asli jauh di bawah angka yang lazim dipakai | median σ antar-mote < 0,05 °C |
| H2 | Noise menentukan parameter | pada noise asli, jendela MA terbaik ≤ 3 sampel di lebih dari separuh mote; parameter untuk σ 0,5 °C memberi RMSE minimal 5 kali noise asli |
| H3 | Kebijakan tepi bisa membalik pemenang | pada σ 0,5 °C, tanda selisih MA–Butterworth pada kombinasi pipeline lama berlawanan dengan tanda pada keempat kebijakan yang disamakan |
| H4 | Dengan tepi sama, Butterworth unggul tipis | p Holm < 0,05 di semua σ dan selisih median < 15% |
| H5 | Parameter bisa dipilih tanpa ground truth | median kerugian RMSE pilihan SURE terhadap pilihan terbaik ≤ 5% |
| H6 | Temuan berlaku di dataset kedua | arah H2–H4 sama di CU-BEMS |

## Yang sudah diketahui sebelum protokol ini

Uji awal di proyek lama sudah menunjukkan arah H1–H4 pada satu segmen per mote. Sifat noise Intel Lab juga sudah dilihat sekilas saat menentukan aturan jendela. Jadi H1 bersifat eksploratif, H2–H4 adalah konfirmasi pada data baru, dan H5–H6 belum pernah diuji.
