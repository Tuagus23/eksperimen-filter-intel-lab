"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import data from "@/data/sensor.json";
import { Ganti } from "@/komponen/Ganti";
import { Segmen } from "@/komponen/Segmen";
import { ALAMAT, angka, bertanda, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { useDataset } from "@/lib/dataset";
import { useDeretGerak } from "@/lib/gerak";
import { garisBantu, linear } from "@/lib/skala";
import { useLebar } from "@/lib/ukuran";
import bagan from "./Bagan.module.css";
import gaya from "./BatangSensor.module.css";

type Setelan = "sama" | "scipy";
type Tepi = Record<string, number[][]>;
const TEPI: Record<Setelan, ["even" | "reflect", "even" | "odd9"]> = { sama: ["even", "even"], scipy: ["reflect", "odd9"] };

const TEKS = {
  id: {
    dataset: "Dataset", ujung: "Perlakuan ujung", derau: "Derau tambahan (°C)", sama: "Disamakan", scipy: "Bawaan SciPy",
    dari: "dari", sensor: "sensor", menangBW: "galatnya lebih kecil dengan Butterworth", selisih: "Selisih median", lebihBW: "Butterworth lebih baik", lebihMA: "MA lebih baik",
    median: "median", semua: "Lihat angka tiap sensor",
  },
  en: {
    dataset: "Dataset", ujung: "Record ends", derau: "Added noise (°C)", sama: "Matched", scipy: "SciPy defaults",
    dari: "of", sensor: "sensors", menangBW: "have a smaller error with Butterworth", selisih: "Median difference", lebihBW: "Butterworth better", lebihMA: "MA better",
    median: "median", semua: "See the numbers for every sensor",
  },
};

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const t = s.length >> 1;
  return s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2;
};

/** Batang dari garis nol ke `y`, dengan sudut membulat hanya di ujung datanya. */
function batang(x: number, w: number, nol: number, y: number): string {
  const r = Math.min(3, w / 2, Math.abs(y - nol));
  const s = y < nol ? r : -r;
  return `M${x.toFixed(1)} ${nol.toFixed(1)}V${(y + s).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)}H${(x + w - r).toFixed(1)}Q${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + s).toFixed(1)}V${nol.toFixed(1)}Z`;
}

/** Gambar utama: selisih galat tiap sensor. Mengganti perlakuan ujung membalik arah hampir semua batang. */
export function BatangSensor({ bahasa, judul, teks }: { bahasa: Bahasa; judul: string; teks: string }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [setelan, aturSetelan] = useState<Setelan>("sama");
  const [ke, aturKe] = useState(3);
  const [disorot, aturSorot] = useState<{ dataset: Dataset; i: number } | null>(null);
  const sorot = disorot?.dataset === dataset ? disorot.i : null;
  const [pasang, lebar] = useLebar(660);

  const d = data[dataset] as unknown as { sensor: string[]; sigma: number[]; ma: Tepi; bw: Tepi };
  const n = d.sensor.length;
  // Untung Butterworth (%) tiap sensor pada kedua perlakuan. Urutannya dari perlakuan yang sama, dan tetap saat ujungnya diganti.
  const { nilai, urutan, batasData } = useMemo(() => {
    const beda = (s: Setelan) => d.ma[TEPI[s][0]][ke].map((v, i) => (100 * (v - d.bw[TEPI[s][1]][ke][i])) / v);
    const keduanya = { sama: beda("sama"), scipy: beda("scipy") };
    const semua = [0, ...keduanya.sama, ...keduanya.scipy];
    return { nilai: keduanya, urutan: keduanya.sama.map((_, i) => i).sort((a, b) => keduanya.sama[b] - keduanya.sama[a]), batasData: [Math.min(...semua), Math.max(...semua)] };
  }, [d, ke]);
  const kini = nilai[setelan];
  const menang = kini.filter((v) => v > 0).length;
  const tengah = median(kini);

  const sempit = lebar < 520;
  const tinggi = sempit ? 280 : 300;
  const [kiri, kanan] = [sempit ? 42 : 48, lebar - (sempit ? 52 : 60)];
  const rentang = batasData[1] - batasData[0];
  const [bawah, atas] = [batasData[0] - rentang * 0.16, batasData[1] + rentang * 0.16];
  const y = useMemo(() => linear([bawah, atas], [tinggi - 4, 4]), [bawah, atas, tinggi]);
  const petak = (kanan - kiri) / n;
  const w = Math.min(18, petak * 0.6);
  const x = (k: number) => kiri + petak * k + (petak - w) / 2;

  const isi = useRef<(SVGPathElement | null)[]>([]);
  const garisTengah = useRef<SVGGElement>(null);
  const tujuan = useMemo(() => [...urutan.map((i) => y(kini[i])), y(tengah)], [urutan, kini, tengah, y]);
  const nol = y(0);
  const warna = (p: number) => (p <= nol ? "var(--bw)" : "var(--ma)");
  useDeretGerak(tujuan, (v) => {
    for (let k = 0; k < n; k++) {
      isi.current[k]?.setAttribute("d", batang(x(k), w, nol, v[k]));
      isi.current[k]?.setAttribute("fill", warna(v[k]));
    }
    garisTengah.current?.setAttribute("transform", `translate(0 ${v[n].toFixed(1)})`);
  }, `${dataset}${lebar}`);
  // Gambar pertama ikut dikirim bersama halaman. Nilainya tetap, jadi React tidak pernah menimpa gerak di atas.
  const [mula] = useState(() => ({ batang: tujuan.slice(0, n).map((p, k) => ({ d: batang(x(k), w, nol, p), fill: warna(p) })), tengah: `translate(0 ${tujuan[n].toFixed(1)})` }));

  const tunjuk = (e: React.PointerEvent<SVGSVGElement>) => {
    const k = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - kiri) / petak);
    aturSorot(k >= 0 && k < n ? { dataset, i: k } : null);
  };
  const s = sorot === null ? null : urutan[sorot];

  return (
    <figure className={gaya.bingkai} aria-labelledby="satu-batang">
      <div className={gaya.bacaan} aria-live="polite">
        <p className={gaya.besar}><Ganti teks={String(menang)} /> <span>{t.dari} {n} {t.sensor}</span></p>
        <p className={gaya.sub}>{t.menangBW}</p>
        <p className={gaya.median}>{t.selisih} <strong><Ganti teks={`${angka(bahasa, Math.abs(tengah), 1)}%`} /></strong></p>
        <p className={gaya.sub}><i style={{ background: tengah > 0 ? "var(--bw)" : "var(--ma)" }} /><Ganti teks={tengah > 0 ? t.lebihBW : t.lebihMA} /></p>
      </div>
      <div className={gaya.utama}>
        <Segmen label={t.ujung} nilai={setelan} ubah={aturSetelan} pilihan={[{ nilai: "sama", teks: t.sama }, { nilai: "scipy", teks: t.scipy }]} />
      </div>
      <div className={gaya.tambahan}>
        <Segmen label={t.derau} nilai={String(ke)} ubah={(v) => aturKe(Number(v))} pilihan={d.sigma.map((v, i) => ({ nilai: String(i), teks: ringkas(bahasa, v) }))} />
        <Segmen label={t.dataset} nilai={dataset} ubah={aturDataset} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
      </div>
      <div ref={pasang} className={`${bagan.bagan} ${gaya.gambar}`}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} onPointerMove={tunjuk} onPointerDown={tunjuk} onPointerLeave={() => aturSorot(null)} role="img"
          aria-label={`${menang} ${t.dari} ${n} ${t.sensor} ${t.menangBW}. ${t.selisih} ${angka(bahasa, Math.abs(tengah), 1)}%, ${tengah > 0 ? t.lebihBW : t.lebihMA}.`}>
          {garisBantu(bawah, atas, 5).map((v) => (
            <g key={v}>
              <line x1={kiri} x2={kanan} y1={y(v)} y2={y(v)} stroke="var(--garis)" />
              <text x={kiri - 8} y={y(v)} dy="0.35em" textAnchor="end">{v === 0 ? "0" : `${bertanda(bahasa, v, 0)}%`}</text>
            </g>
          ))}
          <rect x={kiri} y={0} width={kanan - kiri} height={tinggi} fill="transparent" />
          {sorot !== null && <rect x={kiri + petak * sorot} y={y(atas)} width={petak} height={y(bawah) - y(atas)} fill="var(--panel-2)" />}
          <g className={sorot === null ? undefined : gaya.redup}>
            {urutan.map((_, k) => (
              <path key={`${dataset}${k}`} ref={(el) => { isi.current[k] = el; }} d={mula.batang[k]?.d} fill={mula.batang[k]?.fill} className={sorot === k ? gaya.terang : undefined} />
            ))}
          </g>
          <line x1={kiri} x2={kanan} y1={nol} y2={nol} stroke="var(--tinta)" strokeWidth={1.5} />
          <g ref={garisTengah} transform={mula.tengah}>
            <line x1={kiri} x2={kanan + 4} stroke="var(--tinta)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={kanan + 9} y={-3}>{t.median}</text>
            <text x={kanan + 9} y={13} className={bagan.tegas}>{bertanda(bahasa, tengah)}%</text>
          </g>
          <g className={gaya.arah}>
            <path d="M0 9 5 1 10 9Z" transform={`translate(${kiri + 6} 5)`} fill="var(--bw)" />
            <text x={kiri + 22} y={14} className={bagan.tegas}>{t.lebihBW}</text>
            <path d="M0 1 5 9 10 1Z" transform={`translate(${kiri + 6} ${tinggi - 17})`} fill="var(--ma)" />
            <text x={kiri + 22} y={tinggi - 8} className={bagan.tegas}>{t.lebihMA}</text>
          </g>
        </svg>
        {sorot !== null && s !== null && (
          <div className={bagan.keterangan} style={{ left: Math.min(Math.max(x(sorot) + w / 2, 96), lebar - 96), top: kini[s] > 0 ? nol + 12 : nol - 12, transform: `translate(-50%, ${kini[s] > 0 ? "0" : "-100%"})` }}>
            <strong>Sensor {d.sensor[s]}: {bertanda(bahasa, kini[s])}%</strong>
            <span>MA {angka(bahasa, d.ma[TEPI[setelan][0]][ke][s], 3)} °C</span>
            <span>Butterworth {angka(bahasa, d.bw[TEPI[setelan][1]][ke][s], 3)} °C</span>
          </div>
        )}
      </div>
      <figcaption className={gaya.kaki}><strong id="satu-batang">{judul}.</strong> {teks} <Link href={ALAMAT[bahasa].sensor}>{t.semua}</Link></figcaption>
    </figure>
  );
}
