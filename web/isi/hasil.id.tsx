import type { IsiHasil } from "./hasil";

export const HASIL_ID: IsiHasil = {
  judulTab: "Jadwal Bukti: Moving Average lawan Butterworth pada suhu ruangan",
  ringkasanTab: "Periksa hasil naskah: tiap angka bisa dilacak ke tabelnya, dan hasil utamanya bisa dihitung ulang di peramban.",
  judul: ["Filternya beda tipis.", "Ujung rekamannya yang menentukan."],
  pengantar: "Halaman pendamping untuk menelaah naskah tentang Moving Average (MA) dan Butterworth pada suhu ruangan. Cari nomor bagian yang sedang Anda baca, lalu ikuti barisnya ke bukti.",
  tombol: "Hitung ulang sendiri",
  papan: {
    judul: "Jadwal klaim menurut nomor bagian naskah",
    naskah: "Naskah",
    klaim: "Klaim",
    hitung: "bisa dihitung ulang di peramban Anda",
    tabel: "dari tabel keluaran program Python",
    petunjuk: "Tekan angka bergaris titik untuk melihat asalnya.",
    baris: [
      { no: "4.1", ke: "derau", klaim: "Median derau sensor tidak sampai satu langkah nilainya", intel: "derau.intel", cubems: "derau.cubems", hitung: true },
      { no: "4.2", ke: "jendela", klaim: "Jendela untuk derau 0,5 °C meninggalkan galat berkali lipat derau asli", intel: "salah.kali.intel", cubems: "salah.kali.cubems", hitung: false },
      { no: "4.3", ke: "tepi-sama", klaim: "Dengan ujung diperlakukan sama, Butterworth lebih baik di semua sensor dan tingkat derau", intel: "beda.rentang.intel", cubems: "beda.rentang.cubems", hitung: true },
      { no: "4.4", ke: "ujung", klaim: "Dengan pengaturan bawaan SciPy, MA tampak lebih baik pada derau 0,5 °C", intel: "scipy.intel", cubems: "scipy.cubems", hitung: true },
      { no: "4.4", ke: "ujung", klaim: "Pada derau yang sama, tanpa 30 menit di tiap ujung, Butterworth unggul lagi", intel: "tengah.intel", cubems: "tengah.cubems", hitung: true },
      { no: "4.5", ke: "spektrum", klaim: "Kemiringan spektrum menebak selisihnya; tebakannya meleset sekian poin persen", intel: "tebakan.intel", cubems: "tebakan.cubems", hitung: false },
      { no: "4.6", ke: "gcv", klaim: "GCV memilih parameter tanpa acuan, dengan rugi sebesar ini", intel: "gcv.intel", cubems: "gcv.cubems", hitung: false },
      { no: "4.7", ke: "ketahanan", klaim: "Pada derau 0,1 °C yang sangat berkorelasi, MA yang lebih baik", intel: "ar.intel", cubems: "ar.cubems", hitung: false },
    ],
  },
  garis: {
    judul: "Satu garis, satu sensor",
    teks: "Tiap garis menghubungkan galat satu sensor setelah dihaluskan MA (kiri) dan Butterworth (kanan). Garis yang turun berarti Butterworth lebih dekat ke suhu acuan. Ganti perlakuan ujungnya, lalu lihat ke mana semua garis berbelok.",
  },
  label: { cara: "Cara menghitung", catatan: "Yang perlu diingat", tabel: "Tabel", daftar: "Bagian naskah", lompat: "Lompat ke bagian" },
  bagian: {
    derau: {
      no: "4.1",
      pendek: "Besar derau",
      judul: "Derau sensornya sekitar satu langkah nilai, atau kurang",
      teks: [
        (A) => <>Derau di sini berarti getaran acak dari satu bacaan ke bacaan berikutnya. Median antarsensor adalah {A("derau.intel")} pada Intel Lab dan {A("derau.cubems")} pada CU⁠-⁠BEMS. Langkah terkecil yang bisa ditulis sensornya {A("langkah.intel")} dan {A("langkah.cubems", ".")} Penelitian terdahulu umumnya menambahkan derau 0,2–8 °C ke data yang sama.</>,
        (A) => <>Siang hari angkanya naik. Di Intel Lab mediannya {A("jam.malam")} pada pukul 23.00 dan {A("jam.siang")} pada pukul 14.00. Kenaikan itu berasal dari suhu yang bergejolak: pada jam kerja di hari kerja mediannya {A("hari.kerja", ",")} sedangkan pada jam yang sama di akhir pekan {A("hari.libur", ".")}</>,
      ],
      cara: [
        () => <>Ambil selisih kedua dari tiga bacaan berurutan, yaitu bacaan sesudah dikurangi dua kali bacaan tengah ditambah bacaan sebelum. Perubahan suhu yang lambat hampir hilang, dan varians derau putih menjadi 6σ².</>,
        () => <>Rata-ratakan kuadratnya di tiap blok 20 selisih yang berisi sedikitnya 8 nilai, lalu bagi dengan 6 dan dengan faktor koreksi median.</>,
        () => <>Median semua blok milik satu sensor memberi varians deraunya. Blok yang suhunya melonjak tidak ikut menentukan.</>,
        (A) => <>Pemeriksaan: pada suhu buatan yang deraunya 0,01 °C, cara ini membaca {A("kalibrasi", ".")}</>,
      ],
      catatan: (A) => <>Angka ini tidak menyatakan akurasi sensor, karena bias kalibrasi dan pergeseran lambat tidak terukur. Di CU⁠-⁠BEMS, suhu buatan tanpa derau pun terbaca {A("kalibrasi.nol")} akibat pembulatan, jadi derau sensornya tidak bisa dibedakan dari pembulatan.</>,
      tabel: ["e1_noise_per_sensor", "e1_kalibrasi", "e8_per_jam"],
    },
    jendela: {
      no: "4.2",
      pendek: "Jendela yang salah",
      judul: "Jendela yang disetel untuk derau yang salah merusak data",
      teks: [
        (A) => <>Rata-rata bergerak 3 sampel sedikit menolong di malam hari: galat median di Intel Lab turun dari {A("malam.w1")} menjadi {A("malam.w3", ".")} Siang hari jendela yang sama menaikkannya menjadi {A("siang.w3", ",")} dan {A("siang.tanpa")} dari {A("siang.sensor")} sensor lebih baik tanpa MA. Geser jendelanya untuk melihat keduanya.</>,
        (A) => <>Peneliti yang menganggap deraunya 0,5 °C akan memilih jendela {A("salah.jendela")} sampel. Pada data asli, jendela itu meninggalkan galat {A("salah.kali.intel")} derau sensor di Intel Lab dan {A("salah.kali.cubems")} di CU⁠-⁠BEMS. Salah ke arah sebaliknya juga merugikan: jendela untuk derau 0,05 °C memberi galat {A("salah.balik")} yang terbaik saat deraunya 0,5 °C.</>,
      ],
      cara: [
        () => <>Suhu sebenarnya tidak diketahui, jadi galat pada data asli ditaksir dengan SURE: rata-rata kuadrat sisa antara masukan dan keluaran filter, dikoreksi dengan derau sensor dan bobot filter.</>,
        () => <>Derau alat tiap sensor diambil dari rekaman malamnya. Rekaman malam mulai pukul 18–24, rekaman siang pukul 7–13.</>,
        () => <>Tabel tarif memakai satu jendela untuk semua sensor, karena begitulah jendela dipilih kalau besar deraunya hanya diasumsikan. Isinya dari galat rata-rata semua sensor, jadi bisa sedikit berbeda dari median di teks.</>,
      ],
      catatan: () => <>Pemisahan malam dan siang menganggap derau alat sama sepanjang hari. Kalau derau alat ikut naik di siang hari, kerugian jendela pendek lebih kecil daripada yang terlihat di sini.</>,
      tabel: ["e2_noise_asli", "e8_malam_siang", "e3b_salah_sigma"],
    },
    "tepi-sama": {
      no: "4.3",
      pendek: "Ujung disamakan",
      judul: "Dengan ujung yang sama, Butterworth unggul tipis di semua sensor",
      teks: [
        (A) => <>Kedua filter diberi cermin yang sama di ujung rekaman, dan parameternya dipilih dari sensor-sensor lain. Butterworth lebih dekat ke suhu acuan di seluruh {A("beda.sensor.intel")} sensor Intel Lab dan {A("beda.sensor.cubems")} sensor CU⁠-⁠BEMS, pada keenam tingkat derau. Selisihnya kecil: pada derau 0,5 °C galat rata-ratanya {A("rmse.bw", ",")} sedangkan MA {A("rmse.ma", ".")}</>,
      ],
      cara: [
        () => <>Derau putih yang besarnya diketahui ditambahkan ke bacaan asli. Kedua filter linear, jadi galat harapannya bisa dihitung eksak: bias kuadrat ditambah σ² kali jumlah kuadrat bobot filter. Tidak ada simulasi acak.</>,
        () => <>Parameter untuk satu sensor dipilih dari hasil semua sensor lain, supaya tidak ada filter yang diuntungkan oleh data ujinya sendiri.</>,
        () => <>Selang kepercayaannya yang terlebar dari dua bootstrap: satu mengacak sensor, satu mengacak hari.</>,
      ],
      catatan: () => <>Acuannya bacaan sensor yang asli. Karena itu hasil ini berlaku untuk derau 0,05 °C ke atas, jauh di atas derau bacaan itu sendiri.</>,
      tabel: ["e3_perbandingan", "e3_terbaik", "e3_bandwidth_sama"],
    },
    ujung: {
      no: "4.4",
      pendek: "Ujung rekaman",
      judul: "Cara mengisi ujung rekaman bisa membalik pemenangnya",
      teks: [
        () => <>Filter memakai data sebelum dan sesudah tiap titik. Di ujung rekaman datanya habis, jadi filter mengarang lanjutannya. Cobalah pada 45 menit terakhir satu rekaman Intel Lab: titik bolong di bidang abu-abu adalah nilai karangan itu.</>,
        (A) => <>Pengaturan bawaan SciPy memberi MA sebuah cermin, dan memberi Butterworth cermin terbalik sepanjang 9 sampel. Pada derau 0,5 °C, galat Butterworth di sampel paling ujung lalu menjadi {A("ujung.scipy", ",")} padahal dengan cermin biasa {A("ujung.even", ".")} Pengaruhnya habis sekitar 6–7 menit dari ujung, tetapi cukup untuk membuat MA tampak lebih baik {A("scipy.intel")} di Intel Lab dan {A("scipy.cubems")} di CU⁠-⁠BEMS.</>,
        (A) => <>Kalau 30 menit di tiap ujung tidak dinilai, Butterworth unggul lagi {A("tengah.intel")} dan {A("tengah.cubems", ",")} tanpa mengubah pengaturan apa pun. Tabel berikut memuat semua pasangan perlakuan ujung. Keempat pasangan dengan perlakuan yang sama memihak Butterworth. Bawaan SciPy di pojok kanan bawah adalah dua perlakuan yang berbeda.</>,
      ],
      cara: [
        () => <>Lima perlakuan diuji: cermin (<i>even</i>), cermin terbalik (<i>odd</i>), nilai ujung diulang (<i>replicate</i>), jendela mengecil (<i>shrink</i>), dan bawaan SciPy 1.18. Di SciPy, <code>uniform_filter1d</code> memakai mode <i>reflect</i> dan <code>sosfiltfilt</code> memakai <i>odd</i> sepanjang 9 sampel.</>,
        () => <>Dengan cermin terbalik yang panjang, keluaran filter simetris di sampel terakhir persis sama dengan sampel itu. Karena itu galatnya sebesar derau masukan.</>,
        (A) => <>Bawaan SciPy memperlakukan kedua ujung secara berbeda, karena lintasan maju dijalankan lebih dulu: galatnya {A("ujung.awal")} di awal rekaman dan {A("ujung.akhir")} di akhir.</>,
      ],
      catatan: () => <>Makin pendek rekamannya, makin besar porsi ujungnya. Angka di halaman ini untuk rekaman 6 jam; hasil untuk 1–3 jam ada di tabel panjang sinyal.</>,
      tabel: ["e4_per_sigma", "e4_matriks_tepi", "e4_profil_ujung", "e4_panjang_sinyal"],
    },
    spektrum: {
      no: "4.5",
      pendek: "Kemiringan spektrum",
      judul: "Kemiringan spektrum menjelaskan besar selisihnya",
      teks: [
        (A) => <>Suhu ruangan lebih banyak berubah pelan daripada cepat. Seberapa curam penurunannya dinyatakan oleh satu angka, kemiringan spektrum β: {A("beta.intel")} pada Intel Lab dan {A("beta.cubems")} pada CU⁠-⁠BEMS. Dari β saja, tanpa menyesuaikan apa pun ke hasil, keunggulan tiap filter terhadap MA bisa ditebak.</>,
        (A) => <>Di Intel Lab tebakannya meleset rata-rata {A("tebakan.intel")} poin persen, dan arahnya benar pada {A("tanda.intel")} dari {A("tanda.dari")} perbandingan. Di CU⁠-⁠BEMS meleset {A("tebakan.cubems")} poin dan benar pada {A("tanda.cubems")} perbandingan.</>,
      ],
      cara: [
        () => <>Spektrum daya semua rekaman dirata-ratakan per sensor, lalu kemiringannya dicari pada skala log-log untuk periode 10 menit sampai 2 jam.</>,
        () => <>Untuk tiap tingkat derau, β dihitung lagi di sekitar frekuensi potong terbaiknya, lalu dimasukkan ke rumus galat minimum tiap filter.</>,
        () => <>Yang dibandingkan hanya bagian tengah rekaman, supaya pengaruh ujung tidak ikut.</>,
      ],
      catatan: () => <>Analisis ini ditambahkan setelah protokol ditulis. Di CU⁠-⁠BEMS kemiringannya berubah menurut frekuensi, sehingga tebakannya cenderung berlebihan untuk filter yang potongannya tajam.</>,
      tabel: ["e7_teori", "e7_spektrum"],
    },
    gcv: {
      no: "4.6",
      pendek: "Memilih parameter",
      judul: "GCV memilih parameter tanpa suhu acuan",
      teks: [
        () => <>Di lapangan tidak ada suhu acuan untuk menyetel filter. GCV menggantinya dengan pertanyaan lain: kalau satu bacaan ditutup, seberapa baik filter menebaknya dari tetangganya? Geser kekuatan penghalusannya, lalu bandingkan letak titik terendah skor GCV dengan galat yang sebenarnya.</>,
        (A) => <>Untuk Butterworth, pilihan GCV menaikkan galat {A("gcv.intel")} di Intel Lab dan {A("gcv.cubems")} di CU⁠-⁠BEMS dibanding pilihan terbaik. Satu setelan untuk semua sensor merugi {A("satu.intel")} dan {A("satu.cubems", ",")} meskipun besar deraunya diketahui.</>,
        (A) => <>Pada rekaman berlubang, skornya harus menghitung bacaan asli saja. Titik isian terletak di garis lurus antara dua tetangganya, jadi filter yang terlalu lemah tampak hebat. Kalau titik isian ikut dihitung, rugi Butterworth di Intel Lab melonjak dari {A("celah.asli.intel")} menjadi {A("celah.isian.intel", ".")} Pilih rekaman “Berlubang” di atas untuk mencobanya.</>,
      ],
      cara: [
        () => <>Skor GCV adalah rata-rata kuadrat sisa dibagi (1 − tr H / n)², dengan H matriks filter. Parameter dengan skor terkecil yang dipakai.</>,
        () => <>Pada rekaman berlubang, H diganti H W, dengan W interpolasi yang mengisi celah, dan hanya bacaan asli yang dijumlahkan.</>,
        () => <>Tabelnya memakai paling banyak 10 rekaman per sensor dan 10 ulangan derau acak. Angka tebal berarti rugi di bawah 10%.</>,
      ],
      catatan: () => <>GCV dan SURE belum diuji pada derau yang berkorelasi, dan SURE belum diuji pada rekaman berlubang.</>,
      tabel: ["e5_pemilihan", "e5_bercelah"],
    },
    ketahanan: {
      no: "4.7",
      pendek: "Kapan berubah",
      judul: "Kapan hasilnya berubah",
      teks: [
        (A) => <>Tiap baris mengubah satu asumsi dan membiarkan yang lain. Keunggulan Butterworth orde 2 bertahan saat derau acuan dikurangkan, bacaan dibulatkan, atau celah diisi dari bacaan yang sudah berderau. Dua hal mengubahnya: orde filter dan derau yang sangat berkorelasi. Dengan korelasi 0,9 pada derau 0,1 °C, MA lebih baik {A("ar.intel")} di Intel Lab dan {A("ar.cubems")} di CU⁠-⁠BEMS.</>,
      ],
      cara: [
        () => <>Derau berkorelasi memakai proses AR(1): tiap sampel derau membawa sebagian derau sampel sebelumnya.</>,
        () => <>Bacaan yang dibulatkan dihitung dengan simulasi pada sebagian rekaman, karena pembulatan membuat masukannya tidak linear lagi.</>,
      ],
      catatan: () => <>Nama Butterworth saja belum cukup. Orde 1 kalah dari MA di CU⁠-⁠BEMS pada derau 0,1 °C, dan orde 4 hampir seri dengan MA di Intel Lab.</>,
      tabel: ["e6_ketahanan"],
    },
  },
  batasan: {
    pendek: "Batasan",
    judul: "Yang belum dijawab penelitian ini",
    butir: [
      ["Akurasi sensor", () => <>Yang terukur hanya getaran antarbacaan. Bias dan pergeseran sensor tidak terlihat dari data ini.</>],
      ["Termometer acuan", () => <>Acuannya bacaan sensor yang asli. Belum ada pembanding dengan termometer laboratorium.</>],
      ["Derau sensor murah", () => <>Derau 0,05 °C ke atas ditambahkan oleh program. Derau sensor murah yang sebenarnya bisa bersifat lain.</>],
      ["Gedung lain", () => <>Kedua dataset masing-masing berasal dari satu gedung.</>],
      ["Pemantauan langsung", () => <>Kedua filter memakai data sesudah tiap titik. Pemantauan waktu nyata memerlukan filter kausal dan uji tersendiri.</>],
      ["Desimal CU⁠-⁠BEMS", (A) => <>Berkasnya menulis 25,07 sebagai 25,7. Perbaikannya mengubah {A("cubems.ganti")} dari {A("cubems.nilai")} nilai dan bisa keliru saat suhu berubah cepat.</>],
    ],
  },
};
