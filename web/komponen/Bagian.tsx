import type { ReactNode } from "react";
import type { IsiBagian, IsiHasil } from "@/isi/hasil";
import type { Kunci } from "@/lib/angka";
import type { Bahasa } from "@/lib/bahasa";
import { Angka } from "./Angka";
import { Buka } from "./Buka";
import gaya from "./Bagian.module.css";

/** Satu perhentian: nomor bagian naskah, klaim, bukti, cara menghitung, dan batasnya. */
export function Bagian({ id, isi, label, bahasa, gambar }: {
  id: string; isi: IsiBagian; label: IsiHasil["label"]; bahasa: Bahasa; gambar: (ReactNode | null)[];
}) {
  const A = (k: Kunci, akhir?: string) => <Angka k={k} bahasa={bahasa} akhir={akhir} />;
  return (
    <section id={id} className={gaya.bagian} aria-labelledby={`${id}-judul`} data-perhentian>
      <h2 id={`${id}-judul`}><span className={gaya.no}>{isi.no}</span> {isi.judul}</h2>
      {isi.teks.map((t, i) => (
        <div key={i} className={gaya.pasangan}>
          <p>{t(A)}</p>
          {gambar[i] && <div className={gaya.gambar}>{gambar[i]}</div>}
        </div>
      ))}
      <div className={gaya.kaki}>
        <p className={gaya.catatan}><strong>{label.catatan}.</strong> {isi.catatan(A)}</p>
        <Buka judul={label.cara}>
          <ol className={gaya.langkah}>{isi.cara.map((t, i) => <li key={i}>{t(A)}</li>)}</ol>
          <p className={gaya.tabel}>
            {label.tabel}:{" "}
            {isi.tabel.map((n) => (
              <span key={n}><span className="mono">{n}</span> (<a href={`/tabel/intel/${n}.csv`} download>Intel Lab</a>, <a href={`/tabel/cubems/${n}.csv`} download>CU-BEMS</a>)</span>
            ))}
          </p>
        </Buka>
      </div>
    </section>
  );
}
