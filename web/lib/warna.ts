import type { CSSProperties } from "react";

/** Tangga warna satu rona, terang ke gelap. Warna teksnya dipilih supaya kontrasnya selalu di atas 4,5 banding 1. */
const LANGKAH = [
  ["-1", "var(--tinta)"], ["-2", "var(--tinta)"], ["-3", "var(--tinta)"], ["-4", "var(--tinta)"], ["", "#ffffff"], ["-6", "#ffffff"], ["-7", "#ffffff"],
] as const;

/** Warna sel untuk `nilai`: di bawah `batas[0]` putih, lalu satu langkah lebih gelap tiap kali melewati batas berikutnya. */
export function tangga(filter: "ma" | "bw", nilai: number, batas: readonly number[]): CSSProperties {
  const k = batas.filter((b) => nilai >= b).length;
  if (k === 0) return { background: "var(--kertas)", color: "var(--tinta)" };
  const [akhiran, teks] = LANGKAH[Math.min(k, LANGKAH.length) - 1];
  return { background: `var(--${filter}${akhiran})`, color: teks };
}
