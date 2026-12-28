import type { IsiHasil } from "./hasil";

export const HASIL_EN: IsiHasil = {
  judulTab: "Evidence Timetable: moving average versus Butterworth on room temperature",
  ringkasanTab: "Check the results of the manuscript: every number traces back to its table, and the main results can be recomputed in your browser.",
  judul: ["The filters barely differ.", "The record ends decide."],
  pengantar: "A companion page for reviewing the manuscript on moving averages (MA) and Butterworth filters for room temperature. Find the section you are reading and follow its row to the evidence.",
  tombol: "Recompute it yourself",
  papan: {
    judul: "Timetable of claims by manuscript section",
    naskah: "Paper",
    klaim: "Claim",
    hitung: "can be recomputed in your browser",
    tabel: "from tables written by the Python program",
    petunjuk: "Press a dotted number to see where it comes from.",
    baris: [
      { no: "III-A", ke: "derau", klaim: "The median sensor noise is below one step of the reading", intel: "derau.intel", cubems: "derau.cubems", hitung: true },
      { no: "III-B", ke: "jendela", klaim: "A window tuned for 0.5 °C noise leaves an error many times the real noise", intel: "salah.kali.intel", cubems: "salah.kali.cubems", hitung: false },
      { no: "III-C", ke: "tepi-sama", klaim: "With the ends treated alike, Butterworth is better on every sensor at every noise level", intel: "beda.rentang.intel", cubems: "beda.rentang.cubems", hitung: true },
      { no: "III-D", ke: "ujung", klaim: "With the SciPy defaults, the MA appears to be better at 0.5 °C noise", intel: "scipy.intel", cubems: "scipy.cubems", hitung: true },
      { no: "III-D", ke: "ujung", klaim: "At the same noise, without 30 minutes at each end, Butterworth is ahead again", intel: "tengah.intel", cubems: "tengah.cubems", hitung: true },
      { no: "III-E", ke: "spektrum", klaim: "The spectral slope predicts the difference; it misses by this many points", intel: "tebakan.intel", cubems: "tebakan.cubems", hitung: false },
      { no: "III-F", ke: "gcv", klaim: "GCV picks the parameter without a reference, at this cost", intel: "gcv.intel", cubems: "gcv.cubems", hitung: false },
      { no: "III-G", ke: "ketahanan", klaim: "When 0.1 °C noise is strongly correlated, the MA is better", intel: "ar.intel", cubems: "ar.cubems", hitung: false },
    ],
  },
  garis: {
    judul: "One line, one sensor",
    teks: "Each line joins the error of one sensor after smoothing with the MA (left) and with Butterworth (right). A falling line means Butterworth stays closer to the reference temperature. Change how the ends are treated and watch where all the lines turn.",
  },
  label: { cara: "How it is computed", catatan: "Keep in mind", tabel: "Tables", daftar: "Paper sections", lompat: "Jump to a section" },
  bagian: {
    derau: {
      no: "III-A",
      pendek: "Noise level",
      judul: "The sensor noise is about one step of the reading, or less",
      teks: [
        (A) => <>Noise here means the random jitter from one reading to the next. The median across sensors is {A("derau.intel")} in Intel Lab and {A("derau.cubems")} in CU⁠-⁠BEMS. The smallest steps these sensors can record are {A("langkah.intel")} and {A("langkah.cubems", ".")} Earlier studies mostly add noise of 0.2–8 °C to the same data.</>,
        (A) => <>The value rises during the day. In Intel Lab the median is {A("jam.malam")} at 23:00 and {A("jam.siang")} at 14:00. The rise comes from temperature that moves: it is {A("hari.kerja")} during working hours on weekdays and {A("hari.libur")} at the same hours on weekends.</>,
      ],
      cara: [
        () => <>Take the second difference of three consecutive readings: the next one, minus twice the middle one, plus the previous one. Slow temperature changes almost vanish, and white noise keeps a variance of 6σ².</>,
        () => <>Average its square in each block of 20 differences that holds at least 8 values, then divide by 6 and by the correction factor for a median.</>,
        () => <>The median over all blocks of one sensor gives its noise variance. Blocks with fast temperature changes have no say in it.</>,
        (A) => <>Check: on synthetic temperature with 0.01 °C noise, this method reads {A("kalibrasi", ".")}</>,
      ],
      catatan: (A) => <>This number says nothing about accuracy, because calibration bias and slow drift are not measured. In CU⁠-⁠BEMS even noise-free synthetic temperature reads {A("kalibrasi.nol")} because of rounding, so the sensor noise there cannot be told apart from rounding.</>,
      tabel: ["e1_noise_per_sensor", "e1_kalibrasi", "e8_per_jam"],
    },
    jendela: {
      no: "III-B",
      pendek: "Wrong window",
      judul: "A window tuned for the wrong noise damages the data",
      teks: [
        (A) => <>A 3-sample moving average helps a little at night: the median error in Intel Lab falls from {A("malam.w1")} to {A("malam.w3", ".")} By day the same window raises it to {A("siang.w3", ",")} and {A("siang.tanpa")} of {A("siang.sensor")} sensors do better without an MA. Drag the window to see both.</>,
        (A) => <>A researcher who assumes 0.5 °C noise would pick a window of {A("salah.jendela")} samples. On the original data, that window leaves an error {A("salah.kali.intel")} the sensor noise in Intel Lab and {A("salah.kali.cubems")} in CU⁠-⁠BEMS. Being wrong the other way also costs: a window for 0.05 °C noise gives {A("salah.balik")} the best error when the noise is 0.5 °C.</>,
      ],
      cara: [
        () => <>The true temperature is unknown, so the error on the original data is estimated with SURE: the mean squared residual between filter input and output, corrected for the sensor noise and the filter weights.</>,
        () => <>The device noise of each sensor comes from its own night records. Night records start between 18:00 and 24:00, day records between 7:00 and 13:00.</>,
        () => <>The fare table uses one window for all sensors, because that is how a window is chosen when the noise level is only assumed. Its cells use the mean error over all sensors, so they can differ slightly from the medians in the text.</>,
      ],
      catatan: () => <>The split between night and day assumes that the device noise stays the same around the clock. If it also rises by day, a short window costs less than shown here.</>,
      tabel: ["e2_noise_asli", "e8_malam_siang", "e3b_salah_sigma"],
    },
    "tepi-sama": {
      no: "III-C",
      pendek: "Matched ends",
      judul: "With matched ends, Butterworth is slightly better on every sensor",
      teks: [
        (A) => <>Both filters get the same mirror at the record ends, and their parameters are chosen from the other sensors. Butterworth stays closer to the reference on all {A("beda.sensor.intel")} Intel Lab sensors and all {A("beda.sensor.cubems")} CU⁠-⁠BEMS sensors, at all six noise levels. The margin is small: at 0.5 °C noise the mean error is {A("rmse.bw", ",")} against {A("rmse.ma")} for the MA.</>,
      ],
      cara: [
        () => <>White noise of a known size is added to the original readings. Both filters are linear, so the expected error can be computed exactly: squared bias plus σ² times the sum of squared filter weights. No random simulation is involved.</>,
        () => <>The parameter for one sensor is chosen from the results of all other sensors, so neither filter benefits from its own test data.</>,
        () => <>The confidence interval is the wider of two bootstraps, one over sensors and one over days.</>,
      ],
      catatan: () => <>The reference is the original sensor reading. The result therefore holds for noise of 0.05 °C and above, far above the noise of the readings themselves.</>,
      tabel: ["e3_perbandingan", "e3_terbaik", "e3_bandwidth_sama"],
    },
    ujung: {
      no: "III-D",
      pendek: "Record ends",
      judul: "How the record ends are filled can reverse the winner",
      teks: [
        () => <>A filter uses data before and after each point. At the end of a record the data run out, so the filter makes up a continuation. Try it on the last 45 minutes of one Intel Lab record: the hollow dots in the grey area are those made-up values.</>,
        (A) => <>The SciPy defaults give the MA a mirror and give Butterworth an inverted mirror of 9 samples. At 0.5 °C noise, the Butterworth error at the outermost sample then becomes {A("ujung.scipy", ",")} while a plain mirror gives {A("ujung.even", ".")} The effect fades about 6–7 minutes from the end, yet it is enough to make the MA appear {A("scipy.intel")} better in Intel Lab and {A("scipy.cubems")} better in CU⁠-⁠BEMS.</>,
        (A) => <>When 30 minutes at each end are left out of the score, Butterworth is ahead again by {A("tengah.intel")} and {A("tengah.cubems", ",")} with no setting changed. The table below holds every pair of end treatments. The four pairs with the same treatment favour Butterworth. The SciPy defaults in the lower right corner are two different treatments.</>,
      ],
      cara: [
        () => <>Five treatments were tested: mirror (<i>even</i>), inverted mirror (<i>odd</i>), repeated end value (<i>replicate</i>), shrinking window (<i>shrink</i>), and the SciPy 1.18 defaults. In SciPy, <code>uniform_filter1d</code> uses <i>reflect</i> mode and <code>sosfiltfilt</code> uses <i>odd</i> with 9 samples.</>,
        () => <>With a long inverted mirror, the output of a symmetric filter at the last sample equals that sample exactly. Its error is therefore as large as the input noise.</>,
        (A) => <>The SciPy default treats the two ends differently, because the forward pass runs first: the error is {A("ujung.awal")} at the start of the record and {A("ujung.akhir")} at its end.</>,
      ],
      catatan: () => <>The shorter the record, the larger the share of its ends. The numbers on this page are for 6-hour records; the signal-length table has 1 to 3 hours.</>,
      tabel: ["e4_per_sigma", "e4_matriks_tepi", "e4_profil_ujung", "e4_panjang_sinyal"],
    },
    spektrum: {
      no: "III-E",
      pendek: "Spectral slope",
      judul: "The spectral slope explains the size of the difference",
      teks: [
        (A) => <>Room temperature changes slowly far more than it changes fast. One number says how steeply this falls off, the spectral slope β: {A("beta.intel")} in Intel Lab and {A("beta.cubems")} in CU⁠-⁠BEMS. From β alone, with nothing fitted to the results, the advantage of each filter over the MA can be predicted.</>,
        (A) => <>In Intel Lab the prediction misses by {A("tebakan.intel")} percentage points on average, and its direction is right in {A("tanda.intel")} of {A("tanda.dari")} comparisons. In CU⁠-⁠BEMS it misses by {A("tebakan.cubems")} points and is right in {A("tanda.cubems", ".")}</>,
      ],
      cara: [
        () => <>The power spectra of all records are averaged per sensor, and the slope is fitted on log-log axes for periods of 10 minutes to 2 hours.</>,
        () => <>For each noise level, β is computed again around the best cutoff frequency and entered into the minimum-error formula of each filter.</>,
        () => <>Only the middle of each record is compared, so the ends play no part.</>,
      ],
      catatan: () => <>This analysis was added after the protocol was written. In CU⁠-⁠BEMS the slope changes with frequency, so the prediction tends to overstate filters with a sharp cutoff.</>,
      tabel: ["e7_teori", "e7_spektrum"],
    },
    gcv: {
      no: "III-F",
      pendek: "Choosing a parameter",
      judul: "GCV chooses the parameter without a reference temperature",
      teks: [
        () => <>In the field there is no reference temperature for tuning a filter. GCV asks a different question instead: if one reading were hidden, how well would the filter guess it from its neighbours? Drag the smoothing strength and compare where the GCV score and the true error reach their lowest points.</>,
        (A) => <>For Butterworth, the GCV choice raises the error by {A("gcv.intel")} in Intel Lab and {A("gcv.cubems")} in CU⁠-⁠BEMS over the best choice. One setting for all sensors costs {A("satu.intel")} and {A("satu.cubems", ",")} even when the noise level is known.</>,
        (A) => <>On records with gaps, the score must count original readings only. Filled points lie on a straight line between their neighbours, so a filter that is too weak looks excellent. When filled points are counted, the cost for Butterworth in Intel Lab jumps from {A("celah.asli.intel")} to {A("celah.isian.intel", ".")} Pick the record “With gaps” above to try it.</>,
      ],
      cara: [
        () => <>The GCV score is the mean squared residual divided by (1 − tr H / n)², where H is the filter matrix. The parameter with the lowest score is used.</>,
        () => <>On records with gaps, H becomes H W, where W is the interpolation that fills the gaps, and only original readings are summed.</>,
        () => <>The table uses up to 10 records per sensor and 10 noise realizations. Bold numbers mark a cost below 10%.</>,
      ],
      catatan: () => <>GCV and SURE have not been tested under correlated noise, and SURE has not been tested on records with gaps.</>,
      tabel: ["e5_pemilihan", "e5_bercelah"],
    },
    ketahanan: {
      no: "III-G",
      pendek: "When it changes",
      judul: "When the result changes",
      teks: [
        (A) => <>Each row changes one assumption and leaves the rest alone. The advantage of a second-order Butterworth filter holds when the reference noise is subtracted, when readings are rounded, and when gaps are filled from noisy readings. Two things change it: the filter order and strongly correlated noise. With a correlation of 0.9 at 0.1 °C noise, the MA is better by {A("ar.intel")} in Intel Lab and {A("ar.cubems")} in CU⁠-⁠BEMS.</>,
      ],
      cara: [
        () => <>Correlated noise follows an AR(1) process: each noise sample carries over part of the previous one.</>,
        () => <>Rounded readings are simulated on a subset of the records, because rounding makes the input nonlinear.</>,
      ],
      catatan: () => <>The name Butterworth alone is not enough. The first order loses to the MA in CU⁠-⁠BEMS at 0.1 °C noise, and the fourth order nearly ties with the MA in Intel Lab.</>,
      tabel: ["e6_ketahanan"],
    },
  },
  batasan: {
    pendek: "Limits",
    judul: "What this study leaves open",
    butir: [
      ["Sensor accuracy", () => <>Only the jitter between readings is measured. Bias and drift do not show in these data.</>],
      ["Reference thermometer", () => <>The reference is the original sensor reading. There is no comparison with a laboratory thermometer yet.</>],
      ["Noise of low-cost sensors", () => <>Noise of 0.05 °C and above is added by the program. Real low-cost sensors may have noise of another kind.</>],
      ["Other buildings", () => <>Each dataset comes from a single building.</>],
      ["Live monitoring", () => <>Both filters use data after each point. Real-time monitoring needs causal filters and tests of its own.</>],
      ["Decimals in CU⁠-⁠BEMS", (A) => <>The file writes 25.07 as 25.7. The repair changes {A("cubems.ganti")} of {A("cubems.nilai")} values and can be wrong where temperature changes fast.</>],
    ],
  },
};
