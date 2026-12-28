import type { ReactNode } from "react";
import type { IsiBagian, IsiHasil } from "@/isi/hasil";
import type { Kunci } from "@/lib/angka";
import type { Bahasa } from "@/lib/bahasa";
import { Angka } from "./Angka";
import { Buka } from "./Buka";
import gaya from "./Bagian.module.css";

/** Satu perhentian: nomor bagian naskah, klaim, lalu penjelasan dan buktinya berdampingan. Batas hasilnya ada tepat di bawah penjelasan. */
export function Bagian({ id, isi, label, bahasa, gambar }: {
  id: string; isi: IsiBagian; label: IsiHasil["label"]; bahasa: Bahasa; gambar: (ReactNode | null)[];
}) {
  const A = (k: Kunci, akhir?: string) => <Angka k={k} bahasa={bahasa} akhir={akhir} />;
  // Paragraf tanpa gambar ikut kelompok paragraf sebelumnya.
  const kelompok: { teks: number[]; gambar: ReactNode }[] = [];
  isi.teks.forEach((_, i) => {
    if (gambar[i] || kelompok.length === 0) kelompok.push({ teks: [i], gambar: gambar[i] });
    else kelompok[kelompok.length - 1].teks.push(i);
  });
  return (
    <section id={id} className={gaya.bagian} aria-labelledby={`${id}-judul`} data-perhentian>
      <h2 id={`${id}-judul`}><span className={gaya.no}>{isi.no}</span> {isi.judul}</h2>
      {kelompok.map((k, j) => (
        <div key={j} className={gaya.pasangan} data-akhir={j === kelompok.length - 1 || undefined}>
          <div className={gaya.teks}>{k.teks.map((i) => <p key={i}>{isi.teks[i](A)}</p>)}</div>
          <div className={gaya.gambar}>{k.gambar}</div>
          {j === kelompok.length - 1 && (
            <div className={gaya.kaki}>
              <p><strong>{label.catatan}.</strong> {isi.catatan(A)}</p>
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
          )}
        </div>
      ))}
    </section>
  );
}
