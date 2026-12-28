import { angka, NAMA_DATASET, ringkas, type Bahasa, type Dataset } from "@/lib/bahasa";
import gaya from "./TabelData.module.css";

export type BarisAturan = { filter: "MA" | "Butterworth"; aturan: string; nilai: Record<Dataset, number[]> };

const TEKS = {
  id: { judul: "Kenaikan galat (%) dibanding parameter terbaik, median antarsensor", aturan: "Cara memilih", "Dari sensor lain (sigma diketahui)": "Satu setelan untuk semua sensor", GCV: "GCV", SURE: "SURE", Allan: "Varians Allan terkecil", Sadeghi: "Rumus Sadeghi" } as Record<string, string>,
  en: { judul: "Increase in error (%) over the best parameter, median across sensors", aturan: "How it is chosen", "Dari sensor lain (sigma diketahui)": "One setting for all sensors", GCV: "GCV", SURE: "SURE", Allan: "Smallest Allan variance", Sadeghi: "Sadeghi formula" } as Record<string, string>,
};

export function TabelAturan({ bahasa, sigma, baris }: { bahasa: Bahasa; sigma: number[]; baris: BarisAturan[] }) {
  const t = TEKS[bahasa];
  return (
    <div className={gaya.gulung} tabIndex={0} role="region" aria-label={t.judul}>
      <table className={gaya.tabel}>
        <caption>{t.judul}</caption>
        <thead>
          <tr>
            <th scope="col" rowSpan={2}>Filter</th>
            <th scope="col" rowSpan={2}>{t.aturan}</th>
            {(["intel", "cubems"] as const).map((d) => <th key={d} scope="colgroup" colSpan={sigma.length} className={gaya.kelompok}>{NAMA_DATASET[d]}</th>)}
          </tr>
          <tr>{(["intel", "cubems"] as const).map((d) => sigma.map((s) => <th key={d + s} scope="col">{ringkas(bahasa, s)} °C</th>))}</tr>
        </thead>
        <tbody>
          {baris.map((b, i) => (
            <tr key={i} className={i > 0 && baris[i - 1].filter !== b.filter ? gaya.pisah : undefined}>
              <th scope="row">{i === 0 || baris[i - 1].filter !== b.filter ? b.filter : <span className="hanya-pembaca">{b.filter}</span>}</th>
              <td className={gaya.teks}>{t[b.aturan]}</td>
              {(["intel", "cubems"] as const).map((d) => b.nilai[d].map((v, k) => <td key={d + k} className={v < 10 ? gaya.baik : undefined}>{angka(bahasa, v, 1)}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
