"use client";

import { useState } from "react";
import { Bingkai } from "@/komponen/Bingkai";
import { angka, bertanda, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { lintasan, linear } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import bagan from "./Bagan.module.css";
import gaya from "./TebakanTeori.module.css";

export type Titik = { dataset: Dataset; sigma: number; beta: number; tebakan: number; terukur: number };
export type PanelTeori = { nama: string; kurva: number[]; titik: Titik[] };

const TEKS = {
  id: { judul: "Keunggulan terhadap MA: ditebak dari β, lalu diukur", ket: "Persen. Di atas nol berarti filternya lebih baik daripada MA.", orde: "Butterworth orde", sg: "Savitzky-Golay", x: "β = kemiringan spektrum", tebakan: "ditebak dari β", ukur: "terukur", derau: "derau" },
  en: { judul: "Advantage over the MA: predicted from β, then measured", ket: "Percent. Above zero, the filter is better than the MA.", orde: "Butterworth order", sg: "Savitzky-Golay", x: "β = spectral slope", tebakan: "predicted from β", ukur: "measured", derau: "noise" },
};

/** Titik terukur: penuh = Intel Lab, kosong = CU-BEMS. Biru untuk Butterworth, tinta untuk filter lain. */
function Tanda({ dataset, x, y, warna, besar = false }: { dataset: Dataset; x: number; y: number; warna: string; besar?: boolean }) {
  const r = besar ? 7.5 : 6;
  return dataset === "intel"
    ? <circle cx={x} cy={y} r={r} fill={warna} stroke="var(--kertas)" strokeWidth={2} />
    : <circle cx={x} cy={y} r={r - 1} fill="var(--kertas)" stroke={warna} strokeWidth={2.4} />;
}

function Panel({ bahasa, beta, panel }: { bahasa: Bahasa; beta: number[]; panel: PanelTeori }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(360);
  const [ke, aturKe] = useState<number | null>(null);
  const tinggi = lebar < 260 ? 200 : 220;
  const [kiri, kanan] = [40, lebar - 2];
  const x = linear([1.6, 4.6], [kiri, kanan]);
  const y = linear([-8.5, 14], [tinggi - 26, 0]);
  const butterworth = panel.nama.startsWith("Butterworth");
  const nama = butterworth ? `${t.orde} ${panel.nama.at(-1)}` : t.sg;
  const warna = butterworth ? "var(--bw)" : "var(--tinta)";
  const titik = ke === null ? null : panel.titik[ke];
  return (
    <div>
      <h3 className={gaya.judul}>{nama}</h3>
      <div ref={pasang} className={bagan.bagan}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerLeave={() => aturKe(null)}
          aria-label={`${nama}. ${panel.titik.map((v) => `${NAMA_DATASET[v.dataset]} ${ringkas(bahasa, v.sigma)} °C: ${t.tebakan} ${bertanda(bahasa, v.tebakan)}%, ${t.ukur} ${bertanda(bahasa, v.terukur)}%`).join("; ")}.`}>
          <rect x={kiri} y={0} width={kanan - kiri} height={tinggi - 26} fill="var(--kertas)" />
          {[-5, 0, 5, 10].map((v) => (
            <g key={v}>
              <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke={v === 0 ? "var(--tinta)" : "var(--garis)"} strokeWidth={v === 0 ? 1.5 : 1} />
              <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{v === 0 ? "0" : `${bertanda(bahasa, v, 0)}%`}</text>
            </g>
          ))}
          {[2, 3, 4].map((v) => <text key={v} x={x(v)} y={tinggi - 7} textAnchor="middle">{v}</text>)}
          <text x={kanan} y={tinggi - 7} textAnchor="end" className={bagan.tegas}>β</text>
          <path d={lintasan(beta.filter((_, i) => panel.kurva[i] < 14).map(x), panel.kurva.filter((v) => v < 14).map(y))} fill="none" stroke="var(--tinta)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {panel.titik.map((v, i) => (
            <g key={i} onPointerEnter={() => aturKe(i)}>
              <circle cx={x(v.beta)} cy={y(v.terukur)} r={12} fill="transparent" />
              <Tanda dataset={v.dataset} x={x(v.beta)} y={y(v.terukur)} warna={warna} besar={ke === i} />
            </g>
          ))}
        </svg>
        {titik && (
          <div className={bagan.keterangan} style={{ left: Math.min(Math.max(x(titik.beta), 112), lebar - 112), top: y(titik.terukur) - 12, transform: "translate(-50%, -100%)" }}>
            <strong>{t.ukur} {bertanda(bahasa, titik.terukur)}%</strong>
            <span>{t.tebakan} {bertanda(bahasa, titik.tebakan)}%</span>
            <span>{NAMA_DATASET[titik.dataset]}, {t.derau} {ringkas(bahasa, titik.sigma)} °C, β {angka(bahasa, titik.beta, 1)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function TebakanTeori({ bahasa, beta, panel }: { bahasa: Bahasa; beta: number[]; panel: PanelTeori[] }) {
  const t = TEKS[bahasa];
  return (
    <Bingkai judul={t.judul} ket={t.ket} kaki={
      <ul className={bagan.legenda}>
        <li><svg width="26" height="8" aria-hidden="true"><line x1="2" x2="24" y1="4" y2="4" stroke="var(--tinta)" strokeWidth="2.5" strokeLinecap="round" /></svg>{t.tebakan}</li>
        {(["intel", "cubems"] as const).map((d) => <li key={d}><svg width="14" height="14" aria-hidden="true"><Tanda dataset={d} x={7} y={7} warna="var(--bw)" /></svg>{t.ukur}, {NAMA_DATASET[d]}</li>)}
        <li>{t.x}</li>
      </ul>
    }>
      <div className={gaya.panel}>{panel.map((p) => <Panel key={p.nama} bahasa={bahasa} beta={beta} panel={p} />)}</div>
    </Bingkai>
  );
}
