"use client";

import { useSyncExternalStore } from "react";
import type { Dataset } from "./bahasa";

let kini: Dataset = "intel";
const pendengar = new Set<() => void>();

function ubah(d: Dataset): void {
  kini = d;
  pendengar.forEach((f) => f());
}

/** Dataset yang sedang dilihat. Satu pilihan berlaku untuk semua gambar, juga setelah pindah halaman. */
export function useDataset(): [Dataset, (d: Dataset) => void] {
  const d = useSyncExternalStore((f) => { pendengar.add(f); return () => pendengar.delete(f); }, () => kini, () => "intel" as const);
  return [d, ubah];
}
