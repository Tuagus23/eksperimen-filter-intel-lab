import isi from "@/data/contoh.json";
import type { Dataset } from "./bahasa";
import { isiCelah } from "./hitung/rekaman.ts";

export type Contoh = {
  dataset: Dataset; jenis: "siang" | "malam" | "berlubang"; sensor: string; mulai_s: number; periode_s: number; n: number;
  /** Bacaan asli; celah diisi garis lurus. */
  acuan: Float64Array;
  ada: Uint8Array;
  jejak: Record<"ma" | "bw", { asli: number[]; semua: number[] }>;
};

export const CONTOH: Contoh[] = isi.map((c) => {
  const acuan = Float64Array.from(c.q, (q) => (q === null ? NaN : c.awal + c.langkah * q));
  const ada = Uint8Array.from(c.q, (q) => (q === null ? 0 : 1));
  isiCelah(acuan, ada, acuan.length);
  return { ...c, dataset: c.dataset as Dataset, jenis: c.jenis as Contoh["jenis"], n: acuan.length, acuan, ada };
});

/** Bacaan berderau: derau hanya pada bacaan asli, lalu celahnya diisi dari bacaan yang sudah berderau. */
export function berderau(c: Contoh, derau: Float64Array, sigma: number): Float64Array {
  const y = c.acuan.map((v, i) => v + sigma * derau[i]);
  isiCelah(y, c.ada, c.n);
  return y;
}
