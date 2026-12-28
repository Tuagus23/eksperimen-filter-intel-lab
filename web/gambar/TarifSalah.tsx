"use client";

import { useState } from "react";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import gaya from "./TarifSalah.module.css";
import bagan from "./Bagan.module.css";

export type Tarif = { sigma: (number | "asli")[]; derauAsli: number; jendela: number[]; kali: number[][] };

const TEKS = {
  id: { judul: "Berapa kali lipat galatnya jika jendela disetel untuk derau yang salah", baris: "Jendela disetel untuk", kolom: "Derau yang sebenarnya (°C)", asli: "asli", sampel: "sampel", tanpa: "tanpa MA" },
  en: { judul: "How many times larger the error gets when the window is tuned for the wrong noise", baris: "Window tuned for", kolom: "Actual noise (°C)", asli: "real", sampel: "samples", tanpa: "no MA" },
};

// Satu warna dari terang ke gelap: 1x putih, makin mahal makin gelap.
const TANGGA: [number, string, string][] = [
  [1.05, "#ffffff", "#17140b"], [1.35, "#fff7d6", "#17140b"], [2, "#ffeb9c", "#17140b"], [3, "#ffce00", "#17140b"], [5, "#dba400", "#17140b"], [9, "#8f6700", "#ffffff"], [Infinity, "#4a3500", "#ffffff"],
];

export function TarifSalah({ bahasa, data }: { bahasa: Bahasa; data: Record<Dataset, Tarif> }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useState<Dataset>("intel");
  const d = data[dataset];
  const nama = (s: number | "asli") => (s === "asli" ? <>{t.asli} <small>{angka(bahasa, d.derauAsli, 3)}</small></> : ringkas(bahasa, s));
  return (
    <div>
      <div className={bagan.kendali}>
        <Segmen label="Dataset" nilai={dataset} ubah={aturDataset} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
      </div>
      <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
        <table className={gaya.tarif}>
          <caption>{t.judul}</caption>
          <thead>
            <tr><th scope="col" rowSpan={2}>{t.baris}</th><th scope="colgroup" colSpan={d.sigma.length}>{t.kolom}</th></tr>
            <tr>{d.sigma.map((s) => <th key={s} scope="col">{nama(s)}</th>)}</tr>
          </thead>
          <tbody>
            {d.kali.map((b, i) => (
              <tr key={i}>
                <th scope="row">{nama(d.sigma[i])} <span>{d.jendela[i] === 1 ? t.tanpa : `${d.jendela[i]} ${t.sampel}`}</span></th>
                {b.map((v, j) => {
                  const [, latar, tinta] = TANGGA.find(([batas]) => v < batas)!;
                  return <td key={j} style={{ background: latar, color: tinta }}>{angka(bahasa, v, v < 9.95 ? 1 : 0)}×</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
