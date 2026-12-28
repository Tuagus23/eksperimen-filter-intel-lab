import type { ReactNode } from "react";
import type { Bahasa } from "@/lib/bahasa";
import type { Kunci } from "@/lib/angka";

type A = (k: Kunci, akhir?: string) => ReactNode;

export type IsiMetode = {
  judul: string;
  ringkasan: string;
  pengantar: string;
  data: { pendek: string; judul: string; teks: ReactNode; jalur: { nama: string; langkah: (a: A) => [ReactNode, ReactNode][] }[]; aturanJudul: string; aturan: ((a: A) => ReactNode)[] };
  tepi: { pendek: string; judul: string; teks: ReactNode; filter: [string, ReactNode][] };
  rumus: { pendek: string; judul: string; butir: { nama: string; tex: string; teks: ReactNode }[] };
  protokol: { pendek: string; judul: string; teks: ReactNode; kepala: string[]; baris: { h: string; isi: ReactNode; syarat: ReactNode; hasil: (a: A) => ReactNode; dukung: "ya" | "sebagian" }[]; ya: string; sebagian: string; susulan: ReactNode };
  jalan: { pendek: string; judul: string; teks: ReactNode; langkah: [ReactNode, string | null][]; tombol: string };
  tabel: { pendek: string; judul: string; teks: ReactNode; kepala: [string, string, string]; isi: [string, string][] };
};

export const METODE: Record<Bahasa, IsiMetode> = {
  id: {
    judul: "Data, rumus, dan cara mengulangnya",
    ringkasan: "Asal data, aturan seleksi, rumus, hipotesis yang ditulis lebih dulu, dan perintah untuk menjalankan ulang semuanya.",
    pengantar: "Semua yang dibutuhkan untuk menilai apakah perhitungannya benar, dan untuk mengulangnya dari berkas mentah.",
    data: {
      pendek: "Data",
      judul: "Dari bacaan mentah ke rekaman 6 jam",
      teks: "Kedua dataset terbuka untuk umum. Jumlah di tiap perhentian adalah data yang masih tersisa.",
      jalur: [
        { nama: "Intel Lab, Berkeley, 2004", langkah: (a) => [
          [a("baris.terbaca"), "baris terbaca dari berkas asli"],
          [a("baris.sah"), <>baris sah: sensor 1–54, 0–50{"\u202f"}°C, tegangan baterai minimal 2,4{"\u202f"}V. Ambang tegangan membuang semua kecuali satu dari {a("baris.jenuh")} bacaan di atas 100{"\u202f"}°C.</>],
          [a("derau.sensor.intel"), "sensor yang datanya cukup untuk menaksir derau"],
          [a("rekaman.intel"), <>rekaman 6 jam dari {a("rekaman.sensor.intel")} sensor untuk menguji filter</>],
        ] },
        { nama: "CU-BEMS, Bangkok, Juli–September 2018", langkah: (a) => [
          [a("cubems.nilai"), "nilai suhu, satu per menit"],
          [a("cubems.ganti"), "di antaranya diperbaiki desimalnya: 25,07 tersimpan sebagai 25,7"],
          [a("derau.sensor.cubems"), "sensor, semuanya cukup lengkap"],
          [a("rekaman.cubems"), "rekaman 6 jam untuk menguji filter"],
        ] },
      ],
      aturanJudul: "Aturan seleksi",
      aturan: [
        (a) => <>Waktu Intel Lab memakai nomor <i>epoch</i>. Satu epoch terukur {a("epoch")} detik pada {a("epoch.sesi")} sesi, sedangkan dokumentasinya menyebut 31 detik.</>,
        () => <>Rekaman tidak saling tumpang tindih, lengkapnya minimal 60%, dan celah terpanjangnya 5 menit.</>,
        () => <>Celah diisi garis lurus hanya sebagai masukan filter. Galat dihitung pada bacaan asli saja.</>,
        () => <>Satu sampel yang melompat lebih dari 0,3{"\u202f"}°C saat kedua tetangganya sepakat dianggap hilang.</>,
        () => <>Potongan data Intel Lab yang dipakai uji awal dikeluarkan, supaya uji utama memakai data lain.</>,
      ],
    },
    tepi: {
      pendek: "Filter dan ujung",
      judul: "Filter dan perlakuan ujung",
      teks: "Titik bolong adalah sampel yang dikarang filter setelah rekaman habis. Semua filter bekerja luring dan tidak menggeser waktu.",
      filter: [
        ["Moving Average", "Rata-rata terpusat dengan jendela 3–241 sampel (CU-BEMS sampai 171 sampel)."],
        ["Butterworth", "Orde 2, dijalankan maju lalu mundur. Frekuensinya dinyatakan sebagai titik −3 dB sesudah kedua lintasan, supaya sebanding dengan MA."],
        ["Pembanding tambahan", "Savitzky-Golay orde 2 dan pemulus Whittaker, yang setara dengan pemulus Kalman untuk tren acak."],
      ],
    },
    rumus: {
      pendek: "Rumus",
      judul: "Lima rumus yang dipakai",
      butir: [
        { nama: "Derau satu blok", tex: "\\hat\\sigma^2 = \\frac{1}{6\\,c_m}\\cdot\\frac{1}{m}\\sum_{t\\in\\text{blok}} (x_{t+1}-2x_t+x_{t-1})^2", teks: "m adalah banyak selisih yang tersedia di blok itu, dan c mengoreksi median yang sedikit di bawah rata-rata. Derau sensor memakai median semua bloknya." },
        { nama: "Galat harapan", tex: "\\mathbb{E}\\,(\\hat y_t-r_t)^2 = \\big([Hr]_t-r_t\\big)^2+\\sigma^2\\sum_j H_{tj}^2", teks: "H matriks filter termasuk perlakuan ujungnya, r suhu acuan, σ derau tambahan. Suku pertama perubahan suhu yang ikut terhapus, suku kedua derau yang lolos." },
        { nama: "SURE, untuk data tanpa acuan", tex: "\\widehat R = \\frac{1}{n}\\lVert y-Hy\\rVert^2+\\hat\\sigma^2\\Big(\\frac{2\\operatorname{tr}H}{n}-1\\Big)", teks: "Menaksir galat dari bacaan yang ada, asalkan besar deraunya diketahui." },
        { nama: "GCV, tanpa acuan dan tanpa derau", tex: "\\mathrm{GCV} = \\frac{\\lVert y-Hy\\rVert^2/n}{(1-\\operatorname{tr}H/n)^2}", teks: "Parameter yang dipilih adalah yang skornya terkecil. Pada rekaman berlubang, H diganti HW dan hanya bacaan asli yang dihitung." },
        { nama: "Keunggulan Butterworth", tex: "\\Delta = 100\\cdot\\frac{\\mathrm{RMSE}_{\\mathrm{MA}}-\\mathrm{RMSE}_{\\mathrm{B}}}{\\mathrm{RMSE}_{\\mathrm{MA}}}", teks: "Dihitung per sensor, lalu diambil mediannya. Nilai positif berarti Butterworth lebih baik." },
      ],
    },
    protokol: {
      pendek: "Hipotesis",
      judul: "Hipotesis yang ditulis sebelum hasil dihitung",
      teks: "Aturan keputusannya ditulis lebih dulu, tetapi tidak didaftarkan di registri publik. Uji awal pada data lain sudah menunjukkan arah H1–H4.",
      kepala: ["Hipotesis", "Didukung jika", "Hasil di Intel Lab"],
      baris: [
        { h: "H1", isi: "Derau jauh di bawah angka yang lazim dipakai", syarat: <>median di bawah 0,05{"\u202f"}°C</>, hasil: (a) => a("derau.intel"), dukung: "ya" },
        { h: "H2", isi: "Besar derau menentukan parameter", syarat: <>jendela terbaik ≤ 3 sampel di lebih dari separuh sensor, dan setelan 0,5{"\u202f"}°C memberi galat minimal 5× derau</>, hasil: (a) => <>{a("jendela.kecil")} dari {a("rekaman.sensor.intel")} sensor; {a("salah.kali.intel")}</>, dukung: "ya" },
        { h: "H3", isi: "Perlakuan ujung bisa membalik pemenang", syarat: "arah pada pengaturan uji awal berlawanan dengan keempat perlakuan yang disamakan", hasil: (a) => <>MA unggul {a("lama")}, lalu Butterworth unggul {a("sama.kecil")} sampai {a("sama.besar")}</>, dukung: "ya" },
        { h: "H4", isi: "Dengan ujung sama, Butterworth unggul tipis", syarat: "p Holm di bawah 0,05 di semua derau, dan selisih di bawah 15%", hasil: (a) => a("beda.rentang.intel"), dukung: "ya" },
        { h: "H5", isi: "SURE bisa menggantikan acuan", syarat: "rugi median paling banyak 5%", hasil: (a) => <>terpenuhi sampai derau 0,2{"\u202f"}°C untuk MA ({a("sure.ma")}) dan 0,5{"\u202f"}°C untuk Butterworth ({a("sure.bw")})</>, dukung: "sebagian" },
        { h: "H6", isi: "Arah H2–H4 sama di dataset kedua", syarat: "arahnya sama di CU-BEMS", hasil: (a) => <>{a("salah.kali.cubems")} dan {a("beda.rentang.cubems")}</>, dukung: "ya" },
      ],
      ya: "Didukung",
      sebagian: "Didukung sebagian",
      susulan: "Lima analisis ditambahkan sesudah protokol: pengaturan bawaan SciPy, uji ketahanan, tebakan dari spektrum, pemisahan malam dan siang, serta GCV pada rekaman berlubang.",
    },
    jalan: {
      pendek: "Jalankan sendiri",
      judul: "Mengulang semuanya dengan Python",
      teks: "Perlu Python 3.10 atau lebih baru. Eksperimen Intel Lab selesai dalam 1–3 menit.",
      langkah: [
        ["Unduh dan buka ZIP kodenya, lalu masuk ke foldernya. Simpan data.txt.gz dari halaman Intel Lab Data ke folder data.", null],
        ["Pasang paketnya.", "pip install -r requirements.txt"],
        ["Hitung semua tabel Intel Lab. Hasilnya ditulis ke folder hasil.", "python jalankan.py --hanya intel"],
        ["Tambahkan dataset kedua. Programnya mengunduh 205 MB dari Figshare.", "python jalankan.py --unduh-cubems"],
        ["Jalankan tesnya, termasuk pembanding Monte Carlo dan pemulus Kalman.", "python -m unittest discover -s tests -t ."],
      ],
      tombol: "Unduh kode dan semua tabel",
    },
    tabel: {
      pendek: "Tabel",
      judul: "Semua tabel hasil",
      teks: "Berkas CSV yang sama dengan yang dibaca halaman ini. Pemisah desimalnya titik.",
      kepala: ["Tabel", "Isi", "Unduh"],
      isi: [
        ["e1_noise_per_sensor", "Derau tiap sensor menurut beberapa penaksir"], ["e1_allan", "Simpangan Allan tiap sensor"], ["e1_kalibrasi", "Uji penaksir pada suhu buatan yang deraunya diketahui"],
        ["e2_noise_asli", "Galat MA pada data asli, tanpa derau tambahan"], ["e3_terbaik", "Parameter terbaik dan galat empat filter"], ["e3_perbandingan", "Selisih tiap filter terhadap MA, selang kepercayaan, dan nilai p"],
        ["e3_bandwidth_sama", "Butterworth dengan bandwidth yang dipaksa sama dengan MA"], ["e3b_salah_sigma", "Kerugian jika parameter disetel untuk derau yang salah"], ["e4_per_sigma", "Pengaruh perlakuan ujung di tiap tingkat derau"],
        ["e4_matriks_tepi", "Semua pasangan perlakuan ujung"], ["e4_profil_ujung", "Galat menurut jarak dari ujung rekaman"], ["e4_panjang_sinyal", "Hasil untuk rekaman 1, 2, 3, dan 6 jam"],
        ["e5_pemilihan", "Rugi tiap cara memilih parameter"], ["e5_bercelah", "GCV pada rekaman berlubang"], ["e6_ketahanan", "Hasil saat satu asumsi diubah"],
        ["e7_teori", "Tebakan dari kemiringan spektrum dan hasil ukurnya"], ["e7_spektrum", "Spektrum daya suhu"], ["e8_malam_siang", "Galat MA pada malam dan siang"], ["e8_per_jam", "Derau menurut jam"],
      ],
    },
  },
  en: {
    judul: "Data, formulas, and how to repeat it",
    ringkasan: "Where the data come from, the selection rules, the formulas, the hypotheses written in advance, and the commands to rerun everything.",
    pengantar: "Everything needed to judge whether the computation is right, and to repeat it from the raw files.",
    data: {
      pendek: "Data",
      judul: "From raw readings to 6-hour records",
      teks: "Both datasets are open to the public. The number at each stop is what remains.",
      jalur: [
        { nama: "Intel Lab, Berkeley, 2004", langkah: (a) => [
          [a("baris.terbaca"), "lines read from the original file"],
          [a("baris.sah"), <>valid lines: sensors 1–54, 0–50{"\u202f"}°C, battery voltage of at least 2.4{"\u202f"}V. The voltage threshold removes all but one of the {a("baris.jenuh")} readings above 100{"\u202f"}°C.</>],
          [a("derau.sensor.intel"), "sensors with enough data for a noise estimate"],
          [a("rekaman.intel"), <>six-hour records from {a("rekaman.sensor.intel")} sensors for the filter tests</>],
        ] },
        { nama: "CU-BEMS, Bangkok, July–September 2018", langkah: (a) => [
          [a("cubems.nilai"), "temperature values, one per minute"],
          [a("cubems.ganti"), "of them had their decimals repaired: 25.07 is stored as 25.7"],
          [a("derau.sensor.cubems"), "sensors, all complete enough"],
          [a("rekaman.cubems"), "six-hour records for the filter tests"],
        ] },
      ],
      aturanJudul: "Selection rules",
      aturan: [
        (a) => <>Intel Lab time follows the <i>epoch</i> number. One epoch lasts {a("epoch")} seconds, measured over {a("epoch.sesi")} sessions, while the documentation says 31 seconds.</>,
        () => <>Records do not overlap, are at least 60% complete, and have no gap longer than 5 minutes.</>,
        () => <>Gaps are filled with a straight line only as input to the filter. Errors are computed on original readings only.</>,
        () => <>A single sample that jumps by more than 0.3{"\u202f"}°C while its two neighbours agree is treated as missing.</>,
        () => <>The parts of Intel Lab used in the pilot test are excluded, so the main tests use other data.</>,
      ],
    },
    tepi: {
      pendek: "Filters and ends",
      judul: "Filters and end treatments",
      teks: "Hollow dots are samples the filter makes up after the record runs out. All filters run offline and do not shift the signal in time.",
      filter: [
        ["Moving average", "A centered mean with a window of 3–241 samples (up to 171 in CU-BEMS)."],
        ["Butterworth", "Second order, run forward and then backward. Its frequency is stated as the −3 dB point after both passes, so that it compares with the MA."],
        ["Further references", "A second-order Savitzky-Golay filter and a Whittaker smoother, which is equivalent to a Kalman smoother for a random trend."],
      ],
    },
    rumus: {
      pendek: "Formulas",
      judul: "The five formulas in use",
      butir: [
        { nama: "Noise of one block", tex: "\\hat\\sigma^2 = \\frac{1}{6\\,c_m}\\cdot\\frac{1}{m}\\sum_{t\\in\\text{block}} (x_{t+1}-2x_t+x_{t-1})^2", teks: "m is the number of differences available in the block, and c corrects for a median that lies slightly below the mean. The sensor noise uses the median over all its blocks." },
        { nama: "Expected error", tex: "\\mathbb{E}\\,(\\hat y_t-r_t)^2 = \\big([Hr]_t-r_t\\big)^2+\\sigma^2\\sum_j H_{tj}^2", teks: "H is the filter matrix including its end treatment, r the reference temperature, σ the added noise. The first term is temperature change that gets smoothed away, the second is noise that passes through." },
        { nama: "SURE, for data without a reference", tex: "\\widehat R = \\frac{1}{n}\\lVert y-Hy\\rVert^2+\\hat\\sigma^2\\Big(\\frac{2\\operatorname{tr}H}{n}-1\\Big)", teks: "Estimates the error from the readings at hand, provided the noise level is known." },
        { nama: "GCV, without a reference or a noise level", tex: "\\mathrm{GCV} = \\frac{\\lVert y-Hy\\rVert^2/n}{(1-\\operatorname{tr}H/n)^2}", teks: "The parameter with the lowest score is chosen. On records with gaps, H becomes HW and only original readings count." },
        { nama: "Advantage of Butterworth", tex: "\\Delta = 100\\cdot\\frac{\\mathrm{RMSE}_{\\mathrm{MA}}-\\mathrm{RMSE}_{\\mathrm{B}}}{\\mathrm{RMSE}_{\\mathrm{MA}}}", teks: "Computed per sensor, then summarised by the median. A positive value means that Butterworth is better." },
      ],
    },
    protokol: {
      pendek: "Hypotheses",
      judul: "Hypotheses written before the results",
      teks: "The decision rules were written first, but not registered publicly. A pilot test on other data had already shown the direction of H1–H4.",
      kepala: ["Hypothesis", "Supported if", "Result in Intel Lab"],
      baris: [
        { h: "H1", isi: "The noise is far below the values in common use", syarat: <>median below 0.05{"\u202f"}°C</>, hasil: (a) => a("derau.intel"), dukung: "ya" },
        { h: "H2", isi: "The noise level determines the parameter", syarat: <>best window ≤ 3 samples on more than half of the sensors, and the 0.5{"\u202f"}°C setting gives an error of at least 5× the noise</>, hasil: (a) => <>{a("jendela.kecil")} of {a("rekaman.sensor.intel")} sensors; {a("salah.kali.intel")}</>, dukung: "ya" },
        { h: "H3", isi: "The end treatment can reverse the winner", syarat: "the direction under the pilot settings is opposite to all four matched treatments", hasil: (a) => <>MA ahead by {a("lama")}, then Butterworth ahead by {a("sama.kecil")} to {a("sama.besar")}</>, dukung: "ya" },
        { h: "H4", isi: "With matched ends, Butterworth is slightly better", syarat: "Holm-adjusted p below 0.05 at every noise level, and a difference below 15%", hasil: (a) => a("beda.rentang.intel"), dukung: "ya" },
        { h: "H5", isi: "SURE can replace the reference", syarat: "median cost of at most 5%", hasil: (a) => <>met up to 0.2{"\u202f"}°C noise for the MA ({a("sure.ma")}) and 0.5{"\u202f"}°C for Butterworth ({a("sure.bw")})</>, dukung: "sebagian" },
        { h: "H6", isi: "H2–H4 point the same way in the second dataset", syarat: "same direction in CU-BEMS", hasil: (a) => <>{a("salah.kali.cubems")} and {a("beda.rentang.cubems")}</>, dukung: "ya" },
      ],
      ya: "Supported",
      sebagian: "Partly supported",
      susulan: "Five analyses were added after the protocol: the SciPy defaults, the robustness checks, the prediction from the spectrum, the split into night and day, and GCV on records with gaps.",
    },
    jalan: {
      pendek: "Run it yourself",
      judul: "Repeating everything with Python",
      teks: "You need Python 3.10 or later. The Intel Lab experiments finish in 1–3 minutes.",
      langkah: [
        ["Download and unpack the code ZIP and enter its folder. Save data.txt.gz from the Intel Lab Data page into the folder data.", null],
        ["Install the packages.", "pip install -r requirements.txt"],
        ["Compute all Intel Lab tables. They are written to the folder hasil.", "python jalankan.py --hanya intel"],
        ["Add the second dataset. The program downloads 205 MB from Figshare.", "python jalankan.py --unduh-cubems"],
        ["Run the tests, including comparisons with Monte Carlo and a Kalman smoother.", "python -m unittest discover -s tests -t ."],
      ],
      tombol: "Download the code and all tables",
    },
    tabel: {
      pendek: "Tables",
      judul: "All result tables",
      teks: "The same CSV files this site reads. Column names are in Indonesian; decimals use a point.",
      kepala: ["Table", "Contents", "Download"],
      isi: [
        ["e1_noise_per_sensor", "Noise of each sensor under several estimators"], ["e1_allan", "Allan deviation of each sensor"], ["e1_kalibrasi", "Estimators tested on synthetic temperature with known noise"],
        ["e2_noise_asli", "MA error on the original data, without added noise"], ["e3_terbaik", "Best parameters and errors of four filters"], ["e3_perbandingan", "Difference of each filter from the MA, confidence intervals, and p-values"],
        ["e3_bandwidth_sama", "Butterworth forced to the same bandwidth as the MA"], ["e3b_salah_sigma", "Cost of tuning for the wrong noise"], ["e4_per_sigma", "Effect of the end treatment at each noise level"],
        ["e4_matriks_tepi", "All pairs of end treatments"], ["e4_profil_ujung", "Error by distance from the end of the record"], ["e4_panjang_sinyal", "Results for records of 1, 2, 3, and 6 hours"],
        ["e5_pemilihan", "Cost of each way to choose the parameter"], ["e5_bercelah", "GCV on records with gaps"], ["e6_ketahanan", "Results when one assumption changes"],
        ["e7_teori", "Prediction from the spectral slope and the measured result"], ["e7_spektrum", "Power spectrum of temperature"], ["e8_malam_siang", "MA error at night and by day"], ["e8_per_jam", "Noise by hour"],
      ],
    },
  },
};
