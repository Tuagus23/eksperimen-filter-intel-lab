import { Bingkai } from "@/komponen/Bingkai";
import { bertanda, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import gaya from "./Ketahanan.module.css";

export type SelKetahanan = { beda: number; menang: number; sensor: number } | null;
export type BarisKetahanan = { uji: string; nilai: Record<Dataset, SelKetahanan[]> };

const TEKS = {
  id: {
    judul: "Keunggulan Butterworth saat satu asumsi diubah", ket: "Median antarsensor (%). Di bawahnya: berapa sensor yang memihak Butterworth.", bw: "Butterworth lebih baik", ma: "MA lebih baik", kondisi: "Yang diubah", kosong: "tidak diuji",
    utama: "Tidak ada (kondisi utama)", "derau acuan dikurangkan": "Derau acuan dikurangkan dari galat", "noise hanya pada bacaan asli": "Derau ditambahkan sebelum celah diisi", "kelengkapan minimal 80%": "Hanya rekaman yang lengkapnya minimal 80%",
    "dibulatkan ke 0.1 °C": "Bacaan dibulatkan ke 0,1 °C", "dibulatkan ke 1.0 °C": "Bacaan dibulatkan ke 1 °C", "noise AR(1), phi = 0.5": "Derau berkorelasi 0,5 antarsampel", "noise AR(1), phi = 0.9": "Derau berkorelasi 0,9 antarsampel", "Butterworth orde 1": "Butterworth orde 1", "Butterworth orde 4": "Butterworth orde 4",
  } as Record<string, string>,
  en: {
    judul: "Advantage of Butterworth when one assumption changes", ket: "Median across sensors (%). Below it: how many sensors favour Butterworth.", bw: "Butterworth better", ma: "MA better", kondisi: "What changes", kosong: "not tested",
    utama: "Nothing (main condition)", "derau acuan dikurangkan": "Reference noise subtracted from the error", "noise hanya pada bacaan asli": "Noise added before the gaps are filled", "kelengkapan minimal 80%": "Only records at least 80% complete",
    "dibulatkan ke 0.1 °C": "Readings rounded to 0.1 °C", "dibulatkan ke 1.0 °C": "Readings rounded to 1 °C", "noise AR(1), phi = 0.5": "Noise correlated 0.5 between samples", "noise AR(1), phi = 0.9": "Noise correlated 0.9 between samples", "Butterworth orde 1": "First-order Butterworth", "Butterworth orde 4": "Fourth-order Butterworth",
  } as Record<string, string>,
};

const DATASET = ["intel", "cubems"] as const;
// Skala batang di dalam sel, dalam persen.
const [KIRI, KANAN] = [-2.5, 6.5];
const letak = (v: number) => (100 * (v - KIRI)) / (KANAN - KIRI);

export function TabelKetahanan({ bahasa, sigma, baris }: { bahasa: Bahasa; sigma: number[]; baris: BarisKetahanan[] }) {
  const t = TEKS[bahasa];
  return (
    <Bingkai judul={t.judul} ket={t.ket} kaki={<p className={gaya.kunci}><span><i style={{ background: "var(--bw)" }} />{t.bw}</span><span><i style={{ background: "var(--ma)" }} />{t.ma}</span></p>}>
      <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
        <table className={gaya.tabel}>
          <thead>
            <tr>
              <th scope="col" rowSpan={2}>{t.kondisi}</th>
              {DATASET.map((d) => <th key={d} scope="colgroup" colSpan={sigma.length} className={gaya.kelompok}>{NAMA_DATASET[d]}</th>)}
            </tr>
            <tr>{DATASET.map((d) => sigma.map((s, k) => <th key={d + s} scope="col" className={k === 0 ? gaya.awal : undefined}>{ringkas(bahasa, s)} °C</th>))}</tr>
          </thead>
          <tbody>
            {baris.map((b, i) => (
              <tr key={b.uji} className={i === 0 ? gaya.utama : undefined}>
                <th scope="row">{t[b.uji] ?? b.uji}</th>
                {DATASET.map((d) => b.nilai[d].map((v, k) => (
                  <td key={d + k} className={k === 0 ? gaya.awal : undefined}>
                    {v ? (
                      <>
                        <span className={gaya.batang} aria-hidden="true">
                          <i style={{ left: `${letak(Math.min(0, v.beda))}%`, width: `${letak(Math.max(0, v.beda)) - letak(Math.min(0, v.beda))}%`, background: v.beda >= 0 ? "var(--bw)" : "var(--ma)" }} data-arah={v.beda >= 0 ? "kanan" : "kiri"} />
                          <s style={{ left: `${letak(0)}%` }} />
                        </span>
                        <b>{bertanda(bahasa, v.beda)}</b>
                        <small>{v.menang}/{v.sensor}</small>
                      </>
                    ) : <small>{t.kosong}</small>}
                  </td>
                )))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Bingkai>
  );
}
