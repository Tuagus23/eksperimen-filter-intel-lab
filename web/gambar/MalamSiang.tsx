"use client";

import { useState } from "react";
import { Geser } from "@/komponen/Geser";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { lintasan, linear, logaritma } from "@/lib/skala";
import { useDataset } from "@/lib/dataset";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";
import khusus from "./MalamSiang.module.css";

/** Median galat antarsensor (°C) dan perbandingannya dengan derau, tiap jendela MA. */
export type WaktuJendela = { jendela: number; galat: number; kali: number }[];
type Isi = Record<Dataset, { malam: WaktuJendela; siang: WaktuJendela; menitPerSampel: number }>;

const TEKS = {
  id: { malam: "Malam", siang: "Siang", y: "Galat dibagi derau sensor (skala logaritma)", tanpa: "tanpa MA", jendela: "Jendela MA", sampel: "sampel", menit: "menit", batas: "tanpa filter", kaliDerau: "kali derau sensor", x: "Jendela MA (sampel)" },
  en: { malam: "Night", siang: "Day", y: "Error divided by sensor noise (logarithmic scale)", tanpa: "no MA", jendela: "MA window", sampel: "samples", menit: "min", batas: "no filter", kaliDerau: "times the sensor noise", x: "MA window (samples)" },
};
const WARNA = { malam: "var(--tinta)", siang: "#a87400" };

export function MalamSiang({ bahasa, data }: { bahasa: Bahasa; data: Isi }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [ke, aturKe] = useState(1);
  const [pasang, lebar] = useLebar(640);
  const d = data[dataset];
  const n = d.malam.length;
  const i = Math.min(ke, n - 1);
  const tinggi = 330;
  const [kiri, kanan] = [46, lebar - 12];
  const x = linear([0, n - 1], [kiri + 13, kanan - 13]);
  const y = logaritma([0.45, 60], [tinggi - 40, 30]);
  const w = d.malam[i].jendela;
  const teksJendela = w === 1 ? t.tanpa : `${w} ${t.sampel} (${ringkas(bahasa, w * d.menitPerSampel)} ${t.menit})`;

  return (
    <div>
      <div className={gaya.kendali}>
        <Segmen label="Dataset" nilai={dataset} ubah={aturDataset} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
      </div>
      <div className={khusus.isi}>
        <div ref={pasang} className={gaya.bagan}>
          <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-label={`${t.y}. ${t.jendela} ${teksJendela}: ${t.malam} ${angka(bahasa, d.malam[i].kali, 2)}, ${t.siang} ${angka(bahasa, d.siang[i].kali, 2)}.`}>
            <text x={0} y={12}>{t.y}</text>
            {[0.5, 1, 2, 5, 10, 20, 50].map((v) => (
              <g key={v}>
                {v !== 1 && <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke="var(--garis)" />}
                <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}×</text>
              </g>
            ))}
            <line x1={kiri} x2={kanan} y1={y(1)} y2={y(1)} stroke="var(--tinta-2)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={kanan} y={y(1) + 17} textAnchor="end">{t.batas}</text>
            {d.malam.map((v, k) => (k % (lebar < 560 ? 4 : 2) === 1 || k === 0) && <text key={k} x={x(k)} y={tinggi - 20} textAnchor="middle">{k === 0 ? "1" : v.jendela}</text>)}
            <text x={(kiri + kanan) / 2} y={tinggi - 2} textAnchor="middle">{t.x}</text>
            <line x1={x(i)} x2={x(i)} y1={26} y2={tinggi - 38} stroke="var(--tinta)" />
            {(["siang", "malam"] as const).map((k) => (
              <g key={k}>
                <path d={lintasan(d[k].map((_, q) => x(q)), d[k].map((v) => y(v.kali)))} fill="none" stroke={WARNA[k]} strokeWidth={2.5} strokeLinejoin="round" />
                <circle cx={x(i)} cy={y(d[k][i].kali)} r={6} fill={WARNA[k]} stroke="var(--kertas)" strokeWidth={2} />
                <text x={x(Math.round(n * 0.62))} y={y(d[k][Math.round(n * 0.62)].kali) + (k === "siang" ? -14 : 24)} textAnchor={k === "siang" ? "end" : "start"} className={gaya.tegas}>{t[k]}</text>
              </g>
            ))}
          </svg>
          <Geser label={t.jendela} nilai={i} maks={n - 1} ubah={aturKe} teksNilai={teksJendela} style={{ marginLeft: kiri, width: kanan - kiri }} />
        </div>
        <dl className={gaya.bacaan}>
          <dt>{t.jendela}</dt>
          <dd>{w === 1 ? t.tanpa : <>{w} <small>{t.sampel}, {ringkas(bahasa, w * d.menitPerSampel)} {t.menit}</small></>}</dd>
          {(["malam", "siang"] as const).map((k) => (
            <div key={k} className={khusus.nilai}>
              <dt><i style={{ background: WARNA[k] }} />{t[k]}</dt>
              <dd className="angka-sama">{angka(bahasa, d[k][i].galat, 4)} °C <small>{angka(bahasa, d[k][i].kali, 2)} {t.kaliDerau}</small></dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
