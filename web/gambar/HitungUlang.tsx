"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ReducedMotionConfig, spring, useTempoTransition } from "@animate-ui/react/utils/motion";
import sensor from "@/data/sensor.json";
import { Segmen } from "@/komponen/Segmen";
import { angka, bertanda, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import type { TepiBW, TepiMA } from "@/lib/hitung/filter.ts";
import type { Bagian } from "@/lib/hitung/hitung.ts";
import type { Jawaban, Permintaan, Ringkas, Tahap } from "@/lib/hitung/pekerja.ts";
import { useDataset } from "@/lib/dataset";
import { useLebar } from "@/lib/ukuran";
import tabel from "./TabelData.module.css";
import gaya from "./HitungUlang.module.css";

type Python = { derau: number; sama: number[]; scipy: number[]; tengah: number };
export type AcuanPython = Record<Dataset, Python>;
type Klaim = Extract<Jawaban, { jenis: "klaim" }>;

const SIGMA = sensor.intel.sigma;
const TAHAP: Tahap[] = ["unduh", "derau", "sama", "scipy"];

const TEKS = {
  id: {
    dataset: "Dataset", mulai: "Hitung ulang", lagi: "Hitung lagi", batal: "Batalkan", janji: (mb: string) => `Mengunduh ${mb} MB rekaman asli, lalu menghitung sekitar 5–20 detik.`,
    tahap: { unduh: "Unduh rekaman", derau: "Taksir derau", sama: "Ujung sama", scipy: "Bawaan SciPy", pasangan: "Pasangan pilihan" },
    jalan: "Sedang:", kemajuan: "Kemajuan perhitungan",
    cocok: (a: number, b: number) => `${a} dari ${b} angka cocok`, beda: "Selisih terbesar", detik: "detik di perangkat Anda", bacaan: "bacaan", rekaman: "rekaman 6 jam",
    klaim: "Klaim", python: "Program Python", peramban: "Peramban Anda", selisih: "Selisih", sensor: "Sensor memihak Butterworth",
    derau: "Derau sensor", samaBaris: "Keunggulan Butterworth, ujung diperlakukan sama", scipyBaris: "Keunggulan Butterworth, bawaan SciPy", tengahBaris: "Bawaan SciPy, tanpa 30 menit di tiap ujung", median: "median", kepala: "Derau tambahan",
    kosong: "Belum ada hasil. Pilih dataset, lalu tekan Hitung ulang.", tunggu: "Sedang dihitung. Hasilnya muncul di sini.",
    gagalUnduh: "Rekaman gagal diunduh. Periksa koneksi internet, lalu tekan Hitung ulang.", gagalHitung: "Perhitungannya berhenti di tengah jalan. Tutup tab lain yang berat, lalu coba lagi.", lama: "Peramban ini terlalu lama untuk membuka berkasnya. Pakai Chrome, Edge, Firefox, atau Safari versi terbaru.",
    lain: "Coba pasangan perlakuan ujung lain", lainTeks: "Pilih perlakuan ujung untuk tiap filter. Jendela dan frekuensinya dipilih ulang untuk tiap sensor dari sensor-sensor lain, sama seperti di naskah.",
    untukMA: "Ujung untuk MA", untukBW: "Ujung untuk Butterworth", nilai: "Yang dinilai", seluruh: "Seluruh rekaman", tengah: "Tanpa 30 menit di tiap ujung", hitung: "Hitung pasangan ini",
    tepi: { even: "Cermin", odd: "Cermin terbalik", replicate: "Ujung diulang", shrink: "Mengecil", reflect: "Bawaan SciPy", odd9: "Bawaan SciPy" },
    kolom: { derau: "Derau (°C)", jendela: "Jendela MA", ma: "Galat MA (°C)", bw: "Galat Butterworth (°C)", beda: "Keunggulan Butterworth", sensor: "Sensor" }, sesuai: "cocok dengan program Python", tanpaAcuan: "program Python tidak menyimpan hasil pasangan ini",
  },
  en: {
    dataset: "Dataset", mulai: "Recompute", lagi: "Compute again", batal: "Cancel", janji: (mb: string) => `Downloads ${mb} MB of original records, then computes for about 5–20 seconds.`,
    tahap: { unduh: "Download records", derau: "Estimate noise", sama: "Matched ends", scipy: "SciPy defaults", pasangan: "Chosen pair" },
    jalan: "Now:", kemajuan: "Progress of the computation",
    cocok: (a: number, b: number) => `${a} of ${b} numbers match`, beda: "Largest difference", detik: "seconds on your device", bacaan: "readings", rekaman: "6-hour records",
    klaim: "Claim", python: "Python program", peramban: "Your browser", selisih: "Difference", sensor: "Sensors favouring Butterworth",
    derau: "Sensor noise", samaBaris: "Advantage of Butterworth, ends treated alike", scipyBaris: "Advantage of Butterworth, SciPy defaults", tengahBaris: "SciPy defaults, without 30 minutes at each end", median: "median", kepala: "Added noise",
    kosong: "No results yet. Pick a dataset and press Recompute.", tunggu: "Computing. The results will appear here.",
    gagalUnduh: "The records could not be downloaded. Check your connection, then press Recompute.", gagalHitung: "The computation stopped halfway. Close other heavy tabs and try again.", lama: "This browser is too old to open the file. Use a current version of Chrome, Edge, Firefox, or Safari.",
    lain: "Try another pair of end treatments", lainTeks: "Choose how each filter treats the record ends. Windows and frequencies are chosen again for every sensor from the other sensors, as in the manuscript.",
    untukMA: "Ends for the MA", untukBW: "Ends for Butterworth", nilai: "Scored part", seluruh: "Whole record", tengah: "Without 30 minutes at each end", hitung: "Compute this pair",
    tepi: { even: "Mirror", odd: "Inverted mirror", replicate: "Repeated end", shrink: "Shrink", reflect: "SciPy default", odd9: "SciPy default" },
    kolom: { derau: "Noise (°C)", jendela: "MA window", ma: "MA error (°C)", bw: "Butterworth error (°C)", beda: "Advantage of Butterworth", sensor: "Sensors" }, sesuai: "matches the Python program", tanpaAcuan: "the Python program stores no result for this pair",
  },
};

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const t = s.length >> 1;
  return s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2;
};

/** Hasil Python untuk pasangan tepi mana pun, dari data/sensor.json. */
function pythonPasangan(d: Dataset, ma: TepiMA, bw: TepiBW): number[] {
  const s = sensor[d] as unknown as { ma: Record<string, number[][]>; bw: Record<string, number[][]> };
  return SIGMA.map((_, k) => median(s.ma[ma][k].map((v, i) => (100 * (v - s.bw[bw][k][i])) / v)));
}

export function HitungUlang({ bahasa, python, ukuran }: { bahasa: Bahasa; python: AcuanPython; ukuran: Record<Dataset, number> }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [maju, aturMaju] = useState<{ tahap: Tahap; porsi: number } | null>(null);
  const [klaim, aturKlaim] = useState<Partial<Record<Dataset, { hasil: Klaim; detik: number }>>>({});
  const [gagal, aturGagal] = useState<string | null>(null);
  const [tepi, aturTepi] = useState<{ ma: TepiMA; bw: TepiBW; bagian: Bagian }>({ ma: "replicate", bw: "replicate", bagian: "seluruh" });
  const [pasangan, aturPasangan] = useState<{ dataset: Dataset; tepi: typeof tepi; hasil: Ringkas[] } | null>(null);
  const pekerja = useRef<Worker | null>(null);
  const mulai = useRef(0);
  const [pasang, lebar] = useLebar(900);
  const luncur = useTempoTransition(spring.progress);

  useEffect(() => () => pekerja.current?.terminate(), []);

  const batalkan = () => {
    pekerja.current?.terminate();
    pekerja.current = null;
    aturMaju(null);
  };

  const minta = (m: Permintaan) => {
    aturGagal(null);
    if (typeof DecompressionStream === "undefined") {
      aturGagal(t.lama);
      return;
    }
    pekerja.current ??= new Worker(new URL("../lib/hitung/pekerja.ts", import.meta.url), { type: "module" });
    mulai.current = performance.now();
    aturMaju({ tahap: "unduh", porsi: 0 });
    pekerja.current.onerror = () => { aturGagal(t.gagalHitung); batalkan(); };
    pekerja.current.onmessage = ({ data: j }: MessageEvent<Jawaban>) => {
      if (j.jenis === "maju") {
        aturMaju(j);
        return;
      }
      aturMaju(null);
      if (j.jenis === "gagal") aturGagal(j.sebab === "unduh" ? t.gagalUnduh : t.gagalHitung);
      if (j.jenis === "klaim") aturKlaim((v) => ({ ...v, [m.dataset]: { hasil: j, detik: (performance.now() - mulai.current) / 1000 } }));
      if (j.jenis === "pasangan" && m.jenis === "pasangan") aturPasangan({ dataset: m.dataset, tepi: { ma: m.ma, bw: m.bw, bagian: m.bagian }, hasil: j.hasil });
    };
    pekerja.current.postMessage(m);
  };

  const sibuk = maju !== null;
  const urutan: Tahap[] = maju?.tahap === "pasangan" ? ["unduh", "pasangan"] : TAHAP;
  const selesai = klaim[dataset];
  const letak = maju ? (urutan.indexOf(maju.tahap) + maju.porsi) / urutan.length : selesai ? 1 : 0;
  const p = python[dataset];

  type Baris = { nama: string; python: number; sini: number; desimal: number; akhiran: string; sensor?: string };
  const no = bahasa === "id" ? ["4.1", "4.3", "4.4"] : ["III-A", "III-C", "III-D"];
  const persen = (r: Ringkas, acuan: number): Baris => ({ nama: `${ringkas(bahasa, r.sigma)}\u202f°C`, python: acuan, sini: r.selisih, desimal: 4, akhiran: "%", sensor: `${r.menang}/${r.sensor}` });
  const kelompok: { no: string; judul: string; baris: Baris[] }[] = selesai
    ? [
        { no: no[0], judul: t.derau, baris: [{ nama: t.median, python: p.derau, sini: selesai.hasil.derau, desimal: 6, akhiran: "\u202f°C" }] },
        { no: no[1], judul: t.samaBaris, baris: selesai.hasil.sama.map((r, i) => persen(r, p.sama[i])) },
        { no: no[2], judul: t.scipyBaris, baris: selesai.hasil.scipy.map((r, i) => persen(r, p.scipy[i])) },
        { no: no[2], judul: t.tengahBaris, baris: selesai.hasil.tengah.filter((r) => r.sigma === 0.5).map((r) => persen(r, p.tengah)) },
      ]
    : [];
  const baris = kelompok.flatMap((k) => k.baris);
  const sama = (b: Baris) => Math.abs(b.python - b.sini) < 1e-5;
  const terbesar = Math.max(0, ...baris.map((b) => Math.abs(b.python - b.sini)));
  const kecil = (v: number) => (v < 1e-6 ? `< ${ringkas(bahasa, 0.000001).replace("1E-6", bahasa === "id" ? "0,000001" : "0.000001")}` : angka(bahasa, v, 6));
  const nilai = (b: Baris, v: number) => `${b.akhiran === "%" ? bertanda(bahasa, v, b.desimal) : angka(bahasa, v, b.desimal)}${b.akhiran}`;
  const acuanPasangan = pasangan && pasangan.tepi.bagian === "seluruh" ? pythonPasangan(pasangan.dataset, pasangan.tepi.ma, pasangan.tepi.bw) : null;

  return (
    <ReducedMotionConfig>
      <div className={gaya.halaman}>
        <section className={gaya.mulai} aria-label={t.mulai}>
          <div className={gaya.kendali}>
            <Segmen label={t.dataset} nilai={dataset} ubah={(v) => !sibuk && aturDataset(v)} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
            {sibuk
              ? <button type="button" className="tombol tipis" style={{ minHeight: 48 }} onClick={batalkan}>{t.batal}</button>
              : <button type="button" className="tombol" onClick={() => minta({ jenis: "klaim", dataset, sigma: SIGMA })}>{selesai ? t.lagi : t.mulai}</button>}
            <p className={gaya.janji}>{t.janji(angka(bahasa, ukuran[dataset] / 1e6, 1))}</p>
          </div>

          <div className={gaya.lintas} role="progressbar" aria-label={t.kemajuan} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(letak * 100)} aria-valuetext={maju ? `${t.tahap[maju.tahap]} ${Math.round(maju.porsi * 100)}%` : undefined}>
            <div ref={pasang} className={gaya.rel}>
              <motion.span className={gaya.isi} style={{ originX: 0 }} initial={false} animate={{ scaleX: letak }} transition={luncur} />
              {urutan.map((h, i) => <span key={h} className={gaya.stasiun} style={{ left: `${(100 * (i + 1)) / urutan.length}%` }} data-lewat={letak >= (i + 1) / urutan.length - 1e-9 || undefined} />)}
              <motion.span className={gaya.kereta} initial={false} animate={{ x: letak * lebar }} transition={luncur} />
            </div>
            <ol className={gaya.nama} style={{ gridTemplateColumns: `repeat(${urutan.length}, minmax(0, 1fr))` }}>
              {urutan.map((h) => <li key={h} data-kini={maju?.tahap === h || undefined}>{t.tahap[h]}</li>)}
            </ol>
          </div>
          <p className="hanya-pembaca" role="status">{maju ? `${t.jalan} ${t.tahap[maju.tahap]}` : selesai ? t.cocok(baris.filter(sama).length, baris.length) : ""}</p>
          {gagal && <p className={gaya.gagal} role="alert">{gagal}</p>}
          {!selesai && !gagal && <p className={gaya.kosong}>{sibuk ? t.tunggu : t.kosong}</p>}
          {selesai && (
            <>
              <div className={gaya.ringkas}>
                <h2>{t.cocok(baris.filter(sama).length, baris.length)}</h2>
                <p>{t.beda} {kecil(terbesar)}. {angka(bahasa, selesai.detik, 1)} {t.detik}, {angka(bahasa, selesai.hasil.bacaan)} {t.bacaan}, {angka(bahasa, selesai.hasil.rekaman)} {t.rekaman}.</p>
              </div>
              <div className={tabel.gulung} tabIndex={0} role="region" aria-label={t.klaim}>
                <table className={`${tabel.tabel} ${gaya.banding}`}>
                  <thead><tr><th scope="col">{t.kepala}</th><th scope="col">{t.python}</th><th scope="col">{t.peramban}</th><th scope="col">{t.selisih}</th><th scope="col">{t.sensor}</th></tr></thead>
                  {kelompok.map((k) => (
                    <tbody key={k.judul}>
                      <tr><th scope="rowgroup" colSpan={5} className={gaya.kelompok}><span>{k.no}</span>{k.judul}</th></tr>
                      {k.baris.map((b) => (
                        <tr key={b.nama}>
                          <th scope="row">{b.nama}</th>
                          <td>{nilai(b, b.python)}</td>
                          <td className={gaya.sini}>{nilai(b, b.sini)}</td>
                          <td className={sama(b) ? gaya.sama : gaya.lain}>
                            {sama(b) && <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><path d="M2 7l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                            {kecil(Math.abs(b.python - b.sini))}
                          </td>
                          <td>{b.sensor ?? ""}</td>
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </div>
            </>
          )}
        </section>

        <section className={gaya.pasangan} aria-labelledby="pasangan-lain">
          <div className={gaya.kiri}>
            <h2 id="pasangan-lain">{t.lain}</h2>
            <p>{t.lainTeks}</p>
          </div>
          <div className={gaya.panel}>
          <div className={gaya.pilih}>
            <Segmen label={t.untukMA} nilai={tepi.ma} ubah={(ma) => aturTepi((v) => ({ ...v, ma }))} pilihan={(["even", "odd", "replicate", "shrink", "reflect"] as const).map((v) => ({ nilai: v, teks: t.tepi[v] }))} />
            <Segmen label={t.untukBW} nilai={tepi.bw} ubah={(bw) => aturTepi((v) => ({ ...v, bw }))} pilihan={(["even", "odd", "replicate", "shrink", "odd9"] as const).map((v) => ({ nilai: v, teks: t.tepi[v] }))} />
            <Segmen label={t.nilai} nilai={tepi.bagian} ubah={(bagian) => aturTepi((v) => ({ ...v, bagian }))} pilihan={(["seluruh", "tengah"] as const).map((v) => ({ nilai: v, teks: t[v] }))} />
            <button type="button" className="tombol" disabled={sibuk} onClick={() => minta({ jenis: "pasangan", dataset, sigma: SIGMA, ...tepi })}>{t.hitung} ({NAMA_DATASET[dataset]})</button>
          </div>
          {pasangan && (
            <div aria-live="polite">
              <p className={gaya.judulPasangan}>{NAMA_DATASET[pasangan.dataset]}. MA: {t.tepi[pasangan.tepi.ma]}. Butterworth: {t.tepi[pasangan.tepi.bw]}. {t[pasangan.tepi.bagian]}.</p>
              <div className={tabel.gulung} tabIndex={0} role="region" aria-label={t.lain}>
                <table className={tabel.tabel}>
                  <thead><tr>{(["derau", "jendela", "ma", "bw", "beda", "sensor"] as const).map((k) => <th key={k} scope="col">{t.kolom[k]}</th>)}</tr></thead>
                  <tbody>
                    {pasangan.hasil.map((r) => (
                      <tr key={r.sigma}>
                        <th scope="row">{ringkas(bahasa, r.sigma)}</th>
                        <td>{r.jendelaMA}</td>
                        <td>{angka(bahasa, r.rmseMA, 4)}</td>
                        <td>{angka(bahasa, r.rmseBW, 4)}</td>
                        <td><span className={tabel.arah}><i style={{ background: r.selisih >= 0 ? "var(--bw)" : "var(--ma)" }} />{bertanda(bahasa, r.selisih, 2)}%</span></td>
                        <td>{r.menang}/{r.sensor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className={gaya.cocok}>{acuanPasangan ? (acuanPasangan.every((v, i) => Math.abs(v - pasangan.hasil[i].selisih) < 1e-4) ? `✓ ${t.sesuai}` : "") : t.tanpaAcuan}</p>
            </div>
          )}
          </div>
        </section>
      </div>
    </ReducedMotionConfig>
  );
}
