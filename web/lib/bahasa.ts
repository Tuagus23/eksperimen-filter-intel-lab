export type Bahasa = "id" | "en";
export type Dataset = "intel" | "cubems";
export type Halaman = "hasil" | "hitung" | "sensor" | "metode" | "rujukan";

export const NAMA_DATASET: Record<Dataset, string> = { intel: "Intel Lab", cubems: "CU-BEMS" };

export const ALAMAT: Record<Bahasa, Record<Halaman, string>> = {
  id: { hasil: "/", hitung: "/hitung-ulang", sensor: "/sensor", metode: "/metode", rujukan: "/rujukan" },
  en: { hasil: "/en", hitung: "/en/recompute", sensor: "/en/sensors", metode: "/en/methods", rujukan: "/en/references" },
};

export const NAMA_HALAMAN: Record<Bahasa, Record<Halaman, string>> = {
  id: { hasil: "Hasil", hitung: "Hitung ulang", sensor: "Sensor", metode: "Metode", rujukan: "Rujukan" },
  en: { hasil: "Results", hitung: "Recompute", sensor: "Sensors", metode: "Methods", rujukan: "References" },
};

const LOKAL: Record<Bahasa, string> = { id: "id-ID", en: "en-US" };

/** Angka dengan jumlah desimal tetap, pemisah sesuai bahasa, dan tanda minus yang benar. */
export function angka(bahasa: Bahasa, nilai: number, desimal = 0): string {
  return new Intl.NumberFormat(LOKAL[bahasa], { minimumFractionDigits: desimal, maximumFractionDigits: desimal }).format(nilai).replace("-", "−");
}

/** Seperti `angka`, dengan tanda plus untuk nilai positif. */
export function bertanda(bahasa: Bahasa, nilai: number, desimal = 1): string {
  const teks = angka(bahasa, nilai, desimal);
  return nilai > 0 && Number(nilai.toFixed(desimal)) !== 0 ? `+${teks}` : teks;
}

/** Tingkat derau: 0,05 · 0,1 · 0,2 · 0,5 · 1 · 2, tanpa nol di belakang. */
export function ringkas(bahasa: Bahasa, nilai: number): string {
  return new Intl.NumberFormat(LOKAL[bahasa], { maximumSignificantDigits: 4 }).format(nilai).replace("-", "−");
}
