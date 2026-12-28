"use client";

import { useMemo, useRef, useState } from "react";
import data from "@/data/sensor.json";
import { Segmen } from "@/komponen/Segmen";
import { angka, bertanda, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { useDeretGerak } from "@/lib/gerak";
import { linear } from "@/lib/skala";
import { useDataset } from "@/lib/dataset";
import { useLebar } from "@/lib/ukuran";
import bagan from "./Bagan.module.css";
import gaya from "./DaftarSensor.module.css";

type Setelan = "sama" | "scipy";
type Tepi = Record<string, number[][]>;
type Sensor = { id: string; bacaan: number; derau: number; derau_malam: number | null; derau_jam: (number | null)[]; rekaman: number; kelengkapan: number | null; jendela_terbaik: number | null };
type Baris = Sensor & { ma: number | null; bw: number | null; beda: number | null };
type Kolom = "id" | "derau" | "derau_malam" | "bacaan" | "rekaman" | "kelengkapan" | "jendela_terbaik" | "ma" | "bw" | "beda";

const TEKS = {
  id: {
    ujung: "Perlakuan ujung", sama: "Disamakan", scipy: "Bawaan SciPy", derau: "Derau tambahan (°C)", cari: "Cari sensor", unduh: "Unduh tabel ini (CSV)", kosong: "Tidak ada sensor yang cocok dengan pencarian itu.", hapus: "Hapus pencarian",
    kolom: { id: "Sensor", derau: "Derau (°C)", derau_malam: "Derau malam (°C)", bacaan: "Bacaan", rekaman: "Rekaman 6 jam", kelengkapan: "Kelengkapan", jendela_terbaik: "Jendela terbaik", ma: "Galat MA (°C)", bw: "Galat Butter\u00adworth (°C)", beda: "Keunggulan Butter\u00adworth" } as Record<Kolom, string>,
    kelompok: ["Data asli", "Dengan derau tambahan"], tanpa: "tanpa MA", rinci: "Rincian sensor", jam: "Derau menurut jam (°C)", median: "median semua sensor", ini: "sensor ini", keunggulan: "Keunggulan Butterworth (%) menurut derau tambahan",
    tanpaRekaman: "Sensor ini tidak punya rekaman 6 jam yang cukup lengkap, jadi hanya deraunya yang ditaksir.", banyak: (a: number, b: number) => `${a} dari ${b} sensor`, judul: "Daftar sensor", pukul: "pukul", bw: "Butterworth lebih baik", malb: "MA lebih baik",
  },
  en: {
    ujung: "Record ends", sama: "Matched", scipy: "SciPy defaults", derau: "Added noise (°C)", cari: "Find a sensor", unduh: "Download this table (CSV)", kosong: "No sensor matches that search.", hapus: "Clear search",
    kolom: { id: "Sensor", derau: "Noise (°C)", derau_malam: "Night noise (°C)", bacaan: "Readings", rekaman: "6-hour records", kelengkapan: "Complete\u00adness", jendela_terbaik: "Best window", ma: "MA error (°C)", bw: "Butter\u00adworth error (°C)", beda: "Advantage of Butter\u00adworth" } as Record<Kolom, string>,
    kelompok: ["Original data", "With added noise"], tanpa: "no MA", rinci: "Sensor details", jam: "Noise by hour (°C)", median: "median of all sensors", ini: "this sensor", keunggulan: "Advantage of Butterworth (%) by added noise",
    tanpaRekaman: "This sensor has no 6-hour record that is complete enough, so only its noise is estimated.", banyak: (a: number, b: number) => `${a} of ${b} sensors`, judul: "List of sensors", pukul: "at", bw: "Butterworth better", malb: "MA better",
  },
};

const KOLOM: Kolom[] = ["id", "derau", "derau_malam", "bacaan", "rekaman", "kelengkapan", "jendela_terbaik", "ma", "bw", "beda"];

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const t = s.length >> 1;
  return s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2;
};

function isi(dataset: Dataset, setelan: Setelan, ke: number): Baris[] {
  const d = data[dataset] as unknown as { sensor: string[]; ma: Tepi; bw: Tepi; daftar: Sensor[] };
  const [ta, tb] = setelan === "sama" ? ["even", "even"] : ["reflect", "odd9"];
  return d.daftar.map((s) => {
    const i = d.sensor.indexOf(s.id);
    if (i < 0) return { ...s, ma: null, bw: null, beda: null };
    const [ma, bw] = [d.ma[ta][ke][i], d.bw[tb][ke][i]];
    return { ...s, ma, bw, beda: (100 * (ma - bw)) / ma };
  });
}

/** Derau satu sensor tiap jam (titik) terhadap median semua sensor (garis). */
function JamSensor({ bahasa, s, tengah }: { bahasa: Bahasa; s: Baris; tengah: (number | null)[] }) {
  const t = TEKS[bahasa];
  const [pasang, lebar] = useLebar(300);
  const tinggi = 150;
  const maks = Math.max(0.012, ...s.derau_jam.map((v) => v ?? 0), ...tengah.map((v) => v ?? 0)) * 1.05;
  const x = linear([0, 23], [40, lebar - 6]);
  const y = linear([0, maks], [tinggi - 22, 8]);
  const titik = useRef<(SVGCircleElement | null)[]>([]);
  const tujuan = useMemo(() => s.derau_jam.map((v) => (v === null ? tinggi + 20 : y(v))), [s, maks]); // eslint-disable-line react-hooks/exhaustive-deps
  useDeretGerak(tujuan, (v) => v.forEach((q, i) => titik.current[i]?.setAttribute("cy", q.toFixed(1))), `${lebar}${maks > 0.05}`);
  const bantu = maks > 0.03 ? 0.02 : 0.005;
  return (
    <div>
      <p className={gaya.kecil}>{t.jam}</p>
      <div ref={pasang} className={bagan.bagan}>
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-label={`${t.jam}: ${s.derau_jam.map((v, i) => (v === null ? "" : `${t.pukul} ${i}: ${angka(bahasa, v, 4)}`)).filter(Boolean).join(", ")}`} style={{ overflow: "hidden" }}>
          {Array.from({ length: Math.floor(maks / bantu) + 1 }, (_, i) => i * bantu).map((v) => (
            <g key={v}><line x1={40} x2={lebar} y1={y(v)} y2={y(v)} stroke="var(--garis)" /><text x={34} y={y(v)} dy="0.35em" textAnchor="end">{ringkas(bahasa, Number(v.toFixed(4)))}</text></g>
          ))}
          {[0, 6, 12, 18, 23].map((v) => <text key={v} x={x(v)} y={tinggi - 3} textAnchor={v === 23 ? "end" : "middle"}>{v}</text>)}
          <path d={tengah.map((v, i) => (v === null ? "" : `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).join("")} fill="none" stroke="var(--tinta-3)" strokeWidth={2} />
          {s.derau_jam.map((v, i) => <circle key={i} ref={(el) => { titik.current[i] = el; }} cx={x(i)} r={4.4} fill="var(--tinta)" stroke="var(--panel)" strokeWidth={1.4} />)}
        </svg>
      </div>
      <ul className={bagan.legenda}>
        <li><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4.4" fill="var(--tinta)" /></svg>{t.ini}</li>
        <li><svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke="var(--tinta-3)" strokeWidth="2" /></svg>{t.median}</li>
      </ul>
    </div>
  );
}

export function DaftarSensor({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const [dataset, aturDataset] = useDataset();
  const [setelan, aturSetelan] = useState<Setelan>("sama");
  const [ke, aturKe] = useState(3);
  const [cari, aturCari] = useState("");
  const [urut, aturUrut] = useState<{ kolom: Kolom; naik: boolean }>({ kolom: "id", naik: true });
  const [pilih, aturPilih] = useState<Record<Dataset, string>>({ intel: data.intel.daftar[0].id, cubems: data.cubems.daftar[0].id });

  const rinci = useRef<HTMLElement>(null);
  const buka = (id: string) => {
    aturPilih((v) => ({ ...v, [dataset]: id }));
    // Di layar sempit rinciannya berada di atas tabel, jadi pembaca dibawa ke sana.
    if (window.matchMedia("(max-width: 1080px)").matches) rinci.current?.scrollIntoView({ block: "start" });
  };

  const semua = useMemo(() => isi(dataset, setelan, ke), [dataset, setelan, ke]);
  const tampil = useMemo(() => {
    const arah = urut.naik ? 1 : -1;
    const nilai = (b: Baris) => (urut.kolom === "id" ? semua.indexOf(b) : (b[urut.kolom] as number | null));
    return semua.filter((b) => b.id.toLowerCase().includes(cari.trim().toLowerCase())).sort((a, b) => {
      const [p, q] = [nilai(a), nilai(b)];
      return p === null ? 1 : q === null ? -1 : arah * (p - q);
    });
  }, [semua, urut, cari]);
  const tengahJam = useMemo(() => Array.from({ length: 24 }, (_, h) => {
    const v = semua.map((s) => s.derau_jam[h]).filter((q): q is number => q !== null);
    return v.length ? median(v) : null;
  }), [semua]);
  const sigma = data[dataset].sigma;
  const s = semua.find((b) => b.id === pilih[dataset])!;
  const menurutDerau = sigma.map((_, k) => isi(dataset, setelan, k).find((b) => b.id === s.id)!.beda);
  const batas = Math.max(8, ...menurutDerau.map((v) => Math.abs(v ?? 0)));
  // Batang kecil di kolom terakhir: satu skala untuk semua baris, dari selisih terkecil sampai terbesar di tabel ini.
  const beda = semua.map((b) => b.beda ?? 0);
  const [kiriBeda, kananBeda] = [Math.min(0, ...beda), Math.max(0, ...beda)];
  const letak = (v: number) => (100 * (v - kiriBeda)) / (kananBeda - kiriBeda);

  const sel = (b: Baris, k: Kolom): string => {
    const v = b[k];
    if (v === null) return "–";
    switch (k) {
      case "id": return b.id;
      case "derau": case "derau_malam": return angka(bahasa, v as number, 4);
      case "bacaan": case "rekaman": return angka(bahasa, v as number);
      case "kelengkapan": return `${angka(bahasa, 100 * (v as number))}%`;
      case "jendela_terbaik": return v === 1 ? t.tanpa : String(v);
      case "beda": return `${bertanda(bahasa, v as number)}%`;
      default: return angka(bahasa, v as number, 3);
    }
  };

  const unduh = () => {
    const kepala = ["sensor", "noise_c", "night_noise_c", "readings", "records_6h", "completeness", "best_ma_window", `rmse_ma_c_at_${sigma[ke]}`, `rmse_butterworth_c_at_${sigma[ke]}`, "butterworth_advantage_percent"];
    const teks = [kepala, ...tampil.map((b) => KOLOM.map((k) => b[k] ?? ""))].map((b) => b.join(",")).join("\n");
    const tautan = document.createElement("a");
    tautan.href = URL.createObjectURL(new Blob([teks], { type: "text/csv" }));
    tautan.download = `sensor_${dataset}_${setelan}_${sigma[ke]}.csv`;
    tautan.click();
    setTimeout(() => URL.revokeObjectURL(tautan.href), 1000);
  };

  return (
    <div className={gaya.halaman}>
      <div className={gaya.kendali}>
        <Segmen label="Dataset" nilai={dataset} ubah={(v) => { aturDataset(v); aturCari(""); }} pilihan={(["intel", "cubems"] as const).map((v) => ({ nilai: v, teks: NAMA_DATASET[v] }))} />
        <Segmen label={t.derau} nilai={String(ke)} ubah={(v) => aturKe(Number(v))} pilihan={sigma.map((v, i) => ({ nilai: String(i), teks: ringkas(bahasa, v) }))} />
        <Segmen label={t.ujung} nilai={setelan} ubah={aturSetelan} pilihan={[{ nilai: "sama", teks: t.sama }, { nilai: "scipy", teks: t.scipy }]} />
      </div>

      <div className={gaya.isi}>
        <aside ref={rinci} className={gaya.rinci} aria-label={t.rinci} aria-live="polite">
          <h2>Sensor {s.id}</h2>
          <dl>
            {(["derau", "derau_malam", "bacaan", "rekaman", "jendela_terbaik"] as const).map((k) => <div key={k}><dt>{t.kolom[k]}</dt><dd>{sel(s, k)}</dd></div>)}
          </dl>
          <JamSensor bahasa={bahasa} s={s} tengah={tengahJam} />
          {s.beda === null ? <p className={gaya.kecil}>{t.tanpaRekaman}</p> : (
            <div>
              <p className={gaya.kecil}>{t.keunggulan}</p>
              <ol className={gaya.batang}>
                {menurutDerau.map((v, k) => v !== null && (
                  <li key={k} data-kini={k === ke || undefined}>
                    <span>{ringkas(bahasa, sigma[k])}</span>
                    <span className={gaya.jalur}><i style={{ background: v >= 0 ? "var(--bw)" : "var(--ma)", transform: `scaleX(${(v / batas).toFixed(3)})` }} /></span>
                    <span>{bertanda(bahasa, v)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </aside>

        <div className={gaya.daftar}>
          <div className={gaya.alat}>
            <label className={gaya.cari}><span>{t.cari}</span><input type="search" value={cari} onChange={(e) => aturCari(e.target.value)} placeholder={dataset === "intel" ? "17" : "L5z4"} /></label>
            <p role="status">{t.banyak(tampil.length, semua.length)}</p>
            <button type="button" className="tombol tipis" onClick={unduh}>{t.unduh}</button>
          </div>
          {tampil.length === 0 ? (
            <p className={gaya.kosong}>{t.kosong} <button type="button" onClick={() => aturCari("")}>{t.hapus}</button></p>
          ) : (
            <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
              <table>
                <caption className="hanya-pembaca">{t.judul}, {NAMA_DATASET[dataset]}</caption>
                <thead>
                  <tr className={gaya.kelompok}><td /><th scope="colgroup" colSpan={6}>{t.kelompok[0]}</th><th scope="colgroup" colSpan={3}>{t.kelompok[1]} {ringkas(bahasa, sigma[ke])}{"\u202f"}°C</th></tr>
                  <tr>
                    {KOLOM.map((k) => (
                      <th key={k} scope="col" aria-sort={urut.kolom === k ? (urut.naik ? "ascending" : "descending") : undefined}>
                        <button type="button" onClick={() => aturUrut((u) => ({ kolom: k, naik: u.kolom === k ? !u.naik : k === "id" }))}>
                          {t.kolom[k]}
                          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M5 1v9M1.5 6.5 5 10l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ transform: urut.kolom === k && urut.naik ? "rotate(180deg)" : undefined, transformOrigin: "center" }} /></svg>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tampil.map((b) => (
                    <tr key={b.id} data-pilih={b.id === s.id || undefined} onClick={() => buka(b.id)}>
                      <th scope="row"><button type="button" aria-pressed={b.id === s.id}>{b.id}</button></th>
                      {KOLOM.slice(1).map((k) => (
                        <td key={k}>{k === "beda" && b.beda !== null ? <span className={gaya.arah}><span title={b.beda >= 0 ? t.bw : t.malb}><i style={{ background: b.beda >= 0 ? "var(--bw)" : "var(--ma)", left: `${letak(Math.min(0, b.beda))}%`, width: `${letak(Math.max(0, b.beda)) - letak(Math.min(0, b.beda))}%` }} /><s style={{ left: `${letak(0)}%` }} /></span>{sel(b, k)}</span> : sel(b, k)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
