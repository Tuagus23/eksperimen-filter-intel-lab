"use client";

import { useState } from "react";
import { Bingkai } from "@/komponen/Bingkai";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { lintasan, linear } from "@/lib/skala";
import { useDataset } from "@/lib/dataset";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";
import khusus from "./ProfilUjung.module.css";

type Kebijakan = "odd" | "odd9" | "replicate" | "even";
export type Profil = { menit: number[] } & Record<"ma" | "bw", Partial<Record<Kebijakan, number[]>>>;

const TEKS = {
  id: { judul: "Galat Butterworth di dekat ujung rekaman", ket: "RMSE (°C) pada derau 0,5 °C", x: "Menit dari ujung rekaman", odd: "cermin terbalik panjang", odd9: "bawaan SciPy", replicate: "nilai ujung diulang", even: "cermin", masukan: "derau masukan", menit: "menit dari ujung", awal: "Galat di sampel terakhir" },
  en: { judul: "Butterworth error near the end of the record", ket: "RMSE (°C) at 0.5 °C noise", x: "Minutes from the end of the record", odd: "long inverted mirror", odd9: "SciPy default", replicate: "repeated last value", even: "mirror", masukan: "input noise", menit: "min from the end", awal: "Error at the last sample" },
};
// Semuanya galat Butterworth, jadi yang dibahas biru; pembandingnya abu-abu.
const TEBAL: Record<Kebijakan, [string, number, string?]> = { odd: ["var(--tinta-3)", 2, "7 4"], odd9: ["var(--bw)", 3.5], replicate: ["var(--tinta-3)", 2], even: ["var(--bw-7)", 3.5] };

export function ProfilUjung({ bahasa, data }: { bahasa: Bahasa; data: Record<Dataset, Profil> }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [pasang, lebar] = useLebar(700);
  const [ke, aturKe] = useState<number | null>(null);
  const d = data[dataset];
  const deret = d.bw;
  const urutan = (["odd", "odd9", "replicate", "even"] as const).filter((k) => deret[k]);
  const tinggi = 320;
  const [kiri, kanan] = [40, lebar - 8];
  const x = linear([0, 20], [kiri + 8, kanan]);
  const y = linear([0, 0.54], [tinggi - 44, 4]);
  const banyak = d.menit.filter((v) => v <= 20).length;
  const tunjuk = (e: React.PointerEvent<SVGSVGElement>) => {
    const m = x.balik(e.clientX - e.currentTarget.getBoundingClientRect().left);
    aturKe(Math.min(banyak - 1, Math.max(0, Math.round(m / (d.menit[1] - d.menit[0])))));
  };
  const lihat = ke ?? 0;
  return (
    <Bingkai judul={t.judul} ket={t.ket} kendali={<Segmen label="Dataset" tampilLabel={false} nilai={dataset} ubah={(v) => { aturDataset(v); aturKe(null); }} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />}>
      <div className={gaya.dua}>
        <div ref={pasang} className={gaya.bagan}>
          <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerMove={tunjuk} onPointerDown={tunjuk} onPointerLeave={() => aturKe(null)}
            aria-label={`${t.judul}, ${t.ket}. ${t.awal}: ${urutan.map((k) => `${t[k]} ${angka(bahasa, deret[k]![0], 2)}`).join("; ")}.`}>
            {[0, 0.1, 0.2, 0.3, 0.4].map((v) => (
              <g key={v}><line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke={v === 0 ? "var(--tinta-3)" : "var(--garis)"} /><text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}</text></g>
            ))}
            <line x1={kiri} x2={kanan} y1={y(0.5)} y2={y(0.5)} stroke="var(--tinta-2)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={kiri - 8} y={y(0.5)} dy="0.35em" textAnchor="end">{ringkas(bahasa, 0.5)}</text>
            <text x={kanan} y={y(0.5) + 18} textAnchor="end">{t.masukan} {ringkas(bahasa, 0.5)} °C</text>
            {[0, 5, 10, 15, 20].map((v) => <text key={v} x={x(v)} y={tinggi - 24} textAnchor={v === 20 ? "end" : "middle"}>{v}</text>)}
            <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.x}</text>
            {urutan.map((k) => {
              const [warna, tebal, putus] = TEBAL[k];
              return <path key={k} d={lintasan(d.menit.slice(0, banyak).map(x), deret[k]!.slice(0, banyak).map(y))} fill="none" stroke={warna} strokeWidth={tebal} strokeDasharray={putus} strokeLinejoin="round" strokeLinecap={putus ? undefined : "round"} />;
            })}
            {ke !== null && <line x1={x(d.menit[ke])} x2={x(d.menit[ke])} y1={4} y2={y(0)} stroke="var(--tinta)" />}
            {urutan.map((k) => <circle key={k} cx={x(d.menit[lihat])} cy={y(deret[k]![lihat])} r={5} fill={TEBAL[k][0]} stroke="var(--panel)" strokeWidth={2} />)}
          </svg>
        </div>
        <div>
          <p className={khusus.judul}>{ke === null || ke === 0 ? t.awal : `${ringkas(bahasa, d.menit[ke])} ${t.menit}`}</p>
          <ul className={khusus.daftar}>
            {urutan.map((k) => (
              <li key={k}>
                <svg width="26" height="8" aria-hidden="true"><line x1="2" x2="24" y1="4" y2="4" stroke={TEBAL[k][0]} strokeWidth={TEBAL[k][1]} strokeDasharray={TEBAL[k][2]} strokeLinecap={TEBAL[k][2] ? undefined : "round"} /></svg>
                <span>{t[k]}</span>
                <b>{angka(bahasa, deret[k]![lihat], 2)}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Bingkai>
  );
}
