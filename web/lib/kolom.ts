import type { Bahasa } from "./bahasa";

/** Arti kolom tabel hasil dalam kalimat biasa, untuk panel "asal angka" dan daftar unduhan. */
export const ARTI_KOLOM: Record<string, Record<Bahasa, string>> = {
  tenang: { id: "Derau satu sensor, dari median varians selisih kedua di blok 20 selisih", en: "Noise of one sensor, from the median variance of second differences in blocks of 20" },
  noise_median: { id: "Median derau antarsensor pada jam itu", en: "Median noise across sensors at that hour" },
  rmse_median: { id: "Median antarsensor dari taksiran galat terhadap suhu sebenarnya (SURE)", en: "Median across sensors of the estimated error against the true temperature (SURE)" },
  selisih_median_persen: { id: "Keunggulan Butterworth terhadap MA dalam persen galat MA, median antarsensor. Negatif berarti MA lebih baik", en: "Advantage of Butterworth over the MA in percent of the MA error, median across sensors. Negative means the MA is better" },
  sensor_b_lebih_baik: { id: "Banyak sensor yang galatnya lebih kecil dengan Butterworth", en: "Number of sensors with a smaller error under Butterworth" },
  rmse_a: { id: "Galat (RMSE) Moving Average, rata-rata semua sensor", en: "Error (RMSE) of the moving average, mean over sensors" },
  rmse_b: { id: "Galat (RMSE) Butterworth, rata-rata semua sensor", en: "Error (RMSE) of Butterworth, mean over sensors" },
  rugi_median_persen: { id: "Kenaikan galat dibanding parameter terbaik, median antarsensor", en: "Increase in error over the best parameter, median across sensors" },
  parameter: { id: "Jendela MA yang terpilih, dalam sampel", en: "Selected MA window, in samples" },
  rasio_terhadap_terbaik: { id: "Galat dibagi galat pilihan terbaik untuk derau itu", en: "Error divided by the error of the best choice for that noise" },
  "Butterworth even": { id: "Galat Butterworth di sampel paling ujung, dengan cermin biasa", en: "Butterworth error at the outermost sample with plain mirroring" },
  "Butterworth odd, 9 sampel": { id: "Galat Butterworth di sampel paling ujung, dengan bawaan SciPy", en: "Butterworth error at the outermost sample with the SciPy default" },
};
