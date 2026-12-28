"use client";

import { useState } from "react";
import { angka, bertanda, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { lintasan, linear } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import bagan from "./Bagan.module.css";
import gaya from "./TebakanTeori.module.css";

export type Titik = { dataset: Dataset; sigma: number; beta: number; tebakan: number; terukur: number };
export type PanelTeori = { nama: string; kurva: number[]; titik: Titik[] };

const TEKS = {
  id: { orde: "Butterworth orde", sg: "Savitzky-Golay", x: "kemiringan spektrum", y: "Keunggulan terhadap MA (%)", tebakan: "ditebak dari β", ukur: "terukur", derau: "derau" },
  en: { orde: "Butterworth order", sg: "Savitzky-Golay", x: "spectral slope", y: "Advantage over the MA (%)", tebakan: "predicted from β", ukur: "measured", derau: "noise" },
};

function Panel({ bahasa, beta, panel, tampilY }: { bahasa: Bahasa; beta: number[]; panel: PanelTeori; tampilY: boolean }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(280);
  const [ke, aturKe] = useState<number | null>(null);
  const tinggi = 250;
  const [kiri, kanan] = [40, lebar - 6];
  const x = linear([1.6, 4.6], [kiri, kanan]);
  const y = linear([-8, 14], [tinggi - 28, 10]);
  const nama = panel.nama.startsWith("Butterworth") ? `${t.orde} ${panel.nama.at(-1)}` : t.sg;
  const titik = ke === null ? null : panel.titik[ke];
  return (
    <div>
      <h3 className={gaya.judul}>{nama}</h3>
      <div ref={pasang} className={bagan.bagan}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerLeave={() => aturKe(null)}
          aria-label={`${nama}. ${panel.titik.map((v) => `${NAMA_DATASET[v.dataset]} ${ringkas(bahasa, v.sigma)} °C: ${t.tebakan} ${bertanda(bahasa, v.tebakan)}%, ${t.ukur} ${bertanda(bahasa, v.terukur)}%`).join("; ")}.`}>
          {[-5, 0, 5, 10].map((v) => (
            <g key={v}>
              <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke={v === 0 ? "var(--garis-tegas)" : "var(--garis)"} />
              {tampilY && <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{bertanda(bahasa, v, 0)}</text>}
            </g>
          ))}
          {[2, 3, 4].map((v) => <text key={v} x={x(v)} y={tinggi - 8} textAnchor="middle">{v}</text>)}
          <text x={kanan} y={tinggi - 8} textAnchor="end" className={bagan.tegas}>β</text>
          <path d={lintasan(beta.filter((_, i) => panel.kurva[i] < 14).map(x), panel.kurva.filter((v) => v < 14).map(y))} fill="none" stroke="var(--tinta)" strokeWidth={2.5} strokeLinejoin="round" />
          {panel.titik.map((v, i) => (
            <circle key={i} cx={x(v.beta)} cy={y(v.terukur)} r={ke === i ? 7 : 5.2} fill={v.dataset === "intel" ? "var(--kuning)" : "var(--kertas)"} stroke="var(--tinta)" strokeWidth={1.6} onPointerEnter={() => aturKe(i)} />
          ))}
        </svg>
        {titik && (
          <div className={bagan.keterangan} style={{ left: Math.min(Math.max(x(titik.beta), 104), lebar - 104), top: y(titik.terukur) - 88, transform: "translateX(-50%)" }}>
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
    <div>
      <p className={gaya.sumbu}>{t.y}</p>
      <div className={gaya.panel}>
        {panel.map((p) => <Panel key={p.nama} bahasa={bahasa} beta={beta} panel={p} tampilY />)}
      </div>
      <ul className={bagan.legenda}>
        <li><svg width="28" height="8" aria-hidden="true"><line x1="1" x2="27" y1="4" y2="4" stroke="var(--tinta)" strokeWidth="2.5" /></svg>{t.tebakan}</li>
        <li><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5.2" fill="var(--kuning)" stroke="var(--tinta)" strokeWidth="1.6" /></svg>{t.ukur}, Intel Lab</li>
        <li><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5.2" fill="var(--kertas)" stroke="var(--tinta)" strokeWidth="1.6" /></svg>{t.ukur}, CU-BEMS</li>
        <li><b>β</b>{t.x}</li>
      </ul>
    </div>
  );
}
