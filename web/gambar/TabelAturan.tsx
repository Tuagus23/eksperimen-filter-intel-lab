import { Bingkai } from "@/komponen/Bingkai";
import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import { tangga } from "@/lib/warna";
import gaya from "./Petak.module.css";

export type BarisAturan = { filter: "MA" | "Butterworth"; aturan: string; nilai: Record<Dataset, number[]> };

const TEKS = {
  id: { judul: "Kenaikan galat dibanding parameter terbaik", ket: "Persen, median antarsensor. Angka tebal: rugi di bawah 10%.", aturan: "Cara memilih", derau: "Derau tambahan (°C)", gelap: "makin gelap, makin besar ruginya", "Dari sensor lain (sigma diketahui)": "Satu setelan untuk semua sensor", GCV: "GCV", SURE: "SURE", Allan: "Varians Allan terkecil", Sadeghi: "Rumus Sadeghi" } as Record<string, string>,
  en: { judul: "Increase in error over the best parameter", ket: "Percent, median across sensors. Bold: a loss below 10%.", aturan: "How it is chosen", derau: "Added noise (°C)", gelap: "darker means a larger loss", "Dari sensor lain (sigma diketahui)": "One setting for all sensors", GCV: "GCV", SURE: "SURE", Allan: "Smallest Allan variance", Sadeghi: "Sadeghi formula" } as Record<string, string>,
};
const BATAS = [3, 6, 10, 20, 30, 50, 80];
const DATASET = ["intel", "cubems"] as const;

export function TabelAturan({ bahasa, sigma, baris }: { bahasa: Bahasa; sigma: number[]; baris: BarisAturan[] }) {
  const t = TEKS[bahasa];
  return (
    <Bingkai judul={t.judul} ket={t.ket} kaki={
      <p className={gaya.kunci}>
        <span><b>{[1, 4, 8, 15, 25, 40, 60].map((v) => <i key={v} style={tangga("bw", v, BATAS)} />)}</b>Butterworth</span>
        <span><b>{[1, 4, 8, 15, 25, 40, 60].map((v) => <i key={v} style={tangga("ma", v, BATAS)} />)}</b>Moving Average</span>
        <span>{t.gelap}</span>
      </p>
    }>
      <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
        <table className={`${gaya.petak} ${gaya.aturan}`}>
          <thead>
            <tr>
              <th scope="col" rowSpan={2}>{t.aturan}</th>
              {DATASET.map((d) => <th key={d} scope="colgroup" colSpan={sigma.length} className={gaya.dataset}>{NAMA_DATASET[d]}</th>)}
            </tr>
            <tr>{DATASET.map((d) => sigma.map((s, k) => <th key={d + s} scope="col" className={k === 0 && d === "cubems" ? gaya.awal : undefined}>{ringkas(bahasa, s)}<span className={gaya.satuan}> °C</span></th>))}</tr>
          </thead>
          {(["Butterworth", "MA"] as const).map((f) => (
            <tbody key={f}>
              <tr><th scope="rowgroup" colSpan={1 + 2 * sigma.length} className={gaya.kelompok}>{f === "MA" ? "Moving Average" : f}</th></tr>
              {baris.filter((b) => b.filter === f).map((b) => (
                <tr key={b.aturan}>
                  <th scope="row">{t[b.aturan]}</th>
                  {DATASET.map((d) => b.nilai[d].map((v, k) => (
                    <td key={d + k} className={`${v < 10 ? gaya.tebal : gaya.biasa} ${k === 0 && d === "cubems" ? gaya.awal : ""}`}><span style={tangga(f === "MA" ? "ma" : "bw", v, BATAS)}>{angka(bahasa, v, 1)}</span></td>
                  )))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </Bingkai>
  );
}
