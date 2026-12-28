/** Menyusun baris tabel hasil menjadi bentuk yang dibutuhkan tiap gambar. Semua nilainya dari data/tabel.json. */
import "server-only";
import type { PerJam } from "@/gambar/DerauJam";
import type { WaktuJendela } from "@/gambar/MalamSiang";
import type { Profil } from "@/gambar/ProfilUjung";
import type { Terdahulu } from "@/gambar/SkalaDerau";
import type { BarisAturan } from "@/gambar/TabelAturan";
import type { BarisBanding } from "@/gambar/TabelBanding";
import type { BarisKetahanan } from "@/gambar/TabelKetahanan";
import type { Tarif } from "@/gambar/TarifSalah";
import type { PanelTeori } from "@/gambar/TebakanTeori";
import type { Bahasa, Dataset } from "@/lib/bahasa";
import { baris, dariBerkas, literatur, teori } from "@/lib/tabel";

const DATASET = ["intel", "cubems"] as const;
const dua = <T,>(f: (d: Dataset) => T) => ({ intel: f("intel"), cubems: f("cubems") });
const N = (v: unknown) => v as number;

const NAMA_TERDAHULU: Record<string, { id: string; en: string; jenis: Terdahulu["jenis"] }> = {
  "Yang et al. (2022)": { id: "Yang dkk. (2022)", en: "Yang et al. (2022)", jenis: "derau" },
  "Kangethe et al. (2026)": { id: "Kangethe dkk. (2026)", en: "Kangethe et al. (2026)", jenis: "derau" },
  "Previous project": { id: "Uji awal kami", en: "Our pilot test", jenis: "derau" },
  "Sandberg & Chehreghani (2025)": { id: "Sandberg dan Haghir Chehreghani (2025)", en: "Sandberg and Haghir Chehreghani (2025)", jenis: "derau" },
  "Ji (2023)": { id: "Ji (2023)", en: "Ji (2023)", jenis: "derau" },
  "He et al. (2022)": { id: "He dkk. (2022)", en: "He et al. (2022)", jenis: "pencilan" },
  "Safaei et al. (2022)": { id: "Safaei dkk. (2022)", en: "Safaei et al. (2022)", jenis: "pencilan" },
  "Kharkovskii et al. (2020)": { id: "Kharkovskii dkk. (2020)", en: "Kharkovskii et al. (2020)", jenis: "taksiran" },
};

export const terdahulu = (bahasa: Bahasa): Terdahulu[] =>
  literatur.map((b) => ({ nama: NAMA_TERDAHULU[b.paper as string][bahasa], jenis: NAMA_TERDAHULU[b.paper as string].jenis, min: N(b.sigma_min_c), maks: N(b.sigma_maks_c) }))
    .sort((a, b) => a.min - b.min);

export const medianDerau = dua((d) => dariBerkas("ringkasan", [d, "e1", "tenang", "median"]));

export const perJam = dua((d): PerJam => baris(d, "e8_per_jam").map((b) => ({ jam: N(b.jam), median: N(b.noise_median), q1: N(b.q1), q3: N(b.q3) })));

const waktu = (d: Dataset, w: string): WaktuJendela =>
  baris(d, "e8_malam_siang", { waktu: w }).map((b) => ({ jendela: N(b.jendela_ma), galat: N(b.rmse_median), kali: N(b.rasio_median_terhadap_noise) }));
export const malamSiang = dua((d) => ({ malam: waktu(d, "malam"), siang: waktu(d, "siang"), menitPerSampel: dariBerkas("config", [d, "periode_s"]) / 60 }));

export const tarif = dua((d): Tarif => {
  const semua = baris(d, "e3b_salah_sigma", { filter: "MA" });
  const sigma = [...new Set(semua.map((b) => b.sigma_diasumsikan as number | "asli"))];
  const ambil = (a: number | "asli", b: number | "asli") => semua.find((r) => r.sigma_diasumsikan === a && r.sigma_benar === b)!;
  return { sigma, derauAsli: medianDerau[d], jendela: sigma.map((s) => N(ambil(s, s).parameter)), kali: sigma.map((a) => sigma.map((b) => N(ambil(a, b).rasio_terhadap_terbaik))) };
});

export const banding = dua((d): BarisBanding[] =>
  baris(d, "e3_perbandingan", { metode_b: "Butterworth" }).map((b) => ({
    sigma: N(b.sigma), jendela: N(baris(d, "e3_terbaik", { filter: "MA", sigma: b.sigma })[0].jendela_sampel), ma: N(b.rmse_a), bw: N(b.rmse_b),
    beda: N(b.selisih_median_persen), bawah: N(b.ci_bawah), atas: N(b.ci_atas), menang: N(b.sensor_b_lebih_baik), sensor: N(b.jumlah_sensor),
  })));

export const profil = dua((d): Profil => {
  const b = baris(d, "e4_profil_ujung");
  const k = (nama: string) => b.map((r) => N(r[nama]));
  return {
    menit: k("menit_dari_ujung"),
    ma: { even: k("MA even"), replicate: k("MA replicate"), odd: k("MA odd") },
    bw: { even: k("Butterworth even"), replicate: k("Butterworth replicate"), odd: k("Butterworth odd"), odd9: k("Butterworth odd, 9 sampel") },
  };
});

export const betaTeori = teori.beta;
export const panelTeori: PanelTeori[] = ["Butterworth orde 1", "Butterworth orde 2", "Butterworth orde 4", "Savitzky-Golay"].map((nama) => ({
  nama, kurva: teori[nama],
  titik: DATASET.flatMap((d) => baris(d, "e7_teori", { filter: nama }).map((b) => ({ dataset: d, sigma: N(b.sigma), beta: N(b.p_lokal), tebakan: N(b.prediksi_persen), terukur: N(b.terukur_persen) }))),
}));

export const sigmaAturan = [0.1, 0.5, 2];
export const aturan: BarisAturan[] = ([["Butterworth", ["GCV", "SURE", "Dari sensor lain (sigma diketahui)"]], ["MA", ["GCV", "SURE", "Dari sensor lain (sigma diketahui)", "Allan", "Sadeghi"]]] as const)
  .flatMap(([filter, daftar]) => daftar.map((a) => ({ filter, aturan: a, nilai: dua((d) => sigmaAturan.map((s) => N(baris(d, "e5_pemilihan", { filter, aturan: a, sigma: s })[0].rugi_median_persen))) })));

export const sigmaKetahanan = [0.1, 0.5];
const UJI = ["utama", "derau acuan dikurangkan", "noise hanya pada bacaan asli", "kelengkapan minimal 80%", "dibulatkan ke 0.1 °C", "dibulatkan ke 1.0 °C", "noise AR(1), phi = 0.5", "noise AR(1), phi = 0.9", "Butterworth orde 1", "Butterworth orde 4"];
export const ketahanan: BarisKetahanan[] = UJI.map((uji) => ({
  uji,
  nilai: dua((d) => sigmaKetahanan.map((s) => {
    const b = baris(d, "e6_ketahanan", { uji }).find((r) => r.sigma === s);
    return b ? { beda: N(b.selisih_median_persen), menang: N(b.sensor_b_lebih_baik), sensor: N(b.jumlah_sensor) } : null;
  })),
}));
