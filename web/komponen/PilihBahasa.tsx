"use client";

import type { Bahasa } from "@/lib/bahasa";

/** Pindah bahasa tanpa kehilangan letak di halaman. */
export function PilihBahasa({ bahasa, tujuan }: { bahasa: Bahasa; tujuan: string }) {
  const lain: Bahasa = bahasa === "id" ? "en" : "id";
  const label = bahasa === "id" ? "EN, read this page in English" : "ID, baca halaman ini dalam bahasa Indonesia";
  const tautan = (
    // Kedua bahasa memakai layout akar yang berbeda, jadi perpindahannya memuat halaman penuh.
    <a href={tujuan} hrefLang={lain} lang={lain} aria-label={label} onClick={(e) => { e.currentTarget.href = tujuan + window.location.hash; }}>
      {lain.toUpperCase()}
    </a>
  );
  const sekarang = <span aria-current="true">{bahasa.toUpperCase()}</span>;
  return <div className="bahasa">{bahasa === "id" ? <>{sekarang}{tautan}</> : <>{tautan}{sekarang}</>}</div>;
}
