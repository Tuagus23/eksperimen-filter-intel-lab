"use client";

import { useState } from "react";
import data from "@/data/sensor.json";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa } from "@/lib/bahasa";
import { useDataset } from "@/lib/dataset";
import bagan from "./Bagan.module.css";
import gaya from "./MatriksTepi.module.css";

const MA = ["even", "odd", "replicate", "shrink", "reflect"] as const;
const BW = ["even", "odd", "replicate", "shrink", "odd9"] as const;
type Tepi = Record<string, number[][]>;

const TEKS = {
  id: {
    judul: "Keunggulan Butterworth (%) untuk tiap pasangan perlakuan ujung", derau: "Derau tambahan (°C)", untukMA: "Ujung untuk MA", untukBW: "Ujung untuk Butterworth",
    even: "cermin", odd: "cermin terbalik", replicate: "ujung diulang", shrink: "mengecil", reflect: "bawaan SciPy (cermin)", odd9: "bawaan SciPy (terbalik)",
    petunjuk: "Tekan satu sel untuk membacanya.", bw: "Butterworth lebih baik", ma: "MA lebih baik", dari: "dari", sensor: "sensor memihak Butterworth", sama: "perlakuan sama",
  },
  en: {
    judul: "Advantage of Butterworth (%) for each pair of end treatments", derau: "Added noise (°C)", untukMA: "Ends for the MA", untukBW: "Ends for Butterworth",
    even: "mirror", odd: "inverted mirror", replicate: "repeated end", shrink: "shrink", reflect: "SciPy default (mirror)", odd9: "SciPy default (inverted)",
    petunjuk: "Press a cell to read it.", bw: "Butterworth better", ma: "MA better", dari: "of", sensor: "sensors favour Butterworth", sama: "same treatment",
  },
};

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const t = s.length >> 1;
  return s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2;
};

// Dua warna dengan tengah netral; makin jauh dari nol makin pekat. Porsinya dipilih supaya angkanya selalu terbaca.
const TANGGA: [batas: number, porsi: number][] = [[1, 7], [2.5, 16], [5, 28], [8, 42], [14, 88], [Infinity, 98]];

function warna(v: number): { background: string; color: string } {
  const porsi = TANGGA.find(([batas]) => Math.abs(v) < batas)![1];
  return { background: `color-mix(in oklab, ${v >= 0 ? "var(--bw)" : "var(--ma)"} ${porsi}%, #ffffff)`, color: porsi > 50 ? "#ffffff" : "var(--tinta)" };
}

export function MatriksTepi({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [ke, aturKe] = useState(3);
  const [sel, aturSel] = useState<[number, number]>([4, 4]);
  const d = data[dataset] as unknown as { sensor: string[]; sigma: number[]; ma: Tepi; bw: Tepi };
  const nilai = MA.map((a) => BW.map((b) => {
    const beda = d.ma[a][ke].map((v, i) => (100 * (v - d.bw[b][ke][i])) / v);
    return { tengah: median(beda), menang: beda.filter((v) => v > 0).length };
  }));
  const [a, b] = sel;
  const s = nilai[a][b];

  return (
    <div>
      <div className={bagan.kendali}>
        <Segmen label={t.derau} nilai={String(ke)} ubah={(v) => aturKe(Number(v))} pilihan={d.sigma.map((v, i) => ({ nilai: String(i), teks: ringkas(bahasa, v) }))} />
        <Segmen label="Dataset" nilai={dataset} ubah={aturDataset} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
      </div>
      <div className={gaya.isi}>
        <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
          <table className={gaya.matriks}>
            <caption>{t.judul}</caption>
            <thead>
              <tr><th scope="col" rowSpan={2} className={gaya.pojok}>{t.untukMA}</th><th scope="colgroup" colSpan={BW.length}>{t.untukBW}</th></tr>
              <tr>{BW.map((k) => <th key={k} scope="col">{t[k]}</th>)}</tr>
            </thead>
            <tbody>
              {MA.map((k, i) => (
                <tr key={k}>
                  <th scope="row">{t[k]}</th>
                  {BW.map((q, j) => {
                    const v = nilai[i][j].tengah;
                    return (
                      <td key={q}>
                        <button type="button" className={gaya.sel} style={warna(v)} aria-pressed={a === i && b === j} onClick={() => aturSel([i, j])}
                          aria-label={`MA ${t[k]}, Butterworth ${t[q]}: ${v >= 0 ? t.bw : t.ma} ${angka(bahasa, Math.abs(v), 1)}%`}>
                          {v > 0 ? "+" : ""}{angka(bahasa, v, 1)}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={gaya.bacaan} aria-live="polite">
          <p>MA: <strong>{t[MA[a]]}</strong><br />Butterworth: <strong>{t[BW[b]]}</strong></p>
          <p className={gaya.besar}>{angka(bahasa, Math.abs(s.tengah), 1)}%</p>
          <p><i style={{ background: s.tengah >= 0 ? "var(--bw)" : "var(--ma)" }} />{s.tengah >= 0 ? t.bw : t.ma}</p>
          <p>{s.menang} {t.dari} {d.sensor.length} {t.sensor}</p>
          <p className={gaya.petunjuk}>{t.petunjuk}</p>
        </div>
      </div>
    </div>
  );
}
