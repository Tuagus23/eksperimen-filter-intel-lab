"use client";

import { useMemo, useRef, useState } from "react";
import data from "@/data/sensor.json";
import { Geser } from "@/komponen/Geser";
import { Segmen } from "@/komponen/Segmen";
import { angka, ringkas, type Bahasa } from "@/lib/bahasa";
import { berderau, CONTOH } from "@/lib/contoh";
import { useDeretGerak } from "@/lib/gerak";
import { buatButterworth, parameterFilter } from "@/lib/hitung/filter.ts";
import { derauBaku, kurvaGcv, letakTerkecil } from "@/lib/hitung/gcv.ts";
import { garisBantu, linear, lintasan, logaritma } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import bagan from "./Bagan.module.css";
import gaya from "./DemoGcv.module.css";

const SIGMA = [1, 2, 3, 4];
const LANGKAH = 120;

const TEKS = {
  id: {
    rekaman: "Rekaman", siang: "Siang", malam: "Malam", berlubang: "Berlubang", derau: "Derau tambahan (°C)", acak: "Acak ulang derau",
    hitung: "Skor GCV menghitung", asli: "Bacaan asli saja", isian: "Titik isian juga",
    skor: "Skor GCV, tanpa melihat acuan", galat: "Galat sebenarnya, perlu acuan", x: "Kekuatan penghalusan, setara jendela MA (menit)", jam: "Jam sejak awal rekaman",
    pakai: "Pakai pilihan GCV", dipilih: "Dipilih GCV", terbaik: "Terbaik sebenarnya", sekarang: "Sedang dipakai", rugi: "Kenaikan galat dari yang terbaik", menit: "menit", acuan: "suhu acuan", bacaan: "bacaan berderau", hasil: "hasil Butterworth",
  },
  en: {
    rekaman: "Record", siang: "Day", malam: "Night", berlubang: "With gaps", derau: "Added noise (°C)", acak: "Draw new noise",
    hitung: "The GCV score counts", asli: "Original readings only", isian: "Filled points too",
    skor: "GCV score, without seeing the reference", galat: "True error, needs the reference", x: "Smoothing strength as an equivalent MA window (min)", jam: "Hours since the start of the record",
    pakai: "Use the GCV choice", dipilih: "Chosen by GCV", terbaik: "Actual best", sekarang: "In use", rugi: "Error above the best choice", menit: "min", acuan: "reference temperature", bacaan: "noisy reading", hasil: "Butterworth output",
  },
};

function haluskan(y: Float64Array, nu3: number): number[] {
  const h = new Float64Array(y.length);
  buatButterworth(y.length, nu3, "even")(y, h);
  return Array.from(h);
}

export function DemoGcv({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const [jenis, aturJenis] = useState<"siang" | "malam" | "berlubang">("siang");
  const [ke, aturKe] = useState(3);
  const [benih, aturBenih] = useState(9);
  const [isian, aturIsian] = useState(false);
  // Letak kenop pada sumbu logaritma, 0 sampai LANGKAH; null = ikut pilihan GCV.
  const [geser, aturGeser] = useState<number | null>(28);
  const [pasang, lebar] = useLebar(560);
  const [pasangKurva, lebarKurva] = useLebar(420);

  const c = CONTOH.find((v) => v.dataset === "intel" && v.jenis === jenis)!;
  const { n } = c;
  const sigma = data.intel.sigma[ke];
  // Dari halus lemah ke kuat, supaya geser ke kanan berarti makin halus.
  const parameter = useMemo(() => parameterFilter(n).bw, [n]);
  const setara = parameter.map((v) => (0.443 / v) * (c.periode_s / 60));
  const y = useMemo(() => berderau(c, derauBaku(n, benih), sigma), [c, n, benih, sigma]);
  const kurva = useMemo(() => kurvaGcv("bw", "even", parameter, y, c.acuan, c.ada, c.jejak.bw), [c, parameter, y]);
  const skor = kurva.map((v) => (isian ? v.semua : v.asli));
  const galat = kurva.map((v) => v.galat);
  const pilihan = letakTerkecil(skor);
  const terbaik = letakTerkecil(galat);
  const tempat = (k: number) => Math.round((LANGKAH * Math.log(setara[k] / setara[0])) / Math.log(setara[setara.length - 1] / setara[0]));
  const i = geser === null ? pilihan : letakTerkecil(setara.map((_, k) => Math.abs(tempat(k) - geser)));
  const rugi = (k: number) => 100 * (galat[k] / galat[terbaik] - 1);

  const nu3 = parameter[i];
  const halus = useMemo(() => haluskan(y, nu3), [y, nu3]);

  // bagan rekaman
  const tinggi = lebar > 520 ? 470 : 330;
  const [kiri, kanan] = [44, lebar - 6];
  const semuaY = Array.from(y);
  const [a, b] = [Math.min(...semuaY), Math.max(...semuaY)];
  const x = linear([0, n - 1], [kiri, kanan]);
  const s = linear([a, b], [tinggi - 44, 8]);
  const perJam = 3600 / c.periode_s;
  const garis = useRef<SVGPathElement>(null);
  const sumbuX = useMemo(() => Array.from({ length: n }, (_, k) => x(k)), [n, lebar]); // eslint-disable-line react-hooks/exhaustive-deps
  const tujuan = useMemo(() => halus.map((v) => s(v)), [halus, a, b, tinggi]); // eslint-disable-line react-hooks/exhaustive-deps
  useDeretGerak(tujuan, (v) => garis.current?.setAttribute("d", lintasan(sumbuX, v)), `${jenis}${lebar}${tinggi}`);

  // Gambar pertama ikut dikirim bersama halaman. Nilainya tetap, jadi React tidak pernah menimpa gerak di atas.
  const [mula] = useState(() => lintasan(sumbuX, tujuan));

  // dua bagan kecil dengan sumbu mendatar yang sama
  const tinggiKecil = 132;
  const xk = logaritma([setara[0], setara[setara.length - 1]], [13, lebarKurva - 13]); // jari-jari kenop penggeser 13 px
  const kecil = (nilai: number[], min: number, warna: string, tanda: "gcv" | "galat") => {
    const dasar = nilai[min];
    const yk = linear([0, Math.log(5)], [tinggiKecil - 14, 14]);
    const tinggiTitik = (v: number) => yk(Math.min(Math.log(5) * 1.1, Math.log(v / dasar) * (tanda === "gcv" ? 1.6 : 1)));
    return (
      <svg width={lebarKurva} height={tinggiKecil} viewBox={`0 0 ${lebarKurva} ${tinggiKecil}`} aria-hidden="true">
        <line x1={0} x2={lebarKurva} y1={tinggiKecil - 0.5} y2={tinggiKecil - 0.5} stroke="var(--garis-tegas)" />
        <line x1={xk(setara[i])} x2={xk(setara[i])} y1={0} y2={tinggiKecil} stroke="var(--tinta)" />
        <path d={lintasan(setara.map(xk), nilai.map(tinggiTitik))} fill="none" stroke={warna} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M-8 -14 8 -14 0 -3Z" transform={`translate(${xk(setara[min]).toFixed(1)} ${tinggiTitik(dasar).toFixed(1)})`} fill="var(--tinta)" />
      </svg>
    );
  };
  const m = (k: number) => `${ringkas(bahasa, Number(setara[k].toPrecision(2)))} ${t.menit}`;

  return (
    <div>
      <div className={bagan.kendali}>
        <Segmen label={t.rekaman} nilai={jenis} ubah={(v) => { aturJenis(v); if (v !== "berlubang") aturIsian(false); }} pilihan={(["siang", "malam", "berlubang"] as const).map((v) => ({ nilai: v, teks: t[v] }))} />
        <Segmen label={t.derau} nilai={String(ke)} ubah={(v) => aturKe(Number(v))} pilihan={SIGMA.map((k) => ({ nilai: String(k), teks: ringkas(bahasa, data.intel.sigma[k]) }))} />
        {jenis === "berlubang" && <Segmen label={t.hitung} nilai={isian ? "isian" : "asli"} ubah={(v) => { aturIsian(v === "isian"); aturGeser(null); }} pilihan={[{ nilai: "asli", teks: t.asli }, { nilai: "isian", teks: t.isian }]} />}
        <button type="button" className="tombol tipis" onClick={() => aturBenih((v) => v + 1)}>{t.acak}</button>
      </div>

      <div className={gaya.isi}>
        <div ref={pasang} className={bagan.bagan}>
          <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-label={`${t.dipilih}: ${m(pilihan)}. ${t.terbaik}: ${m(terbaik)}. ${t.sekarang}: ${m(i)}, ${t.rugi} ${angka(bahasa, rugi(i), 1)}%.`}>
            {garisBantu(a, b, 5).map((v) => (
              <g key={v}><line x1={kiri} x2={kanan} y1={s(v)} y2={s(v)} stroke="var(--garis)" /><text x={kiri - 8} y={s(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, v)}</text></g>
            ))}
            {[0, 1, 2, 3, 4, 5, 6].map((v) => <text key={v} x={x(Math.min(n - 1, v * perJam))} y={tinggi - 24} textAnchor={v === 0 ? "start" : v === 6 ? "end" : "middle"}>{v}</text>)}
            <text x={(kiri + kanan) / 2} y={tinggi - 4} textAnchor="middle">{t.jam}</text>
            <path d={semuaY.map((v, k) => (c.ada[k] ? `M${sumbuX[k]?.toFixed(1)} ${s(v).toFixed(1)}h0` : "")).join("")} stroke="var(--garis-tegas)" strokeWidth={3} strokeLinecap="round" opacity={0.55} />
            <path d={lintasan(sumbuX, Array.from(c.acuan, (v) => s(v)))} fill="none" stroke="var(--tinta)" strokeWidth={1.6} strokeDasharray="2 4" strokeLinecap="round" />
            <path ref={garis} d={mula} fill="none" stroke="var(--bw)" strokeWidth={3} strokeLinejoin="round" />
          </svg>
          <ul className={bagan.legenda}>
            <li><i className={gaya.garis} />{t.hasil}</li>
            <li><i className={gaya.putus} />{t.acuan}</li>
            <li><i className={gaya.titik} />{t.bacaan}</li>
          </ul>
        </div>

        <div className={gaya.kanan}>
          <div ref={pasangKurva}>
            <p className={gaya.nama}>{t.skor}</p>
            {kecil(skor, pilihan, "var(--tinta)", "gcv")}
            <p className={gaya.nama}>{t.galat}</p>
            {kecil(galat, terbaik, "var(--garis-tegas)", "galat")}
            <Geser label={t.x} nilai={geser ?? tempat(pilihan)} maks={LANGKAH} ubah={aturGeser} teksNilai={m(i)} />
            <p className={gaya.sumbu}><span>{ringkas(bahasa, Number(setara[0].toPrecision(2)))}</span><span>{t.x}</span><span>{ringkas(bahasa, Number(setara[setara.length - 1].toPrecision(3)))}</span></p>
          </div>
          <dl className={gaya.bacaan}>
            <div><dt>{t.sekarang}</dt><dd>{m(i)}</dd></div>
            <div><dt>{t.dipilih}</dt><dd>{m(pilihan)}</dd></div>
            <div><dt>{t.terbaik}</dt><dd>{m(terbaik)}</dd></div>
            <div className={gaya.rugi}><dt>{t.rugi}</dt><dd>{angka(bahasa, rugi(i), 1)}%</dd></div>
          </dl>
          <button type="button" className="tombol tipis" disabled={i === pilihan} onClick={() => aturGeser(null)}>{t.pakai}</button>
        </div>
      </div>
    </div>
  );
}
