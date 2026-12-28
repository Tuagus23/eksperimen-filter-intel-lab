/**
 * Daftar semua angka yang disebut dalam teks. Tiap angka menunjuk ke tabel asalnya, jadi nilainya diambil saat build
 * dan pembaca bisa melihat dari baris dan kolom mana ia berasal.
 */
import "server-only";
import { angka, type Bahasa, type Dataset } from "./bahasa";
import { baris, dariBerkas, type Baris } from "./tabel";

type Olah = "median" | "min" | "maks" | "rentang" | "jumlah";
type Satuan = "c" | "persen" | "kali" | "poin" | "";
type Asal =
  | { d: Dataset; t: string; s?: Baris; k: string; olah?: Olah }
  | { berkas: "ringkasan" | "config"; jalur: string[] };
type Butir = Asal & { desimal: number; satuan?: Satuan; mutlak?: boolean };

const r = (jalur: string, desimal: number, satuan: Satuan = "", mutlak = false): Butir => ({ berkas: "ringkasan", jalur: jalur.split("/"), desimal, satuan, mutlak });
const dua = <K extends string>(nama: K, buat: (d: Dataset) => Butir) =>
  ({ [`${nama}.intel`]: buat("intel"), [`${nama}.cubems`]: buat("cubems") }) as Record<`${K}.${Dataset}`, Butir>;

const BAWAAN = "bawaan SciPy";
const LAIN = "Dari sensor lain (sigma diketahui)";

export const ANGKA = {
  // 4.1 derau
  ...dua("derau", (d) => ({ d, t: "e1_noise_per_sensor", k: "tenang", olah: "median", desimal: 4, satuan: "c" })),
  ...dua("derau.rentang", (d) => ({ d, t: "e1_noise_per_sensor", k: "tenang", olah: "rentang", desimal: 4, satuan: "c" })),
  ...dua("derau.sensor", (d) => ({ d, t: "e1_noise_per_sensor", k: "tenang", olah: "jumlah", desimal: 0 })),
  ...dua("langkah", (d) => ({ berkas: "config", jalur: [d, "langkah_adc_c"], desimal: d === "intel" ? 4 : 2, satuan: "c" })),
  "jam.malam": { d: "intel", t: "e8_per_jam", s: { jam: 23 }, k: "noise_median", desimal: 4, satuan: "c" },
  "jam.siang": { d: "intel", t: "e8_per_jam", s: { jam: 14 }, k: "noise_median", desimal: 4, satuan: "c" },
  "hari.kerja": r("intel/e8/jam_kerja/hari_kerja", 3, "c"),
  "hari.libur": r("intel/e8/jam_kerja/akhir_pekan", 3, "c"),
  "kalibrasi": { d: "intel", t: "e1_kalibrasi", s: { sigma_benar: 0.01 }, k: "tenang", desimal: 4, satuan: "c" },
  "kalibrasi.nol": { d: "cubems", t: "e1_kalibrasi", s: { sigma_benar: 0 }, k: "tenang", desimal: 4, satuan: "c" },
  // 4.2 jendela pada data asli
  "malam.w1": { d: "intel", t: "e8_malam_siang", s: { waktu: "malam", jendela_ma: 1 }, k: "rmse_median", desimal: 4, satuan: "c" },
  "malam.w3": { d: "intel", t: "e8_malam_siang", s: { waktu: "malam", jendela_ma: 3 }, k: "rmse_median", desimal: 4, satuan: "c" },
  "siang.w3": { d: "intel", t: "e8_malam_siang", s: { waktu: "siang", jendela_ma: 3 }, k: "rmse_median", desimal: 4, satuan: "c" },
  "siang.tanpa": r("intel/e8/siang/sensor_tanpa_ma_terbaik", 0),
  "siang.sensor": r("intel/e8/siang/jumlah_sensor", 0),
  "malam.tanpa": r("intel/e8/malam/sensor_tanpa_ma_terbaik", 0),
  "malam.sensor": r("intel/e8/malam/jumlah_sensor", 0),
  ...dua("salah.kali", (d) => r(`${d}/e3b/MA/rasio_sigma_lama_pada_noise_asli`, 1, "kali")),
  "salah.jendela": { d: "intel", t: "e3b_salah_sigma", s: { filter: "MA", sigma_diasumsikan: 0.5, sigma_benar: "asli" }, k: "parameter", desimal: 0 },
  "salah.balik": { d: "intel", t: "e3b_salah_sigma", s: { filter: "MA", sigma_diasumsikan: 0.05, sigma_benar: 0.5 }, k: "rasio_terhadap_terbaik", desimal: 1, satuan: "kali" },
  // 4.3 tepi sama
  ...dua("beda.rentang", (d) => ({ d, t: "e4_per_sigma", s: { kebijakan: "keduanya even" }, k: "selisih_median_persen", olah: "rentang", desimal: 1, satuan: "persen" })),
  ...dua("beda.05", (d) => ({ d, t: "e4_per_sigma", s: { kebijakan: "keduanya even", sigma: 0.5 }, k: "selisih_median_persen", desimal: 1, satuan: "persen" })),
  ...dua("beda.sensor", (d) => ({ d, t: "e4_per_sigma", s: { kebijakan: "keduanya even" }, k: "sensor_b_lebih_baik", olah: "min", desimal: 0 })),
  "rmse.ma": { d: "intel", t: "e3_perbandingan", s: { sigma: 0.5, metode_b: "Butterworth" }, k: "rmse_a", desimal: 3, satuan: "c" },
  "rmse.bw": { d: "intel", t: "e3_perbandingan", s: { sigma: 0.5, metode_b: "Butterworth" }, k: "rmse_b", desimal: 3, satuan: "c" },
  // 4.4 kebijakan tepi
  ...dua("scipy", (d) => ({ d, t: "e4_per_sigma", s: { kebijakan: BAWAAN, sigma: 0.5 }, k: "selisih_median_persen", desimal: 1, satuan: "persen", mutlak: true })),
  ...dua("tengah", (d) => r(`${d}/e4/bawaan_scipy_tanpa_ujung/selisih_median_persen`, 1, "persen")),
  "ujung.scipy": { d: "intel", t: "e4_profil_ujung", s: { menit_dari_ujung: 0 }, k: "Butterworth odd, 9 sampel", desimal: 2, satuan: "c" },
  "ujung.even": { d: "intel", t: "e4_profil_ujung", s: { menit_dari_ujung: 0 }, k: "Butterworth even", desimal: 2, satuan: "c" },
  "ujung.awal": r("intel/e4/sampel_pertama_dan_terakhir/bawaan_scipy/awal", 2, "c"),
  "ujung.akhir": r("intel/e4/sampel_pertama_dan_terakhir/bawaan_scipy/akhir", 2, "c"),
  // 4.5 spektrum
  ...dua("beta", (d) => r(`${d}/e7/p_spektrum/median`, 1)),
  ...dua("tebakan", (d) => r(`${d}/e7/galat_mutlak_rata2_poin_persen`, 1, "poin")),
  ...dua("tanda", (d) => r(`${d}/e7/tanda_sama`, 0)),
  "tanda.dari": r("intel/e7/jumlah_perbandingan", 0),
  // 4.6 GCV
  ...dua("gcv", (d) => ({ d, t: "e5_pemilihan", s: { filter: "Butterworth", aturan: "GCV" }, k: "rugi_median_persen", olah: "rentang", desimal: 1, satuan: "persen" })),
  ...dua("satu", (d) => ({ d, t: "e5_pemilihan", s: { filter: "Butterworth", aturan: LAIN }, k: "rugi_median_persen", olah: "rentang", desimal: 0, satuan: "persen" })),
  ...dua("celah.asli", (d) => ({ d, t: "e5_bercelah", s: { filter: "Butterworth", aturan: "GCV" }, k: "rugi_median_persen", olah: "rentang", desimal: 1, satuan: "persen" })),
  ...dua("celah.isian", (d) => ({ d, t: "e5_bercelah", s: { filter: "Butterworth", aturan: "GCV, celah dianggap data" }, k: "rugi_median_persen", olah: "rentang", desimal: d === "intel" ? 0 : 1, satuan: "persen" })),
  // 4.7 ketahanan
  ...dua("ar", (d) => ({ d, t: "e6_ketahanan", s: { uji: "noise AR(1), phi = 0.9", sigma: 0.1 }, k: "selisih_median_persen", desimal: 1, satuan: "persen", mutlak: true })),
  // hipotesis
  "lama": r("intel/e4/pipeline_lama/selisih_median_persen", 1, "persen", true),
  "sama.kecil": r("intel/e4/sama/even/selisih_median_persen", 1, "persen"),
  "sama.besar": r("intel/e4/sama/odd/selisih_median_persen", 1, "persen"),
  "jendela.kecil": r("intel/e2/tenang/sensor_jendela_paling_besar_3", 0),
  "sure.ma": { d: "intel", t: "e5_pemilihan", s: { filter: "MA", aturan: "SURE", sigma: 0.2 }, k: "rugi_median_persen", desimal: 1, satuan: "persen" },
  "sure.bw": { d: "intel", t: "e5_pemilihan", s: { filter: "Butterworth", aturan: "SURE", sigma: 0.5 }, k: "rugi_median_persen", desimal: 1, satuan: "persen" },
  // data
  "baris.terbaca": r("intel/penyaringan/baris_terbaca", 0),
  "baris.jenuh": r("intel/penyaringan/baris_jenuh", 0),
  "baris.sah": r("intel/penyaringan/baris_sah", 0),
  "epoch": r("intel/periode_epoch/detik_per_epoch_median", 2),
  "epoch.sesi": r("intel/periode_epoch/jumlah_sesi", 0),
  "cubems.nilai": r("cubems/perbaikan_desimal/jumlah_nilai", 0),
  "cubems.ganti": r("cubems/perbaikan_desimal/nilai_diperbaiki", 0),
  ...dua("rekaman", (d) => r(`${d}/jumlah_jendela`, 0)),
  ...dua("rekaman.sensor", (d) => r(`${d}/jumlah_sensor`, 0)),
} satisfies Record<string, Butir>;

export type Kunci = keyof typeof ANGKA;

/** Asal angka dalam bentuk yang bisa ditampilkan ke pembaca. */
export type Jejak = { berkas: string; saring: [string, string][]; kolom: string; olah?: Olah; penuh: string; banyak?: number };

const SATUAN: Record<Satuan, string> = { c: "\u202f°C", persen: "%", kali: "×", poin: "", "": "" };

export function bacaAngka(kunci: Kunci, bahasa: Bahasa): { teks: string; jejak: Jejak } {
  const b: Butir = ANGKA[kunci];
  const utuh = (v: number) => new Intl.NumberFormat(bahasa === "id" ? "id-ID" : "en-US", { maximumSignificantDigits: 8 }).format(v).replace("-", "−");
  const rapi = (v: number) => angka(bahasa, b.mutlak ? Math.abs(v) : v, b.desimal);
  const satuan = SATUAN[b.satuan ?? ""];
  if ("berkas" in b) {
    const v = dariBerkas(b.berkas, b.jalur);
    return { teks: rapi(v) + satuan, jejak: { berkas: `${b.berkas}.json`, saring: [], kolom: b.jalur.join(" → "), penuh: utuh(v) } };
  }
  const nilai = baris(b.d, b.t, b.s).map((x) => {
    const v = x[b.k];
    if (typeof v !== "number") throw new Error(`${b.d}/${b.t}: kolom ${b.k} bukan angka`);
    return v;
  });
  if (!b.olah && nilai.length !== 1) throw new Error(`${kunci}: ${nilai.length} baris, seharusnya satu`);
  const urut = [...nilai].sort((x, y) => x - y);
  const t = urut.length >> 1;
  const jejak: Jejak = {
    berkas: `${b.d}/${b.t}.csv`, saring: Object.entries(b.s ?? {}).map(([k, v]) => [k, typeof v === "number" ? utuh(v) : String(v)]),
    kolom: b.k, olah: b.olah, banyak: nilai.length, penuh: "",
  };
  if (b.olah === "rentang") {
    const [a, z] = [urut[0], urut[urut.length - 1]];
    return { teks: `${rapi(a)}–${rapi(z)}${satuan}`, jejak: { ...jejak, penuh: `${utuh(a)} – ${utuh(z)}` } };
  }
  const v = b.olah === "median" ? (urut.length % 2 ? urut[t] : (urut[t - 1] + urut[t]) / 2)
    : b.olah === "min" ? urut[0] : b.olah === "maks" ? urut[urut.length - 1] : b.olah === "jumlah" ? nilai.length : nilai[0];
  return { teks: rapi(v) + satuan, jejak: { ...jejak, penuh: utuh(v) } };
}
