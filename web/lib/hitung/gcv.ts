/** Pemilihan parameter pada satu rekaman: skor GCV yang tidak melihat acuan, dan galat sebenarnya sebagai pembanding. */

import { buatFilter, type NamaFilter, type TepiBW, type TepiMA } from "./filter.ts";

/** Derau putih baku yang selalu sama untuk benih yang sama (mulberry32 + Box-Muller). */
export function derauBaku(n: number, benih: number): Float64Array {
  let a = benih >>> 0;
  const acak = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const e = new Float64Array(n);
  for (let i = 0; i < n; i++) e[i] = Math.sqrt(-2 * Math.log(1 - acak())) * Math.cos(2 * Math.PI * acak());
  return e;
}

export type TitikGcv = { asli: number; semua: number; galat: number };

/**
 * Skor tiap parameter. "asli" menghitung bacaan asli saja, "semua" ikut menghitung titik isian.
 * `jejak` = tr(H W) / N dan tr(H) / n dari skrip/siapkan_data.py, tetap untuk satu rekaman.
 */
export function kurvaGcv(
  nama: NamaFilter, tepi: TepiMA | TepiBW, parameter: number[], y: Float64Array, acuan: Float64Array, ada: Uint8Array, jejak: { asli: number[]; semua: number[] },
): TitikGcv[] {
  const n = y.length;
  const banyak = ada.reduce((a, v) => a + v, 0);
  const halus = new Float64Array(n);
  return parameter.map((p, i) => {
    buatFilter(nama, n, p, tepi)(y, halus);
    let sisaAsli = 0;
    let sisaSemua = 0;
    let galat = 0;
    for (let t = 0; t < n; t++) {
      const s = (y[t] - halus[t]) ** 2;
      sisaSemua += s;
      if (ada[t]) {
        sisaAsli += s;
        galat += (halus[t] - acuan[t]) ** 2;
      }
    }
    return { asli: sisaAsli / banyak / (1 - jejak.asli[i]) ** 2, semua: sisaSemua / n / (1 - jejak.semua[i]) ** 2, galat: Math.sqrt(galat / banyak) };
  });
}

export function letakTerkecil(v: number[]): number {
  return v.reduce((a, x, i) => (x < v[a] ? i : a), 0);
}
