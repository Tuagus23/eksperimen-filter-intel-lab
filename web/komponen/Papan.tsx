import type { Kunci } from "@/lib/angka";
import type { Bahasa } from "@/lib/bahasa";
import { Angka } from "./Angka";
import { Panah } from "./Lambang";
import gaya from "./Papan.module.css";

export type BarisPapan = {
  /** Nomor bagian di naskah. */
  no: string;
  ke: string;
  klaim: string;
  intel: Kunci;
  cubems: Kunci;
  /** Benar jika angkanya dihitung ulang dari rekaman asli di halaman "Hitung ulang". */
  hitung: boolean;
};

export type IsiPapan = { judul: string; naskah: string; klaim: string; hitung: string; tabel: string; petunjuk: string; baris: BarisPapan[] };

function Tanda({ penuh }: { penuh: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={gaya.tanda}>
      <circle cx="6" cy="6" r="4.75" fill={penuh ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** Papan keberangkatan: tiap baris satu klaim, dengan nomor bagian naskah, angkanya, dan jalan ke buktinya di halaman ini. */
export function Papan({ isi, bahasa }: { isi: IsiPapan; bahasa: Bahasa }) {
  return (
    <section className={`${gaya.papan} gelap`} aria-labelledby="papan-judul">
      <div className={gaya.kepala}>
        <h2 id="papan-judul">{isi.judul}</h2>
        <p>{isi.petunjuk}</p>
      </div>
      <table role="table" className={gaya.tabel} aria-labelledby="papan-judul">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">{isi.naskah}</th>
            <th role="columnheader" scope="col">{isi.klaim}</th>
            <th role="columnheader" scope="col">Intel Lab</th>
            <th role="columnheader" scope="col">CU-BEMS</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {isi.baris.map((b, i) => (
            <tr role="row" key={i}>
              <th role="rowheader" scope="row" className={gaya.no}>{b.no}<Tanda penuh={b.hitung} /></th>
              <td role="cell" className={gaya.klaim}>
                <a href={`#${b.ke}`}>{b.klaim}<Panah arah="bawah" /></a>
              </td>
              <td role="cell" className={gaya.nilai} data-label="Intel Lab">
                <Tanda penuh={b.hitung} /><Angka k={b.intel} bahasa={bahasa} />
              </td>
              <td role="cell" className={gaya.nilai} data-label="CU-BEMS"><Angka k={b.cubems} bahasa={bahasa} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={gaya.kunci}>
        <span><Tanda penuh />{isi.hitung}</span>
        <span><Tanda penuh={false} />{isi.tabel}</span>
      </p>
    </section>
  );
}
