"use client";

import { useState } from "react";
import { Bingkai } from "@/komponen/Bingkai";
import { angka, ringkas, type Bahasa } from "@/lib/bahasa";
import { linear, lintasan } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";

export type PerJam = { jam: number; median: number; q1: number; q3: number }[];

const TEKS = {
  id: { judul: "Derau terukur menurut jam", ket: "Median antarsensor (°C). Bidangnya memuat setengah sensor yang di tengah.", sumbu: "Pukul", kerja: "jam kerja" },
  en: { judul: "Measured noise by hour of day", ket: "Median across sensors (°C). The band holds the middle half of the sensors.", sumbu: "Hour of day", kerja: "working hours" },
};
const ATAS = 0.0225;

export function DerauJam({ bahasa, intel, cubems }: { bahasa: Bahasa; intel: PerJam; cubems: PerJam }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(760);
  const [jam, aturJam] = useState<number | null>(null);
  const sempit = lebar < 560;
  const tinggi = 310;
  const kiri = 48;
  const kanan = lebar - (sempit ? 62 : 74);
  const x = linear([0, 23], [kiri + 4, kanan - 4]);
  const y = linear([0, ATAS], [tinggi - 44, 4]);
  const pita = (d: PerJam) => `${lintasan(d.map((v) => x(v.jam)), d.map((v) => y(v.q3)))}L${[...d].reverse().map((v) => `${x(v.jam).toFixed(1)} ${y(v.q1).toFixed(1)}`).join("L")}Z`;
  const deret = [{ d: intel, nama: "Intel Lab", warna: "var(--tinta)" }, { d: cubems, nama: "CU-BEMS", warna: "var(--tinta-3)" }];
  const tunjuk = (e: React.PointerEvent<SVGSVGElement>) => aturJam(Math.min(23, Math.max(0, Math.round(x.balik(e.clientX - e.currentTarget.getBoundingClientRect().left)))));
  const pukul = (v: number) => `${String(v).padStart(2, "0")}${bahasa === "id" ? "." : ":"}00`;

  return (
    <Bingkai judul={t.judul} ket={t.ket}>
      <div ref={pasang} className={gaya.bagan}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerMove={tunjuk} onPointerDown={tunjuk} onPointerLeave={() => aturJam(null)}
          aria-label={`${t.judul}. ${deret.map((s) => `${s.nama}: ${s.d.map((v) => `${pukul(v.jam)} ${angka(bahasa, v.median, 4)}`).join(", ")}`).join(". ")}.`}>
          <rect x={x(9)} y={y(ATAS)} width={x(18) - x(9)} height={y(0) - y(ATAS)} fill="var(--panel-2)" opacity={0.7} />
          <text x={x(9) + 8} y={y(ATAS) + 17}>{t.kerja}</text>
          {[0, 0.005, 0.01, 0.015, 0.02].map((v) => (
            <g key={v}>
              <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke={v === 0 ? "var(--tinta-3)" : "var(--garis)"} />
              <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}</text>
            </g>
          ))}
          {(sempit ? [0, 6, 12, 18, 23] : [0, 3, 6, 9, 12, 15, 18, 21, 23]).map((v) => <text key={v} x={x(v)} y={tinggi - 25} textAnchor="middle">{v}</text>)}
          <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.sumbu}</text>
          {deret.map(({ d, nama, warna }) => (
            <g key={nama}>
              <path d={pita(d)} fill={warna} opacity={0.13} />
              <path d={lintasan(d.map((v) => x(v.jam)), d.map((v) => y(v.median)))} fill="none" stroke={warna} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={x(23)} cy={y(d[23].median)} r={4.5} fill={warna} stroke="var(--panel)" strokeWidth={2} />
              <text x={x(23) + 11} y={y(d[23].median) - 5}>{nama}</text>
              <text x={x(23) + 11} y={y(d[23].median) + 12} className={gaya.tegas}>{angka(bahasa, d[23].median, 4)}</text>
            </g>
          ))}
          {jam === null && (
            <g>
              <circle cx={x(14)} cy={y(intel[14].median)} r={4.5} fill="var(--tinta)" stroke="var(--panel)" strokeWidth={2} />
              <text x={x(14) + 2} y={y(intel[14].median) - 12} textAnchor="middle" className={gaya.tegas}>{angka(bahasa, intel[14].median, 4)}</text>
            </g>
          )}
          {jam !== null && (
            <g>
              <line x1={x(jam)} x2={x(jam)} y1={y(ATAS)} y2={y(0)} stroke="var(--tinta)" />
              {deret.map(({ d, nama, warna }) => <circle key={nama} cx={x(jam)} cy={y(d[jam].median)} r={5} fill={warna} stroke="var(--panel)" strokeWidth={2} />)}
            </g>
          )}
        </svg>
        {jam !== null && (
          <div className={gaya.keterangan} style={{ left: x(jam) + (jam > 12 ? -14 : 14), top: 30, transform: jam > 12 ? "translateX(-100%)" : undefined }}>
            <strong>{pukul(jam)}</strong>
            {deret.map(({ d, nama, warna }) => <span key={nama}><i className={gaya.kunci} style={{ background: warna === "var(--tinta)" ? "var(--kertas)" : warna }} />{angka(bahasa, d[jam].median, 4)} °C {nama}</span>)}
          </div>
        )}
      </div>
    </Bingkai>
  );
}
