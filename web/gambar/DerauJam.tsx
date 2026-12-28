"use client";

import { useState } from "react";
import { angka, ringkas, type Bahasa } from "@/lib/bahasa";
import { linear, lintasan } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";

export type PerJam = { jam: number; median: number; q1: number; q3: number }[];

const TEKS = {
  id: { sumbu: "Pukul", y: "Derau terukur (°C)", kerja: "jam kerja", pukul: "Pukul" },
  en: { sumbu: "Hour of day", y: "Measured noise (°C)", kerja: "working hours", pukul: "At" },
};

export function DerauJam({ bahasa, intel, cubems }: { bahasa: Bahasa; intel: PerJam; cubems: PerJam }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(900);
  const [jam, aturJam] = useState<number | null>(null);
  const tinggi = 300;
  const kiri = 56;
  const kanan = lebar - 14;
  const x = linear([0, 23], [kiri + 10, kanan - 10]);
  const y = linear([0, 0.022], [tinggi - 46, 26]);
  const pita = (d: PerJam) => `${lintasan(d.map((v) => x(v.jam)), d.map((v) => y(v.q3)))}L${[...d].reverse().map((v) => `${x(v.jam).toFixed(1)} ${y(v.q1).toFixed(1)}`).join("L")}Z`;
  const deret = [{ d: intel, nama: "Intel Lab", warna: "var(--tinta)" }, { d: cubems, nama: "CU-BEMS", warna: "var(--garis-tegas)" }];
  const tunjuk = (e: React.PointerEvent<SVGSVGElement>) => aturJam(Math.min(23, Math.max(0, Math.round(x.balik(e.clientX - e.currentTarget.getBoundingClientRect().left)))));

  return (
    <div ref={pasang} className={gaya.bagan}>
      <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerMove={tunjuk} onPointerDown={tunjuk} onPointerLeave={() => aturJam(null)}
        aria-label={`${t.y}. Intel Lab: ${intel.map((v) => `${v.jam}.00 ${angka(bahasa, v.median, 4)}`).join(", ")}.`}>
        <rect x={x(9)} y={y(0.022)} width={x(18) - x(9)} height={y(0) - y(0.022)} fill="var(--kuning-muda)" opacity={0.7} />
        <text x={(x(9) + x(18)) / 2} y={y(0.022) + 18} textAnchor="middle">{t.kerja}</text>
        {[0, 0.005, 0.01, 0.015, 0.02].map((v) => (
          <g key={v}>
            <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke="var(--garis)" />
            <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}</text>
          </g>
        ))}
        <text x={0} y={12}>{t.y}</text>
        {(lebar < 560 ? [0, 6, 12, 18, 23] : [0, 3, 6, 9, 12, 15, 18, 21, 23]).map((v) => <text key={v} x={x(v)} y={tinggi - 26} textAnchor="middle">{v}</text>)}
        <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.sumbu}</text>
        {deret.map(({ d, nama, warna }) => (
          <g key={nama}>
            <path d={pita(d)} fill={warna} opacity={0.12} />
            <path d={lintasan(d.map((v) => x(v.jam)), d.map((v) => y(v.median)))} fill="none" stroke={warna} strokeWidth={2.5} strokeLinejoin="round" />
            <text x={x(3)} y={y(d[3].q3) - 9} textAnchor="middle" className={gaya.tegas}>{nama}</text>
          </g>
        ))}
        {jam !== null && (
          <g>
            <line x1={x(jam)} x2={x(jam)} y1={y(0.022)} y2={y(0)} stroke="var(--tinta)" />
            {deret.map(({ d, nama, warna }) => <circle key={nama} cx={x(jam)} cy={y(d[jam].median)} r={5} fill={warna} stroke="var(--kertas)" strokeWidth={2} />)}
          </g>
        )}
      </svg>
      {jam !== null && (
        <div className={gaya.keterangan} style={{ left: x(jam) + (jam > 14 ? -14 : 14), top: 44, transform: jam > 14 ? "translateX(-100%)" : undefined }}>
          <strong>{t.pukul} {bahasa === "id" ? `${String(jam).padStart(2, "0")}.00` : `${String(jam).padStart(2, "0")}:00`}</strong>
          <span>Intel Lab {angka(bahasa, intel[jam].median, 4)} °C</span>
          <span>CU-BEMS {angka(bahasa, cubems[jam].median, 4)} °C</span>
        </div>
      )}
    </div>
  );
}
