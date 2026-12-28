"use client";

import { useId, useMemo, useRef, useState } from "react";
import data from "@/data/sensor.json";
import { Bingkai } from "@/komponen/Bingkai";
import { Segmen } from "@/komponen/Segmen";
import { angka, ringkas, type Bahasa } from "@/lib/bahasa";
import { CONTOH } from "@/lib/contoh";
import { useDeretGerak } from "@/lib/gerak";
import { buatFilter, matriks, type NamaFilter, type TepiBW, type TepiMA } from "@/lib/hitung/filter.ts";
import { derauBaku } from "@/lib/hitung/gcv.ts";
import { garisBantu, linear, lintasan } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import bagan from "./Bagan.module.css";
import gaya from "./DemoUjung.module.css";

type Pilihan = "even" | "odd" | "replicate" | "shrink" | "scipy";
const TEPI: Record<Pilihan, { ma: TepiMA; bw: TepiBW }> = {
  even: { ma: "even", bw: "even" }, odd: { ma: "odd", bw: "odd" }, replicate: { ma: "replicate", bw: "replicate" }, shrink: { ma: "shrink", bw: "shrink" }, scipy: { ma: "reflect", bw: "odd9" },
};
const SIGMA = [1, 2, 3, 4]; // letak 0,1 · 0,2 · 0,5 · 1 °C di dalam daftar derau
const TAMPIL = 90;
const KARANGAN = 26;

const TEKS = {
  id: {
    judul: "45 menit terakhir satu rekaman Intel Lab", ket: "Suhu (°C). Lingkaran kosong adalah nilai yang dikarang filter.", tepi: "Lanjutan karangan di luar rekaman", even: "Cermin", odd: "Cermin terbalik", replicate: "Ujung diulang", shrink: "Tidak ada", scipy: "Bawaan SciPy",
    derau: "Derau tambahan (°C)", acak: "Acak ulang derau", luar: "di luar rekaman", luarPendek: "karangan", ujung: "ujung rekaman", acuan: "suhu acuan", bacaan: "bacaan berderau", karang: "nilai karangan",
    menit: "Menit dari ujung rekaman", rata: "Galat rata-rata di sampel terakhir", masukan: "derau masukan",
    arti: {
      even: "Kedua filter bercermin pada sampel terakhir. Derau di ujung ikut dirata-ratakan.",
      odd: "Cermin dibalik terhadap sampel terakhir. Hasil filter lalu selalu jatuh tepat di sampel itu, dengan seluruh deraunya.",
      replicate: "Sampel terakhir diulang, jadi derau sampel itu mendapat bobot besar.",
      shrink: "Tidak ada nilai karangan. Bobot filter dibagi ulang pada data yang ada.",
      scipy: "MA memakai cermin, Butterworth memakai cermin terbalik sepanjang 9 sampel. Perbandingannya jadi tidak adil.",
    },
  },
  en: {
    judul: "The last 45 minutes of one Intel Lab record", ket: "Temperature (°C). Open circles are values made up by the filter.", tepi: "Made-up continuation past the record", even: "Mirror", odd: "Inverted mirror", replicate: "Repeated end", shrink: "None", scipy: "SciPy defaults",
    derau: "Added noise (°C)", acak: "Draw new noise", luar: "past the record", luarPendek: "made up", ujung: "end of record", acuan: "reference temperature", bacaan: "noisy reading", karang: "made-up value",
    menit: "Minutes from the end of the record", rata: "Average error at the last sample", masukan: "input noise",
    arti: {
      even: "Both filters mirror at the last sample. The noise at the end is averaged like anywhere else.",
      odd: "The mirror is inverted about the last sample. The output then always lands on that very sample, with all of its noise.",
      replicate: "The last sample is repeated, so its noise gets a large weight.",
      shrink: "Nothing is made up. The filter weights are shared out again over the data that exist.",
      scipy: "The MA uses a mirror, Butterworth an inverted mirror of 9 samples. The comparison is no longer fair.",
    },
  },
};

/** Nilai yang dikarang filter untuk langkah ke-k setelah sampel terakhir. */
function karangan(y: Float64Array, tepi: TepiMA | TepiBW, k: number): number {
  const z = y.length - 1;
  switch (tepi) {
    case "even": return y[z - k];
    case "reflect": return y[z - k + 1];
    case "replicate": return y[z];
    case "odd": return 2 * y[z] - y[z - k];
    case "odd9": return k <= 9 ? 2 * y[z] - y[z - k] : NaN;
    case "shrink": return NaN;
  }
}

export function DemoUjung({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const [pilihan, aturPilihan] = useState<Pilihan>("scipy");
  const [ke, aturKe] = useState(3);
  const [benih, aturBenih] = useState(20);
  const [pasang, lebar] = useLebar(700);
  const potong = useId();
  const c = CONTOH[0];
  const { n } = c;
  const sigma = data.intel.sigma[ke];
  const parameter = { ma: data.intel.jendela_ma.even[ke], bw: data.intel.nu3_bw.even[ke] };
  const tepi = TEPI[pilihan];

  const y = useMemo(() => c.acuan.map((v, i) => v + sigma * derauBaku(n, benih)[i]), [c, n, sigma, benih]);
  const halus = useMemo(() => {
    const jalankan = (f: NamaFilter) => {
      const hasil = new Float64Array(n);
      buatFilter(f, n, parameter[f], tepi[f])(y, hasil);
      return Array.from(hasil.subarray(n - TAMPIL));
    };
    return { ma: jalankan("ma"), bw: jalankan("bw") };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [y, pilihan, ke]);

  // Galat harapan di sampel terakhir: akar(bias^2 + sigma^2 x jumlah kuadrat bobot).
  const galat = useMemo(() => {
    const hitung = (f: NamaFilter) => {
      const saring = buatFilter(f, n, parameter[f], tepi[f]);
      const h = matriks(saring, n).subarray((n - 1) * n);
      const bersih = new Float64Array(n);
      saring(c.acuan, bersih);
      return Math.sqrt((bersih[n - 1] - c.acuan[n - 1]) ** 2 + sigma ** 2 * h.reduce((a, v) => a + v * v, 0));
    };
    return { ma: hitung("ma"), bw: hitung("bw") };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, pilihan, ke]);

  const tinggi = 350;
  const [kiri, kanan] = [30, lebar - 4];
  const x = linear([n - TAMPIL, n - 1 + KARANGAN], [kiri, kanan]);
  const ekor = Array.from(c.acuan.subarray(n - TAMPIL));
  const [a, b] = [Math.min(...ekor) - 3 * sigma, Math.max(...ekor) + 3 * sigma];
  const s = linear([a, b], [tinggi - 44, 12]);
  const sumbuX = ekor.map((_, i) => x(n - TAMPIL + i));
  const titik = (nilai: number[], dari: number) => nilai.map((v, i) => (Number.isFinite(v) ? `M${x(dari + i).toFixed(1)} ${s(v).toFixed(1)}h0` : "")).join("");
  const luar = (f: "ma" | "bw") => {
    const setengah = f === "ma" ? parameter.ma >> 1 : KARANGAN;
    return Array.from({ length: KARANGAN }, (_, k) => (k + 1 <= setengah ? karangan(y, tepi[f], k + 1) : NaN));
  };

  const garis = { ma: useRef<SVGPathElement>(null), bw: useRef<SVGPathElement>(null) };
  const ujung = { ma: useRef<SVGCircleElement>(null), bw: useRef<SVGCircleElement>(null) };
  const tujuan = useMemo(() => [...halus.ma, ...halus.bw].map((v) => s(v)), [halus, a, b]); // eslint-disable-line react-hooks/exhaustive-deps
  useDeretGerak(tujuan, (v) => {
    (["ma", "bw"] as const).forEach((f, i) => {
      const bagian = v.slice(i * TAMPIL, (i + 1) * TAMPIL);
      garis[f].current?.setAttribute("d", lintasan(sumbuX, bagian));
      ujung[f].current?.setAttribute("cy", bagian[TAMPIL - 1].toFixed(1));
    });
  }, `${lebar}`);

  // Gambar pertama ikut dikirim bersama halaman. Nilainya tetap, jadi React tidak pernah menimpa gerak di atas.
  const [mula] = useState(() => ({
    ma: { d: lintasan(sumbuX, tujuan.slice(0, TAMPIL)), y: tujuan[TAMPIL - 1].toFixed(1) },
    bw: { d: lintasan(sumbuX, tujuan.slice(TAMPIL)), y: tujuan[2 * TAMPIL - 1].toFixed(1) },
  }));

  const menit = (k: number) => n - 1 + (k * 60) / c.periode_s;

  const kendali = (
    <>
      <Segmen label={t.tepi} nilai={pilihan} ubah={aturPilihan} pilihan={(["scipy", "even", "odd", "replicate", "shrink"] as const).map((v) => ({ nilai: v, teks: t[v] }))} />
      <Segmen label={t.derau} nilai={String(ke)} ubah={(v) => aturKe(Number(v))} pilihan={SIGMA.map((i) => ({ nilai: String(i), teks: ringkas(bahasa, data.intel.sigma[i]) }))} />
      <button type="button" className="tombol tipis" onClick={() => aturBenih((v) => v + 1)}>{t.acak}</button>
    </>
  );
  const kaki = (
    <ul className={bagan.legenda}>
      {([["ma", "Moving Average"], ["bw", "Butterworth"]] as const).map(([f, nama]) => <li key={f}><i className={bagan.kunci} style={{ background: `var(--${f})` }} />{nama}</li>)}
      <li><i className={gaya.titiktitik} />{t.acuan}</li>
      <li><i className={gaya.titik} />{t.bacaan}</li>
      {pilihan !== "shrink" && <li><i className={gaya.bolong} />{t.karang}</li>}
    </ul>
  );

  return (
    <Bingkai judul={t.judul} ket={t.ket} kendali={kendali} kaki={kaki}>
      <div className={bagan.dua}>
        <div ref={pasang} className={bagan.bagan}>
          <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-label={`${t.rata}: MA ${angka(bahasa, galat.ma, 2)} °C, Butterworth ${angka(bahasa, galat.bw, 2)} °C. ${t.arti[pilihan]}`}>
            <rect x={kiri} y={0} width={x(n - 1) - kiri} height={tinggi - 44} fill="var(--kertas)" />
            <rect x={x(n - 1)} y={0} width={kanan - x(n - 1)} height={tinggi - 44} fill="var(--panel-2)" />
            {garisBantu(a, b, 5).map((v) => (
              <g key={v}>
                <line x1={kiri} x2={kanan} y1={s(v)} y2={s(v)} stroke="var(--garis)" />
                <text x={kiri - 8} y={s(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}</text>
              </g>
            ))}
            <text x={(x(n - 1) + kanan) / 2} y={18} textAnchor="middle" className={bagan.tegas}>{kanan - x(n - 1) < 110 ? t.luarPendek : t.luar}</text>
            {[-40, -30, -20, -10, 0, 10].map((v) => x(menit(v)) <= kanan && <text key={v} x={x(menit(v))} y={tinggi - 24} textAnchor="middle">{angka(bahasa, v)}</text>)}
            <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.menit}</text>
            <clipPath id={potong}><rect x={kiri} y={0} width={Math.max(0, kanan - kiri)} height={tinggi - 44} /></clipPath>
            <g clipPath={`url(#${potong})`}>
              <path d={titik(Array.from(y.subarray(n - TAMPIL)), n - TAMPIL)} stroke="var(--tinta-3)" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
              {(["ma", "bw"] as const).map((f) => (pilihan !== "scipy" && f === "bw" ? null : luar(f).map((v, k) => Number.isFinite(v) && (
                <circle key={`${f}${k}`} cx={x(n + k)} cy={s(v)} r={3.6} fill="var(--panel-2)" strokeWidth={2} stroke={pilihan === "scipy" ? `var(--${f})` : "var(--tinta-2)"} />
              ))))}
            </g>
            <path d={lintasan(sumbuX, ekor.map((v) => s(v)))} fill="none" stroke="var(--tinta)" strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" />
            <line x1={x(n - 1)} x2={x(n - 1)} y1={0} y2={tinggi - 44} stroke="var(--tinta)" strokeWidth={2} />
            {(["ma", "bw"] as const).map((f) => (
              <g key={f}>
                <path ref={garis[f]} d={mula[f].d} fill="none" stroke={`var(--${f})`} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
                <circle ref={ujung[f]} cx={x(n - 1)} cy={mula[f].y} r={7} fill={`var(--${f})`} stroke="var(--kertas)" strokeWidth={2} />
              </g>
            ))}
          </svg>
        </div>
        <div className={gaya.samping}>
          <p className={gaya.arti}>{t.arti[pilihan]}</p>
          <p className={gaya.judul}>{t.rata}</p>
          <dl className={gaya.galat}>
            {([["ma", "Moving Average"], ["bw", "Butterworth"]] as const).map(([f, nama]) => (
              <div key={f}>
                <dt>{nama}</dt>
                <dd>{angka(bahasa, galat[f], 2)} °C</dd>
                <dd aria-hidden="true" className={gaya.batang} style={{ background: `var(--${f}-2)` }}><i style={{ background: `var(--${f})`, transform: `scaleX(${Math.min(1, galat[f] / sigma)})` }} /></dd>
              </div>
            ))}
          </dl>
          <p className={gaya.catatan}>{t.masukan}: {ringkas(bahasa, sigma)} °C</p>
        </div>
      </div>
    </Bingkai>
  );
}
