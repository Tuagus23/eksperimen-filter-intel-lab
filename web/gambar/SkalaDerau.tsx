"use client";

import { useState } from "react";
import data from "@/data/sensor.json";
import { angka, ringkas, type Bahasa } from "@/lib/bahasa";
import { logaritma } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";

export type Terdahulu = { nama: string; min: number; maks: number; jenis: "derau" | "pencilan" | "taksiran" };

const TEKS = {
  id: { terukur: "Derau terukur, satu titik satu sensor", dahulu: "Dipakai penelitian terdahulu", langkah: "satu langkah nilai", pencilan: "data rusak buatan", taksiran: "ditaksir dari 41 sensor", sumbu: "Simpangan baku (°C), skala logaritma" },
  en: { terukur: "Measured noise, one dot per sensor", dahulu: "Used in earlier studies", langkah: "one step of the reading", pencilan: "artificial corruption", taksiran: "estimated from 41 sensors", sumbu: "Standard deviation (°C), logarithmic scale" },
};

const BARIS = 30;

export function SkalaDerau({ bahasa, terdahulu, median }: { bahasa: Bahasa; terdahulu: Terdahulu[]; median: { intel: number; cubems: number } }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(900);
  const [sorot, aturSorot] = useState<{ x: number; y: number; judul: string; nilai: string } | null>(null);
  const sempit = lebar < 620;
  const kiri = sempit ? 0 : 236;
  const tinggiBaris = sempit ? 46 : BARIS;
  const x = logaritma([0.00007, 14], [kiri + 8, lebar - 12]);
  const atasUkur = 34;
  const atasDulu = atasUkur + 2 * (sempit ? 56 : 44) + 46;
  const tinggi = atasDulu + terdahulu.length * tinggiBaris + 46;
  const bawah = tinggi - 44;

  const dua = (v: number) => ringkas(bahasa, Number(v.toPrecision(2)));
  const rentang = (d: Terdahulu) => `${dua(d.min)}${d.maks > d.min ? `–${dua(d.maks)}` : ""}`;
  const label = (teks: string, y: number, tegas = false) =>
    sempit ? <text x={0} y={y - 13} className={`${gaya.lingkar} ${tegas ? gaya.tegas : ""}`}>{teks}</text> : <text x={0} y={y} dy="0.35em" className={tegas ? gaya.tegas : undefined}>{teks}</text>;

  return (
    <div ref={pasang} className={gaya.bagan}>
      <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerLeave={() => aturSorot(null)}
        aria-label={`${t.terukur}: Intel Lab ${angka(bahasa, median.intel, 4)} °C, CU-BEMS ${angka(bahasa, median.cubems, 4)} °C. ${t.dahulu}: ${terdahulu.map((d) => `${d.nama} ${rentang(d)}`).join("; ")}.`}>
        {[0.0001, 0.001, 0.01, 0.1, 1, 10].map((v) => (
          <g key={v}>
            <line x1={x(v)} x2={x(v)} y1={atasUkur - 12} y2={bawah} stroke="var(--garis)" />
            <text x={Math.max(x(v), 21)} y={bawah + 18} textAnchor="middle">{ringkas(bahasa, v)}</text>
          </g>
        ))}
        <text x={(kiri + lebar) / 2} y={tinggi - 4} textAnchor="middle">{t.sumbu}</text>

        <text x={0} y={14} className={gaya.tegas}>{t.terukur}</text>
        <line x1={x(0.0098)} x2={x(0.0098)} y1={atasUkur - 8} y2={bawah} stroke="var(--tinta-2)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={x(0.0098) + 7} y={atasUkur - 1}>{t.langkah}</text>
        {(["intel", "cubems"] as const).map((d, k) => {
          const y = atasUkur + 26 + k * (sempit ? 56 : 44);
          return (
            <g key={d}>
              {label(d === "intel" ? "Intel Lab" : "CU-BEMS", y)}
              {data[d].daftar.map((s, i) => {
                const yy = y + (((i * 7) % 11) - 5) * 1.7;
                return (
                  <circle key={s.id} cx={x(s.derau)} cy={yy} r={4.6} fill="var(--kuning)" stroke="var(--tinta)" strokeWidth={1.3}
                    onPointerEnter={() => aturSorot({ x: x(s.derau), y: yy, judul: `Sensor ${s.id}`, nilai: `${angka(bahasa, s.derau, 4)} °C` })} />
                );
              })}
              <text x={x(median[d]) - 24} y={y} dy="0.35em" textAnchor="end" className={gaya.tegas}>{angka(bahasa, median[d], 4)}</text>
            </g>
          );
        })}

        <text x={0} y={atasDulu - 26} className={`${gaya.lingkar} ${gaya.tegas}`}>{t.dahulu}</text>
        {terdahulu.map((d, i) => {
          const y = atasDulu + (sempit ? 14 : 4) + i * tinggiBaris;
          const [a, b] = [x(d.min), x(d.maks)];
          const nilai = rentang(d);
          const catatan = d.jenis === "pencilan" ? t.pencilan : d.jenis === "taksiran" ? t.taksiran : "";
          return (
            <g key={d.nama} onPointerEnter={() => aturSorot({ x: (a + b) / 2, y, judul: catatan ? `${d.nama}, ${catatan}` : d.nama, nilai: `${nilai} °C` })}>
              {label(d.nama, y)}
              <rect x={kiri} y={y - tinggiBaris / 2} width={lebar - kiri} height={tinggiBaris} fill="transparent" />
              {b > a && <line x1={a} x2={b} y1={y} y2={y} stroke="var(--garis-tegas)" strokeWidth={4} />}
              <circle cx={a} cy={y} r={5} fill={d.jenis === "taksiran" ? "var(--kertas)" : "var(--garis-tegas)"} stroke="var(--garis-tegas)" strokeWidth={2} />
              {b > a && <circle cx={b} cy={y} r={5} fill="var(--garis-tegas)" stroke="var(--garis-tegas)" strokeWidth={2} />}
              <text x={a < kiri + 64 ? b + 12 : a - 12} y={y} dy="0.35em" textAnchor={a < kiri + 64 ? "start" : "end"}>{nilai}</text>
            </g>
          );
        })}
      </svg>
      {sorot && (
        <div className={gaya.keterangan} style={{ left: Math.min(Math.max(sorot.x, 110), lebar - 110), top: sorot.y - 64, transform: "translateX(-50%)" }}>
          <strong>{sorot.nilai}</strong>
          <span>{sorot.judul}</span>
        </div>
      )}
    </div>
  );
}
