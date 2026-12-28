"use client";

import { useState } from "react";
import { Bingkai } from "@/komponen/Bingkai";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { linear } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import bagan from "./Bagan.module.css";
import gaya from "./TabelData.module.css";

export type BarisBanding = { sigma: number; jendela: number; ma: number; bw: number; beda: number; bawah: number; atas: number; menang: number; sensor: number };

const TEKS = {
  id: {
    judul: "Keunggulan Butterworth saat ujungnya disamakan", ket: "Median antarsensor (%), dengan selang kepercayaan 95%", derau: "Derau (°C)", sumbu: "Derau tambahan (°C)", jendela: "Jendela MA", ma: "Galat MA", bw: "Galat Butterworth", beda: "Beda", sensor: "Sensor",
    satuan: "Jendela dalam sampel, galat dalam °C.", semua: (a: string, b: string) => `Butterworth lebih baik di ${a} sensor Intel Lab dan ${b} sensor CU-BEMS pada tiap tingkat derau.`, dari: "dari", sampai: "sampai",
  },
  en: {
    judul: "Advantage of Butterworth with matched ends", ket: "Median across sensors (%), with the 95% confidence interval", derau: "Noise (°C)", sumbu: "Added noise (°C)", jendela: "MA window", ma: "MA error", bw: "Butterworth error", beda: "Difference", sensor: "Sensors",
    satuan: "Window in samples, errors in °C.", semua: (a: string, b: string) => `Butterworth is better on ${a} Intel Lab sensors and ${b} CU-BEMS sensors at every noise level.`, dari: "of", sampai: "to",
  },
};
const DATASET = ["intel", "cubems"] as const;

/** Tanda dataset: penuh = Intel Lab, kosong = CU-BEMS. */
function Tanda({ dataset, x, y, r = 6 }: { dataset: Dataset; x: number; y: number; r?: number }) {
  return dataset === "intel"
    ? <circle cx={x} cy={y} r={r} fill="var(--bw)" stroke="var(--panel)" strokeWidth={2} />
    : <circle cx={x} cy={y} r={r - 1} fill="var(--panel)" stroke="var(--bw)" strokeWidth={2.5} />;
}

/** Angka lengkapnya. Di layar lebar kedua dataset berdampingan, di ponsel masing-masing punya tabel sendiri. */
function Tabel({ bahasa, data, dataset, penuh, sorot }: { bahasa: Bahasa; data: Record<Dataset, BarisBanding[]>; dataset: readonly Dataset[]; penuh: boolean; sorot: number | null }) {
  const t = TEKS[bahasa];
  return (
    <table className={`${gaya.tabel} ${gaya.rapat}`} aria-label={`${t.judul}, ${dataset.map((d) => NAMA_DATASET[d]).join(", ")}`}>
      <thead>
        <tr>
          <th scope="col" rowSpan={2}>{t.derau}</th>
          {dataset.map((d) => <th key={d} scope="colgroup" colSpan={penuh ? 4 : 5} className={gaya.kelompok}>{NAMA_DATASET[d]}</th>)}
        </tr>
        <tr>
          {dataset.map((d) => [t.jendela, t.ma, t.bw, ...(penuh ? [] : [t.sensor]), t.beda].map((n, i) => <th key={d + n} scope="col" className={i === 0 ? gaya.awal : undefined}>{n}</th>))}
        </tr>
      </thead>
      <tbody>
        {data[dataset[0]].map(({ sigma }, k) => (
          <tr key={sigma} data-sorot={sorot === k || undefined}>
            <th scope="row">{ringkas(bahasa, sigma)}</th>
            {dataset.map((d) => {
              const b = data[d][k];
              return [
                <td key={d + 1} className={gaya.awal}>{b.jendela}</td>, <td key={d + 2}>{angka(bahasa, b.ma, 3)}</td>, <td key={d + 3}>{angka(bahasa, b.bw, 3)}</td>,
                penuh ? null : <td key={d + 5}>{b.menang}/{b.sensor}</td>,
                <td key={d + 4} className={gaya.baik}>{angka(bahasa, b.beda, 1)}%<span className="hanya-pembaca"> (95%: {angka(bahasa, b.bawah, 1)}–{angka(bahasa, b.atas, 1)}%)</span></td>,
              ];
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Banding({ bahasa, data }: { bahasa: Bahasa; data: Record<Dataset, BarisBanding[]> }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(760);
  const [ke, aturKe] = useState<number | null>(null);
  const tinggi = 290;
  const [kiri, kanan] = [44, lebar - 8];
  const sigma = data.intel.map((b) => b.sigma);
  const petak = (kanan - kiri) / sigma.length;
  const x = (k: number, d: Dataset) => kiri + petak * (k + 0.5) + (d === "intel" ? -1 : 1) * Math.min(16, petak * 0.2);
  const y = linear([0, 10], [tinggi - 44, 8]);
  // Kalau semua sensor memihak Butterworth di setiap baris, cukup satu kalimat; kolomnya tidak perlu.
  const penuh = DATASET.every((d) => data[d].every((b) => b.menang === b.sensor));
  const tunjuk = (e: React.PointerEvent<SVGSVGElement>) => {
    const k = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - kiri) / petak);
    aturKe(k >= 0 && k < sigma.length ? k : null);
  };
  const jumlah = (d: Dataset) => `${data[d][0].menang} ${t.dari} ${data[d][0].sensor}`;

  return (
    <Bingkai judul={t.judul} ket={t.ket} kaki={<p>{penuh && t.semua(jumlah("intel"), jumlah("cubems"))} {t.satuan}</p>} kendali={
      <ul className={bagan.legenda}>
        {DATASET.map((d) => <li key={d}><svg width="14" height="14" aria-hidden="true"><Tanda dataset={d} x={7} y={7} /></svg>{NAMA_DATASET[d]}</li>)}
      </ul>
    }>
      <div ref={pasang} className={bagan.bagan}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" onPointerMove={tunjuk} onPointerDown={tunjuk} onPointerLeave={() => aturKe(null)}
          aria-label={`${t.judul}. ${DATASET.map((d) => `${NAMA_DATASET[d]}: ${data[d].map((b) => `${ringkas(bahasa, b.sigma)} °C ${angka(bahasa, b.beda, 1)}%`).join(", ")}`).join(". ")}.`}>
          {ke !== null && <rect x={kiri + petak * ke} y={y(10)} width={petak} height={y(0) - y(10)} fill="var(--panel-2)" />}
          {[0, 2, 4, 6, 8, 10].map((v) => (
            <g key={v}>
              <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke={v === 0 ? "var(--tinta)" : "var(--garis)"} strokeWidth={v === 0 ? 1.5 : 1} />
              <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{v}%</text>
            </g>
          ))}
          {sigma.map((s, k) => <text key={s} x={kiri + petak * (k + 0.5)} y={tinggi - 24} textAnchor="middle">{ringkas(bahasa, s)}</text>)}
          <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.sumbu}</text>
          {DATASET.map((d) => data[d].map((b, k) => (
            <g key={d + b.sigma}>
              <line x1={x(k, d)} x2={x(k, d)} y1={y(b.bawah)} y2={y(b.atas)} stroke="var(--bw-4)" strokeWidth={5} strokeLinecap="round" />
              <Tanda dataset={d} x={x(k, d)} y={y(b.beda)} r={7} />
            </g>
          )))}
        </svg>
        {ke !== null && (
          <div className={bagan.keterangan} style={{ left: Math.min(Math.max(kiri + petak * (ke + 0.5), 130), lebar - 130), top: y(3), transform: "translateX(-50%)" }}>
            <strong>{ringkas(bahasa, sigma[ke])} °C</strong>
            {DATASET.map((d) => <span key={d}>{NAMA_DATASET[d]} {angka(bahasa, data[d][ke].beda, 1)}% ({angka(bahasa, data[d][ke].bawah, 1)}–{angka(bahasa, data[d][ke].atas, 1)}%)</span>)}
          </div>
        )}
      </div>
      <div className={gaya.lebar}><Tabel bahasa={bahasa} data={data} dataset={DATASET} penuh={penuh} sorot={ke} /></div>
      <div className={gaya.sempit}>{DATASET.map((d) => <Tabel key={d} bahasa={bahasa} data={data} dataset={[d]} penuh={penuh} sorot={ke} />)}</div>
    </Bingkai>
  );
}
