# Eksperimen filter suhu Intel Lab

Proyek ini berdiri sendiri dan terpisah dari `noise-data-intel-lab`. Isinya eksperimen untuk paper: berapa noise suhu Intel Lab yang sebenarnya, dan apa akibatnya bagi perbandingan Moving Average dengan Butterworth.

Hasilnya ada di [LAPORAN.pdf](LAPORAN.pdf) (isinya sama dengan `LAPORAN.md`), sedangkan rancangan dan hipotesis ada di [PROTOKOL.md](PROTOKOL.md). Naskah papernya belum terbit, jadi tidak disertakan di repo ini.

## Menjalankan ulang di Windows

Perlu Python 3.10 atau lebih baru. Buka PowerShell di folder ini, lalu jalankan satu per satu:

```powershell
py -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r requirements.txt
```

```powershell
.venv\Scripts\python jalankan.py --hanya intel
```

Lamanya sekitar 1–3 menit. Tabel ditulis ke `hasil/` dan gambar ke `gambar/`.

Untuk mengulang dataset kedua juga (mengunduh 205 MB dari Figshare):

```powershell
.venv\Scripts\python jalankan.py --unduh-cubems
```

Untuk mengulang satu eksperimen saja, misalnya E8:

```powershell
.venv\Scripts\python jalankan.py --eksperimen e8
```

Untuk menjalankan tes:

```powershell
.venv\Scripts\python -m unittest discover -s tests -t .
```

## Isi folder

| Bagian | Isi |
|---|---|
| `LAPORAN.md`, `LAPORAN.pdf` | hasil dan artinya |
| `PROTOKOL.md` | pertanyaan, aturan, dan hipotesis yang ditulis sebelum hasil dihitung |
| `config.json` | semua pengaturan eksperimen |
| `jalankan.py` | menjalankan semua eksperimen |
| `eksfilter/` | kode: `data`, `filters`, `noise`, `risk`, `pilih`, `teori`, `stats`, `eksperimen`, `gambar` |
| `hasil/` | tabel CSV per dataset dan `ringkasan.json` |
| `gambar/` | delapan gambar paper dalam PNG 300 dpi dan PDF vektor. Labelnya bisa diubah ke bahasa Inggris lewat `bahasa_gambar` di `config.json` |
| `literatur/` | matriks 48 paper dari proyek lama dan `referensi.bib` |
| `crosscheck/` | enam berkas Excel untuk memeriksa sendiri kelima temuan (`cek_1` sampai `cek_5`) dan bukti tiap rujukan (`cek_6`) |
| `data/` | dataset Intel Lab, segmen uji awal, dan angka noise dari literatur |
| `tests/` | 31 tes, termasuk pembanding Monte Carlo dan Kalman smoother |
| `web/` | Jadwal Bukti, web untuk memeriksa hasil dan menghitung ulang di peramban: [buka situsnya](https://eksperimen-filter-intel-lab.vercel.app) atau [baca petunjuknya](web/README.md) |

## Eksperimen dan berkas hasilnya

| Kode | Pertanyaan | Tabel |
|---|---|---|
| E1 | Berapa noise tiap sensor? | `e1_noise_per_sensor`, `e1_allan`, `e1_kalibrasi` |
| E2 | Apakah filter membantu pada data asli? | `e2_noise_asli` |
| E3 | Parameter mana yang terbaik, dan filter mana yang unggul? | `e3_terbaik`, `e3_perbandingan`, `e3_bandwidth_sama` |
| E3b | Berapa kerugian jika noise salah ditetapkan? | `e3b_salah_sigma` |
| E4 | Seberapa besar pengaruh ujung sinyal? | `e4_matriks_tepi`, `e4_per_sigma`, `e4_profil_ujung`, `e4_panjang_sinyal` |
| E5 | Bisakah parameter dipilih tanpa ground truth? | `e5_pemilihan`, `e5_bercelah` |
| E6 | Apakah kesimpulan tahan terhadap asumsi? | `e6_ketahanan` |
| E7 | Mengapa selisih antarfilter sebesar itu? (di luar protokol) | `e7_teori`, `e7_spektrum` |
| E8 | Apakah hasil di malam dan siang hari berbeda? (di luar protokol) | `e8_per_jam`, `e8_malam_siang` |

Pada tabel perbandingan, metode A adalah Moving Average dan metode B adalah pembandingnya. Selisih positif berarti metode B lebih baik.

## Sumber data

- Intel Lab Data: Bodik dkk. (2004), http://db.csail.mit.edu/labdata/labdata.html
- CU-BEMS: Pipattanasomporn dkk. (2020), https://doi.org/10.1038/s41597-020-00582-3. Datanya tidak disertakan di sini.
