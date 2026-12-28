"use client";

import { useState } from "react";
import { Bingkai } from "@/komponen/Bingkai";
import { Geser } from "@/komponen/Geser";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { useDataset } from "@/lib/dataset";
import { lintasan, linear, logaritma } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";

/** Median galat antarsensor (°C) dan perbandingannya dengan derau, tiap jendela MA. */
export type WaktuJendela = { jendela: number; galat: number; kali: number }[];
type Isi = Record<Dataset, { malam: WaktuJendela; siang: WaktuJendela; menitPerSampel: number }>;

const TEKS = {
  id: { judul: "Galat MA menurut panjang jendela", y: "Galat dibagi derau sensor, skala logaritma", malam: "Malam", siang: "Siang", tanpa: "tanpa MA", jendela: "Jendela MA", sampel: "sampel", menit: "menit", buruk: "lebih buruk daripada tanpa filter", baik: "lebih baik", kaliDerau: "kali derau sensor", x: "Jendela MA (sampel)" },
  en: { judul: "MA error by window length", y: "Error divided by sensor noise, logarithmic scale", malam: "Night", siang: "Day", tanpa: "no MA", jendela: "MA window", sampel: "samples", menit: "min", buruk: "worse than no filter", baik: "better", kaliDerau: "times the sensor noise", x: "MA window (samples)" },
};
// Keduanya galat MA, jadi keduanya merah: siang terang, malam gelap.
const WARNA = { malam: "var(--ma-7)", siang: "var(--ma)" };

export function MalamSiang({ bahasa, data }: { bahasa: Bahasa; data: Isi }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [ke, aturKe] = useState(1);
  const [pasang, lebar] = useLebar(520);
  const d = data[dataset];
  const n = d.malam.length;
  const i = Math.min(ke, n - 1);
  const tinggi = 340;
  const [kiri, kanan] = [40, lebar - 58];
  const x = linear([0, n - 1], [kiri + 13, kanan - 13]);
  const y = logaritma([0.45, 62], [tinggi - 42, 4]);
  const w = d.malam[i].jendela;
  const teksJendela = w === 1 ? t.tanpa : `${w} ${t.sampel} (${ringkas(bahasa, w * d.menitPerSampel)} ${t.menit})`;
  const tiap = lebar < 420 ? 4 : lebar < 620 ? 3 : 2;

  return (
    <Bingkai judul={t.judul} ket={t.y} kendali={<Segmen label="Dataset" tampilLabel={false} nilai={dataset} ubah={aturDataset} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />}>
      <div className={gaya.dua}>
        <div ref={pasang} className={gaya.bagan}>
          <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-label={`${t.y}. ${t.jendela} ${teksJendela}: ${t.malam} ${angka(bahasa, d.malam[i].kali, 2)}, ${t.siang} ${angka(bahasa, d.siang[i].kali, 2)}.`}>
            <rect x={kiri} y={y(62)} width={kanan - kiri} height={y(1) - y(62)} fill="var(--ma-1)" />
            <rect x={kiri} y={y(1)} width={kanan - kiri} height={y(0.45) - y(1)} fill="var(--kertas)" />
            {[0.5, 1, 2, 5, 10, 20, 50].map((v) => (
              <g key={v}>
                <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke="var(--tinta)" strokeOpacity={v === 1 ? 1 : 0.1} strokeWidth={v === 1 ? 1.5 : 1} strokeDasharray={v === 1 ? "6 4" : undefined} />
                <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}×</text>
              </g>
            ))}
            <text x={kanan - 10} y={y(1) - 9} textAnchor="end">{t.buruk}</text>
            <text x={kanan - 10} y={y(1) + 18} textAnchor="end">{t.baik}</text>
            {d.malam.map((v, k) => (k % tiap === 1 || k === 0) && (k !== 0 || tiap < 3) && <text key={k} x={x(k)} y={tinggi - 24} textAnchor="middle">{v.jendela}</text>)}
            <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.x}</text>
            <line x1={x(i)} x2={x(i)} y1={y(62)} y2={tinggi - 42} stroke="var(--tinta)" />
            {(["siang", "malam"] as const).map((k) => (
              <g key={k}>
                <path d={lintasan(d[k].map((_, q) => x(q)), d[k].map((v) => y(v.kali)))} fill="none" stroke={WARNA[k]} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={x(i)} cy={y(d[k][i].kali)} r={6.5} fill={WARNA[k]} stroke="var(--kertas)" strokeWidth={2} />
                <text x={kanan + 6} y={y(d[k][n - 1].kali)} dy="0.35em" className={gaya.tegas}>{t[k]}</text>
              </g>
            ))}
          </svg>
          <Geser label={t.jendela} nilai={i} maks={n - 1} ubah={aturKe} teksNilai={teksJendela} style={{ marginLeft: kiri, width: kanan - kiri }} />
        </div>
        <dl className={gaya.bacaan}>
          <div>
            <dt>{t.jendela}</dt>
            <dd>{w === 1 ? t.tanpa : <>{w} {t.sampel} <small>{ringkas(bahasa, w * d.menitPerSampel)} {t.menit}</small></>}</dd>
          </div>
          {(["siang", "malam"] as const).map((k) => (
            <div key={k}>
              <dt><i className={gaya.kunci} style={{ background: WARNA[k] }} />{t[k]}</dt>
              <dd>{angka(bahasa, d[k][i].galat, 4)} °C <small>{angka(bahasa, d[k][i].kali, 2)} {t.kaliDerau}</small></dd>
            </div>
          ))}
        </dl>
      </div>
    </Bingkai>
  );
}
