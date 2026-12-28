import "server-only";
import isi from "@/data/tabel.json";
import type { Dataset } from "./bahasa";

export type Sel = string | number | boolean | null;
export type Baris = Record<string, Sel>;

const TABEL = isi as unknown as { ringkasan: unknown; config: unknown; literatur: Baris[]; teori: Record<string, number[]> } & Record<Dataset, Record<string, Baris[]>>;

export const literatur = TABEL.literatur;
export const teori = TABEL.teori;

/** Baris satu tabel `hasil/<dataset>/<nama>.csv`, disaring menurut kolom. Gagal saat build jika tidak ada yang cocok. */
export function baris(dataset: Dataset, nama: string, saring: Baris = {}): Baris[] {
  const semua = TABEL[dataset][nama];
  if (!semua) throw new Error(`Tabel ${dataset}/${nama} tidak ada`);
  const hasil = semua.filter((b) => Object.entries(saring).every(([k, v]) => b[k] === v));
  if (hasil.length === 0) throw new Error(`Tidak ada baris ${JSON.stringify(saring)} di ${dataset}/${nama}`);
  return hasil;
}

/** Nilai di dalam ringkasan.json atau config.json menurut jalurnya, misalnya ["intel", "e8", "malam", "jumlah_sensor"]. */
export function dariBerkas(berkas: "ringkasan" | "config", jalur: string[]): number {
  let v: unknown = TABEL[berkas];
  for (const k of jalur) v = (v as Record<string, unknown> | undefined)?.[k];
  if (typeof v !== "number") throw new Error(`${jalur.join(".")} tidak ada di ${berkas}.json`);
  return v;
}
