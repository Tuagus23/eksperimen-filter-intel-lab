"use client";

import { useState } from "react";
import data from "@/data/sensor.json";
import { Bingkai } from "@/komponen/Bingkai";
import { angka, ringkas, type Bahasa } from "@/lib/bahasa";
import { logaritma } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import gaya from "./Bagan.module.css";

export type Terdahulu = { nama: string; min: number; maks: number; jenis: "derau" | "pencilan" | "taksiran" };

const TEKS = {
  id: {
    judul: "Derau terukur dan derau yang dipakai penelitian terdahulu", sumbu: "Simpangan baku (°C), skala logaritma", terukur: "Terukur, satu garis satu sensor", dahulu: "Dipakai penelitian terdahulu",
    langkah: "satu langkah nilai", median: "median", jenis: { derau: "derau tambahan", taksiran: "ditaksir dari 41 sensor", pencilan: "data rusak buatan" },
  },
  en: {
    judul: "Measured noise and the noise used in earlier studies", sumbu: "Standard deviation (°C), logarithmic scale", terukur: "Measured, one line per sensor", dahulu: "Used in earlier studies",
    langkah: "one step of the reading", median: "median", jenis: { derau: "added noise", taksiran: "estimated from 41 sensors", pencilan: "artificial corruption" },
  },
};
const LANGKAH = 0.0098;

/** Tanda penelitian terdahulu: penuh = derau tambahan, kosong = taksiran, garis pinggir putus = data rusak buatan. */
function Rentang({ a, b, y, jenis }: { a: number; b: number; y: number; jenis: Terdahulu["jenis"] }) {
  return (
    <rect x={a - 5} y={y - 5} width={b - a + 10} height={10} rx={5} fill={jenis === "derau" ? "var(--tinta-3)" : "var(--panel)"}
      stroke="var(--tinta-3)" strokeWidth={2} strokeDasharray={jenis === "pencilan" ? "3 2.5" : undefined} />
  );
}

export function SkalaDerau({ bahasa, terdahulu, median }: { bahasa: Bahasa; terdahulu: Terdahulu[]; median: { intel: number; cubems: number } }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(760);
  const [sorot, aturSorot] = useState<{ x: number; y: number; judul: string; nilai: string } | null>(null);
  const sempit = lebar < 600;
  const kiri = sempit ? 0 : 226;
  const baris = sempit ? 44 : 31;
  const barisUkur = sempit ? 58 : 46;
  const x = logaritma([0.00007, 14], [kiri + 8, lebar - 10]);
  const atasUkur = 30;
  const atasDulu = atasUkur + 2 * barisUkur + 40;
  const bawah = atasDulu + terdahulu.length * baris + 2;
  const tinggi = bawah + 24;

  const dua = (v: number) => ringkas(bahasa, Number(v.toPrecision(2)));
  const rentang = (d: Terdahulu) => `${dua(d.min)}${d.maks > d.min ? `–${dua(d.maks)}` : ""}`;
  const label = (teks: string, y: number, tegas = false) => (
    <text x={0} y={sempit ? y - 14 : y} dy={sempit ? undefined : "0.35em"} className={`${gaya.lingkar} ${tegas ? gaya.tegas : ""}`}>{teks}</text>
  );

  return (
    <Bingkai judul={t.judul} ket={t.sumbu} kaki={
      <ul className={gaya.legenda}>
        {(["derau", "taksiran", "pencilan"] as const).map((j) => <li key={j}><svg width="24" height="14" aria-hidden="true"><Rentang a={7} b={17} y={7} jenis={j} /></svg>{t.jenis[j]}</li>)}
      </ul>
    }>
      <div ref={pasang} className={gaya.bagan}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerLeave={() => aturSorot(null)}
          aria-label={`${t.terukur}: Intel Lab ${angka(bahasa, median.intel, 4)} °C, CU-BEMS ${angka(bahasa, median.cubems, 4)} °C. ${t.dahulu}: ${terdahulu.map((d) => `${d.nama} ${rentang(d)}, ${t.jenis[d.jenis]}`).join("; ")}.`}>
          {/* Bidang di kiri garis putus: getaran yang lebih kecil daripada satu langkah nilai sensor. */}
          <rect x={kiri} y={0} width={x(LANGKAH) - kiri} height={bawah} fill="var(--panel-2)" opacity={0.55} />
          {[0.0001, 0.001, 0.01, 0.1, 1, 10].map((v) => (
            <g key={v}>
              <line x1={x(v)} x2={x(v)} y1={0} y2={bawah} stroke="var(--garis)" />
              <text x={Math.min(Math.max(x(v), 20), lebar - 8)} y={bawah + 18} textAnchor="middle">{ringkas(bahasa, v)}</text>
            </g>
          ))}
          <line x1={x(LANGKAH)} x2={x(LANGKAH)} y1={0} y2={bawah} stroke="var(--tinta-2)" strokeWidth={1.5} strokeDasharray="6 4" />
          <text x={x(LANGKAH) + 8} y={sempit ? 38 : 14}>{t.langkah}</text>

          <text x={0} y={14} className={`${gaya.tegas} ${gaya.lingkar}`}>{t.terukur}</text>
          {(["intel", "cubems"] as const).map((d, k) => {
            const y = atasUkur + barisUkur / 2 + k * barisUkur + (sempit ? 8 : 2);
            return (
              <g key={d}>
                {label(d === "intel" ? "Intel Lab" : "CU-BEMS", sempit ? y - 4 : y)}
                {data[d].daftar.map((s) => (
                  <g key={s.id} onPointerEnter={() => aturSorot({ x: x(s.derau), y: y - 16, judul: `Sensor ${s.id}`, nilai: `${angka(bahasa, s.derau, 4)} °C` })}>
                    <rect x={x(s.derau) - 3} y={y - 16} width={6} height={32} fill="transparent" />
                    <line x1={x(s.derau)} x2={x(s.derau)} y1={y - 13} y2={y + 13} stroke="var(--tinta)" strokeWidth={1.6} opacity={0.5} />
                  </g>
                ))}
                <text x={x(d === "intel" ? 0.0066 : 0.0029) - 8} y={y} dy="0.35em" textAnchor="end" className={gaya.nilai}>{angka(bahasa, median[d], 4)}</text>
              </g>
            );
          })}

          <text x={0} y={atasDulu - 16} className={`${gaya.lingkar} ${gaya.tegas}`}>{t.dahulu}</text>
          {terdahulu.map((d, i) => {
            const y = atasDulu + baris / 2 + i * baris + (sempit ? 8 : 0);
            const [a, b] = [x(d.min), x(d.maks)];
            const nilai = rentang(d);
            const kananNilai = a < kiri + 70;
            return (
              <g key={d.nama} onPointerEnter={() => aturSorot({ x: (a + b) / 2, y: y - 8, judul: `${d.nama}, ${t.jenis[d.jenis]}`, nilai: `${nilai} °C` })}>
                <rect x={0} y={y - baris / 2} width={lebar} height={baris} fill="transparent" />
                {label(d.nama, y)}
                <Rentang a={a} b={b} y={y} jenis={d.jenis} />
                <text x={kananNilai ? b + 13 : a - 13} y={y} dy="0.35em" textAnchor={kananNilai ? "start" : "end"} className={gaya.tegas}>{nilai}</text>
              </g>
            );
          })}
        </svg>
        {sorot && (
          <div className={gaya.keterangan} style={{ left: Math.min(Math.max(sorot.x, 120), lebar - 120), top: sorot.y - 6, transform: "translate(-50%, -100%)" }}>
            <strong>{sorot.nilai}</strong>
            <span>{sorot.judul}</span>
          </div>
        )}
      </div>
    </Bingkai>
  );
}
