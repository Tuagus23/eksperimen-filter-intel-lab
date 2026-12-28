"use client";

import { useCallback, useState } from "react";

/** Lebar elemen dalam piksel, mengikuti perubahannya. Sebelum terukur nilainya `awal`. */
export function useLebar(awal: number): [(el: HTMLElement | null) => (() => void) | void, number] {
  const [lebar, atur] = useState(awal);
  const pasang = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const amati = new ResizeObserver(([e]) => e.contentRect.width > 0 && atur(Math.round(e.contentRect.width)));
    amati.observe(el);
    return () => amati.disconnect();
  }, []);
  return [pasang, lebar];
}
