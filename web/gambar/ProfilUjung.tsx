"use client";

import { useState } from "react";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { lintasan, linear } from "@/lib/skala";
import { useDataset } from "@/lib/dataset";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";

type Kebijakan = "odd" | "odd9" | "replicate" | "even";
export type Profil = { menit: number[] } & Record<"ma" | "bw", Partial<Record<Kebijakan, number[]>>>;

const TEKS = {
  id: { filter: "Filter", y: "Galat Butterworth (RMSE, °C) pada derau 0,5 °C", x: "Menit dari ujung rekaman", odd: "cermin terbalik panjang", odd9: "bawaan SciPy", replicate: "nilai ujung diulang", even: "cermin", masukan: "derau masukan 0,5 °C", menit: "menit dari ujung" },
  en: { filter: "Filter", y: "Butterworth error (RMSE, °C) at 0.5 °C noise", x: "Minutes from the end of the record", odd: "long inverted mirror", odd9: "SciPy default", replicate: "repeated last value", even: "mirror", masukan: "input noise 0.5 °C", menit: "min from the end" },
};
const TEBAL: Record<Kebijakan, [string, number, string?]> = { odd: ["var(--garis-tegas)", 2, "7 4"], odd9: ["var(--bw)", 3.5], replicate: ["var(--garis-tegas)", 2], even: ["var(--tinta)", 3] };

export function ProfilUjung({ bahasa, data }: { bahasa: Bahasa; data: Record<Dataset, Profil> }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [pasang, lebar] = useLebar(700);
  const [ke, aturKe] = useState<number | null>(null);
  const d = data[dataset];
  const deret = d.bw;
  const urutan = (["odd", "odd9", "replicate", "even"] as const).filter((k) => deret[k]);
  const tinggi = 320;
  const [kiri, kanan] = [44, lebar - 8];
  const x = linear([0, 20], [kiri + 8, kanan]);
  const y = linear([0, 0.55], [tinggi - 44, 22]);
  const banyak = d.menit.filter((v) => v <= 20).length;
  const tunjuk = (e: React.PointerEvent<SVGSVGElement>) => {
    const m = x.balik(e.clientX - e.currentTarget.getBoundingClientRect().left);
    aturKe(Math.min(banyak - 1, Math.max(0, Math.round(m / (d.menit[1] - d.menit[0])))));
  };
  return (
    <div>
      <div className={gaya.kendali}>
        <Segmen label="Dataset" nilai={dataset} ubah={(v) => { aturDataset(v); aturKe(null); }} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
      </div>
      <div ref={pasang} className={gaya.bagan}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerMove={tunjuk} onPointerDown={tunjuk} onPointerLeave={() => aturKe(null)}
          aria-label={`${t.y}. ${urutan.map((k) => `${t[k]}: ${angka(bahasa, deret[k]![0], 2)}`).join("; ")}.`}>
          <text x={0} y={10}>{t.y}</text>
          {[0, 0.1, 0.2, 0.3, 0.4].map((v) => (
            <g key={v}><line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke="var(--garis)" /><text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}</text></g>
          ))}
          <line x1={kiri} x2={kanan} y1={y(0.5)} y2={y(0.5)} stroke="var(--tinta-2)" strokeWidth={1.5} strokeDasharray="6 4" />
          <text x={kiri - 8} y={y(0.5)} dy="0.35em" textAnchor="end">{ringkas(bahasa, 0.5)}</text>
          <text x={kanan} y={y(0.5) - 7} textAnchor="end">{t.masukan}</text>
          {[0, 5, 10, 15, 20].map((v) => <text key={v} x={x(v)} y={tinggi - 24} textAnchor={v === 20 ? "end" : "middle"}>{v}</text>)}
          <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.x}</text>
          {urutan.map((k) => {
            const [warna, tebal, putus] = TEBAL[k];
            return <path key={k} d={lintasan(d.menit.slice(0, banyak).map(x), deret[k]!.slice(0, banyak).map(y))} fill="none" stroke={warna} strokeWidth={tebal} strokeDasharray={putus} strokeLinejoin="round" />;
          })}
          {ke !== null && <line x1={x(d.menit[ke])} x2={x(d.menit[ke])} y1={22} y2={y(0)} stroke="var(--tinta)" />}
          {ke !== null && urutan.map((k) => <circle key={k} cx={x(d.menit[ke])} cy={y(deret[k]![ke])} r={5} fill={TEBAL[k][0]} stroke="var(--kertas)" strokeWidth={2} />)}
        </svg>
        {ke !== null && (
          <div className={gaya.keterangan} style={{ left: x(d.menit[ke]) + (d.menit[ke] > 11 ? -14 : 14), top: 40, transform: d.menit[ke] > 11 ? "translateX(-100%)" : undefined }}>
            <strong>{ringkas(bahasa, d.menit[ke])} {t.menit}</strong>
            {urutan.map((k) => <span key={k}>{angka(bahasa, deret[k]![ke], 3)} {t[k]}</span>)}
          </div>
        )}
      </div>
      <ul className={gaya.legenda}>
        {urutan.map((k) => (
          <li key={k}><svg width="28" height="8" aria-hidden="true"><line x1="1" x2="27" y1="4" y2="4" stroke={TEBAL[k][0]} strokeWidth={TEBAL[k][1]} strokeDasharray={TEBAL[k][2]} strokeLinecap="round" /></svg>{t[k]}</li>
        ))}
      </ul>
    </div>
  );
}
