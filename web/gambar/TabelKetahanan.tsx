import { bertanda, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import gaya from "./TabelData.module.css";

export type SelKetahanan = { beda: number; menang: number; sensor: number } | null;
export type BarisKetahanan = { uji: string; nilai: Record<Dataset, SelKetahanan[]> };

const TEKS = {
  id: {
    judul: "Keunggulan Butterworth (%) saat satu asumsi diubah; di bawahnya, sensor yang memihak Butterworth", kondisi: "Yang diubah", kosong: "tidak diuji",
    utama: "Tidak ada (kondisi utama)", "derau acuan dikurangkan": "Derau acuan dikurangkan dari galat", "noise hanya pada bacaan asli": "Derau ditambahkan sebelum celah diisi", "kelengkapan minimal 80%": "Hanya rekaman yang lengkapnya minimal 80%",
    "dibulatkan ke 0.1 °C": "Bacaan dibulatkan ke 0,1 °C", "dibulatkan ke 1.0 °C": "Bacaan dibulatkan ke 1 °C", "noise AR(1), phi = 0.5": "Derau berkorelasi 0,5 antarsampel", "noise AR(1), phi = 0.9": "Derau berkorelasi 0,9 antarsampel", "Butterworth orde 1": "Butterworth orde 1", "Butterworth orde 4": "Butterworth orde 4",
  } as Record<string, string>,
  en: {
    judul: "Advantage of Butterworth (%) when one assumption changes; below it, the sensors favouring Butterworth", kondisi: "What changes", kosong: "not tested",
    utama: "Nothing (main condition)", "derau acuan dikurangkan": "Reference noise subtracted from the error", "noise hanya pada bacaan asli": "Noise added before the gaps are filled", "kelengkapan minimal 80%": "Only records at least 80% complete",
    "dibulatkan ke 0.1 °C": "Readings rounded to 0.1 °C", "dibulatkan ke 1.0 °C": "Readings rounded to 1 °C", "noise AR(1), phi = 0.5": "Noise correlated 0.5 between samples", "noise AR(1), phi = 0.9": "Noise correlated 0.9 between samples", "Butterworth orde 1": "First-order Butterworth", "Butterworth orde 4": "Fourth-order Butterworth",
  } as Record<string, string>,
};

export function TabelKetahanan({ bahasa, sigma, baris }: { bahasa: Bahasa; sigma: number[]; baris: BarisKetahanan[] }) {
  const t = TEKS[bahasa];
  return (
    <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
      <table className={gaya.tabel}>
        <caption>{t.judul}</caption>
        <thead>
          <tr>
            <th scope="col" rowSpan={2}>{t.kondisi}</th>
            {(["intel", "cubems"] as const).map((d) => <th key={d} scope="colgroup" colSpan={sigma.length} className={gaya.kelompok}>{NAMA_DATASET[d]}</th>)}
          </tr>
          <tr>{(["intel", "cubems"] as const).map((d) => sigma.map((s) => <th key={d + s} scope="col">{ringkas(bahasa, s)}<span className={gaya.satuan}> °C</span></th>))}</tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.uji}>
              <th scope="row" className={gaya.teks}>{t[b.uji] ?? b.uji}</th>
              {(["intel", "cubems"] as const).map((d) => b.nilai[d].map((v, k) => (
                <td key={d + k}>
                  {v ? <><span className={gaya.arah}><i style={{ background: v.beda >= 0 ? "var(--bw)" : "var(--ma)" }} />{bertanda(bahasa, v.beda)}</span><small>{v.menang}/{v.sensor}</small></> : <small>{t.kosong}</small>}
                </td>
              )))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
