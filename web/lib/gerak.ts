"use client";

import { animate } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { spring, useShouldReduceMotion, useTempoTransition } from "@animate-ui/react/utils/motion";

/**
 * Menggerakkan sederet angka (letak titik di bagan) dari keadaan terakhir ke `tujuan`, lalu memanggil `gambar` tiap bingkai.
 * Pegasnya tidak melewati tujuan, jadi bagan tidak pernah menampilkan nilai yang salah. `kunci` yang berubah = langsung lompat.
 */
export function useDeretGerak(tujuan: number[], gambar: (v: number[]) => void, kunci: string): void {
  const diam = useShouldReduceMotion();
  const pegas = useTempoTransition(spring.progress);
  const kini = useRef<{ v: number[]; kunci: string } | null>(null);
  const lukis = useRef(gambar);

  useLayoutEffect(() => {
    lukis.current = gambar;
  });

  useLayoutEffect(() => {
    const atur = (v: number[]) => {
      kini.current = { v, kunci };
      lukis.current(v);
    };
    const lama = kini.current;
    if (diam || !lama || lama.kunci !== kunci || lama.v.length !== tujuan.length) {
      atur(tujuan);
      return;
    }
    const dari = lama.v;
    const main = animate(0, 1, { ...pegas, onUpdate: (p) => atur(tujuan.map((v, i) => dari[i] + (v - dari[i]) * p)), onComplete: () => atur(tujuan) });
    return () => main.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tujuan, kunci, diam]);
}
