"use client";

import { Bingkai } from "@/komponen/Bingkai";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { useDataset } from "@/lib/dataset";
import { tangga } from "@/lib/warna";
import gaya from "./Petak.module.css";

export type Tarif = { sigma: (number | "asli")[]; derauAsli: number; jendela: number[]; kali: number[][] };

const TEKS = {
  id: { judul: "Berapa kali lipat galatnya jika jendela disetel untuk derau yang salah", baris: "Jendela disetel untuk", kolom: "Derau yang sebenarnya (°C)", asli: "asli", sampel: "sampel", tanpa: "tanpa MA", tepat: "jendela yang tepat", mahal: "makin gelap, makin besar galatnya" },
  en: { judul: "How many times larger the error gets when the window is tuned for the wrong noise", baris: "Window tuned for", kolom: "Actual noise (°C)", asli: "real", sampel: "samples", tanpa: "no MA", tepat: "the right window", mahal: "darker means a larger error" },
};
const BATAS = [1.05, 1.35, 1.75, 2.5, 4, 6, 10];

export function TarifSalah({ bahasa, data }: { bahasa: Bahasa; data: Record<Dataset, Tarif> }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const d = data[dataset];
  const nama = (s: number | "asli") => (s === "asli" ? <>{t.asli} <small>{angka(bahasa, d.derauAsli, 3)}</small></> : ringkas(bahasa, s));
  return (
    <Bingkai judul={t.judul} kendali={<Segmen label="Dataset" tampilLabel={false} nilai={dataset} ubah={aturDataset} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />}
      kaki={<p className={gaya.kunci}><span><i className={gaya.tepat} />{t.tepat}</span><span><b>{[1.2, 1.5, 2, 3, 5, 8, 12].map((v) => <i key={v} style={tangga("ma", v, BATAS)} />)}</b>{t.mahal}</span></p>}>
      <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
        <table className={gaya.petak}>
          <thead>
            <tr><th scope="col" rowSpan={2}>{t.baris}</th><th scope="colgroup" colSpan={d.sigma.length}>{t.kolom}</th></tr>
            <tr>{d.sigma.map((s) => <th key={s} scope="col">{nama(s)}</th>)}</tr>
          </thead>
          <tbody>
            {d.kali.map((b, i) => (
              <tr key={i}>
                <th scope="row">{nama(d.sigma[i])} <span>{d.jendela[i] === 1 ? t.tanpa : `${d.jendela[i]} ${t.sampel}`}</span></th>
                {b.map((v, j) => <td key={j} className={i === j ? gaya.tepat : undefined} style={tangga("ma", v, BATAS)}>{angka(bahasa, v, v < 9.95 ? 1 : 0)}×</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Bingkai>
  );
}
