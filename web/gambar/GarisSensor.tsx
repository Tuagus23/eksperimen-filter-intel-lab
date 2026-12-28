"use client";

import { useMemo, useRef, useState } from "react";
import data from "@/data/sensor.json";
import { Ganti } from "@/komponen/Ganti";
import { Segmen } from "@/komponen/Segmen";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { useDeretGerak } from "@/lib/gerak";
import { garisBantu, linear } from "@/lib/skala";
import { useDataset } from "@/lib/dataset";
import { useLebar } from "@/lib/ukuran";
import gaya from "./GarisSensor.module.css";

type Setelan = "sama" | "scipy";
type Tepi = Record<string, number[][]>;
const TEPI: Record<Setelan, ["even" | "reflect", "even" | "odd9"]> = { sama: ["even", "even"], scipy: ["reflect", "odd9"] };

const TEKS = {
  id: {
    dataset: "Dataset", ujung: "Perlakuan ujung", derau: "Derau tambahan (°C)", sama: "Sama untuk keduanya", scipy: "Bawaan SciPy", sumbu: "Galat (RMSE, °C); makin rendah makin baik",
    dari: "dari", sensor: "sensor", menangBW: "galatnya lebih kecil dengan Butterworth", selisih: "Selisih median", lebihBW: "Butterworth lebih baik", lebihMA: "MA lebih baik",
    turun: "Garis turun: Butterworth lebih baik", naik: "Garis naik: MA lebih baik", petunjuk: "Arahkan penunjuk ke satu garis untuk melihat sensornya.",
  },
  en: {
    dataset: "Dataset", ujung: "Record ends", derau: "Added noise (°C)", sama: "Same for both", scipy: "SciPy defaults", sumbu: "Error (RMSE, °C); lower is better",
    dari: "of", sensor: "sensors", menangBW: "have a smaller error with Butterworth", selisih: "Median difference", lebihBW: "Butterworth better", lebihMA: "MA better",
    turun: "Falling line: Butterworth is better", naik: "Rising line: the MA is better", petunjuk: "Point at a line to see its sensor.",
  },
};

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const t = s.length >> 1;
  return s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2;
};

export function GarisSensor({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [setelan, aturSetelan] = useState<Setelan>("sama");
  const [ke, aturKe] = useState(3);
  const [disorot, aturSorot] = useState<{ dataset: Dataset; i: number } | null>(null);
  const sorot = disorot?.dataset === dataset ? disorot.i : null;
  const [pasang, lebar] = useLebar(900);

  const d = data[dataset] as unknown as { sensor: string[]; sigma: number[]; ma: Tepi; bw: Tepi };
  const [tepiMA, tepiBW] = TEPI[setelan];
  const ma = d.ma[tepiMA][ke];
  const bw = d.bw[tepiBW][ke];

  const tinggi = lebar < 560 ? 360 : 440;
  const batas = { atas: 44, bawah: 34, kiri: lebar < 560 ? 52 : 64, kanan: lebar < 560 ? 10 : 24 };
  const [xMA, xBW] = [batas.kiri + 14, lebar - batas.kanan - 14];
  // Skala tetap saat perlakuan ujung diganti, supaya yang terlihat hanya perubahan arah garisnya.
  const { skala, bantu } = useMemo(() => {
    const semua = [...d.ma.even[ke], ...d.ma.reflect[ke], ...d.bw.even[ke], ...d.bw.odd9[ke]];
    const [a, b] = [Math.min(...semua), Math.max(...semua)];
    const longgar = (b - a) * 0.06;
    return { skala: linear([a - longgar, b + longgar], [tinggi - batas.bawah, batas.atas]), bantu: garisBantu(a - longgar, b + longgar, 5) };
  }, [d, ke, tinggi, batas.atas, batas.bawah]);

  const garis = useRef<(SVGGElement | null)[]>([]);
  // Letak semua ujung garis: separuh pertama di sisi MA, separuh kedua di sisi Butterworth.
  const tujuan = useMemo(() => [...ma, ...bw].map(skala), [ma, bw, skala]);
  useDeretGerak(tujuan, (v) => {
    const n = v.length / 2;
    garis.current.slice(0, n).forEach((g, i) => {
      if (!g) return;
      const [a, b] = [v[i], v[n + i]];
      const [l, p, q] = g.children;
      const warna = b >= a ? "var(--bw)" : "var(--ma)";
      l.setAttribute("d", `M${xMA} ${a.toFixed(2)}L${xBW} ${b.toFixed(2)}`);
      l.setAttribute("stroke", warna);
      for (const [titik, x, y] of [[p, xMA, a], [q, xBW, b]] as const) {
        titik.setAttribute("cx", String(x));
        titik.setAttribute("cy", y.toFixed(2));
        titik.setAttribute("fill", warna);
      }
    });
  }, `${dataset}${lebar}`);
  // Gambar pertama ikut dikirim bersama halaman. Nilainya tetap, jadi React tidak pernah menimpa gerak di atas.
  const [mula] = useState(() => ma.map((_, i) => {
    const [y1, y2] = [tujuan[i].toFixed(2), tujuan[ma.length + i].toFixed(2)];
    return { d: `M${xMA} ${y1}L${xBW} ${y2}`, y1, y2, x1: xMA, x2: xBW, warna: bw[i] <= ma[i] ? "var(--bw)" : "var(--ma)" };
  }));

  const beda = ma.map((v, i) => (100 * (v - bw[i])) / v);
  const menang = beda.filter((v) => v > 0).length;
  const tengah = median(beda);

  const cari = (e: React.PointerEvent<SVGSVGElement>) => {
    const kotak = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - kotak.left - xMA) / (xBW - xMA)));
    const y = e.clientY - kotak.top;
    const jarak = ma.map((v, i) => Math.abs(skala(v) + (skala(bw[i]) - skala(v)) * x - y));
    const i = jarak.indexOf(Math.min(...jarak));
    aturSorot(jarak[i] < 24 ? { dataset, i } : null);
  };

  return (
    <div className={gaya.bingkai}>
      <div className={gaya.kendali}>
        <Segmen label={t.ujung} nilai={setelan} ubah={aturSetelan} pilihan={[{ nilai: "sama", teks: t.sama }, { nilai: "scipy", teks: t.scipy }]} />
        <Segmen label={t.derau} nilai={String(ke)} ubah={(v) => aturKe(Number(v))} pilihan={d.sigma.map((s, i) => ({ nilai: String(i), teks: ringkas(bahasa, s) }))} />
        <Segmen label={t.dataset} nilai={dataset} ubah={aturDataset} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
      </div>

      <div className={gaya.isi}>
        <div ref={pasang} className={gaya.bidang}>
          <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} onPointerMove={cari} onPointerDown={cari} onPointerLeave={() => aturSorot(null)} role="img"
            aria-label={`${menang} ${t.dari} ${d.sensor.length} ${t.sensor} ${t.menangBW}. ${t.selisih} ${angka(bahasa, Math.abs(tengah), 1)}%, ${tengah > 0 ? t.lebihBW : t.lebihMA}.`}>
            <text x={(xMA + xBW) / 2} y={tinggi - 8} textAnchor="middle" className={gaya.sumbu}>{t.sumbu}</text>
            {bantu.map((v) => (
              <g key={v}>
                <line x1={batas.kiri} x2={lebar - batas.kanan} y1={skala(v)} y2={skala(v)} stroke="var(--garis)" />
                <text x={batas.kiri - 8} y={skala(v)} dy="0.35em" textAnchor="end" className={gaya.sumbu}>{ringkas(bahasa, v)}</text>
              </g>
            ))}
            {[xMA, xBW].map((x) => <line key={x} x1={x} x2={x} y1={batas.atas - 14} y2={tinggi - batas.bawah} stroke="var(--tinta)" strokeWidth={3} strokeLinecap="round" />)}
            <g className={sorot === null ? undefined : gaya.redup}>
              {d.sensor.map((s, i) => (
                <g key={`${dataset}-${s}`} ref={(g) => { garis.current[i] = g; }} className={sorot === i ? gaya.terang : gaya.garis}>
                  <path fill="none" d={mula[i]?.d} stroke={mula[i]?.warna} />
                  <circle r={3.2} cx={mula[i]?.x1} cy={mula[i]?.y1} fill={mula[i]?.warna} />
                  <circle r={3.2} cx={mula[i]?.x2} cy={mula[i]?.y2} fill={mula[i]?.warna} />
                </g>
              ))}
            </g>
          </svg>
          <span className={gaya.papan} style={{ left: xMA - 10 }}>Moving Average</span>
          <span className={gaya.papan} style={{ right: lebar - xBW - 10 }}>Butterworth</span>
          {sorot !== null && (
            <div className={gaya.keterangan} style={{ left: (xMA + xBW) / 2, top: Math.max(8, (skala(ma[sorot]) + skala(bw[sorot])) / 2 - 66) }}>
              <strong>{angka(bahasa, ma[sorot], 3)} → {angka(bahasa, bw[sorot], 3)} °C</strong>
              <span>Sensor {d.sensor[sorot]}, {beda[sorot] > 0 ? t.lebihBW : t.lebihMA} {angka(bahasa, Math.abs(beda[sorot]), 1)}%</span>
            </div>
          )}
        </div>

        <div className={gaya.bacaan} aria-live="polite">
          <p className={gaya.besar}>
            <Ganti teks={String(menang)} /> <span className={gaya.kecil}>{t.dari} {d.sensor.length} {t.sensor}</span>
          </p>
          <p>{t.menangBW}</p>
          <p className={gaya.median}>
            {t.selisih} <strong><Ganti teks={`${angka(bahasa, Math.abs(tengah), 1)}%`} /></strong>
            <span className={gaya.pihak}><i style={{ background: tengah > 0 ? "var(--bw)" : "var(--ma)" }} /><Ganti teks={tengah > 0 ? t.lebihBW : t.lebihMA} /></span>
          </p>
          <ul className={gaya.kunci}>
            <li><svg width="26" height="14" aria-hidden="true"><path d="M2 3 24 11" stroke="var(--bw)" strokeWidth="2.5" strokeLinecap="round" /></svg>{t.turun}</li>
            <li><svg width="26" height="14" aria-hidden="true"><path d="M2 11 24 3" stroke="var(--ma)" strokeWidth="2.5" strokeLinecap="round" /></svg>{t.naik}</li>
          </ul>
          <p className={gaya.petunjuk}>{t.petunjuk}</p>
        </div>
      </div>
    </div>
  );
}
