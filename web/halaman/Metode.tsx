import { PetaTepi } from "@/gambar/PetaTepi";
import tabel from "@/gambar/TabelData.module.css";
import { METODE } from "@/isi/metode";
import { Angka } from "@/komponen/Angka";
import { JudulHalaman, Kepala } from "@/komponen/Kepala";
import { Penutup } from "@/komponen/Penutup";
import { Perintah } from "@/komponen/Perintah";
import { Rel } from "@/komponen/Rel";
import { Rumus } from "@/komponen/Rumus";
import type { ReactNode } from "react";
import type { Kunci } from "@/lib/angka";
import type { Bahasa } from "@/lib/bahasa";
import gaya from "./Metode.module.css";

/** Satu bab: judul dan pengantarnya di kiri, isinya di kanan. */
function Bab({ id, judul, teks, children }: { id: string; judul: string; teks?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className={gaya.bab} aria-labelledby={`${id}-judul`}>
      <div className={gaya.kiri}>
        <h2 id={`${id}-judul`}>{judul}</h2>
        {teks && <p>{teks}</p>}
      </div>
      <div className={gaya.kanan}>{children}</div>
    </section>
  );
}

export function Metode({ bahasa }: { bahasa: Bahasa }) {
  const t = METODE[bahasa];
  const A = (k: Kunci, akhir?: string) => <Angka k={k} bahasa={bahasa} akhir={akhir} />;
  const bagian = ["data", "tepi", "rumus", "protokol", "jalan", "tabel"] as const;
  return (
    <>
      <Kepala bahasa={bahasa} halaman="metode" />
      <main id="isi">
        <JudulHalaman judul={t.judul}><p>{t.pengantar}</p></JudulHalaman>
        <Rel judul={bahasa === "id" ? "Isi halaman" : "On this page"} perhentian={bagian.map((id) => ({ id, nama: t[id].pendek }))} />
        <div className="wadah">
          <Bab id="data" judul={t.data.judul} teks={t.data.teks}>
            <div className={gaya.jalur}>
              {t.data.jalur.map((j) => (
                <div key={j.nama}>
                  <h3>{j.nama}</h3>
                  <ol>{j.langkah(A).map(([n, teks], i) => <li key={i}><strong>{n}</strong><span>{teks}</span></li>)}</ol>
                </div>
              ))}
            </div>
            <h3>{t.data.aturanJudul}</h3>
            <ul className={gaya.aturan}>{t.data.aturan.map((f, i) => <li key={i}>{f(A)}</li>)}</ul>
          </Bab>

          <Bab id="tepi" judul={t.tepi.judul} teks={t.tepi.teks}>
            <PetaTepi bahasa={bahasa} />
            <dl className={gaya.daftar}>{t.tepi.filter.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
          </Bab>

          <Bab id="rumus" judul={t.rumus.judul}>
            <ol className={gaya.rumus}>
              {t.rumus.butir.map((r) => (
                <li key={r.nama}>
                  <h3>{r.nama}</h3>
                  <div className={gaya.persamaan} tabIndex={0} role="region" aria-label={r.nama}><Rumus tex={r.tex} blok /></div>
                  <p>{r.teks}</p>
                </li>
              ))}
            </ol>
          </Bab>

          <Bab id="protokol" judul={t.protokol.judul} teks={t.protokol.teks}>
            <ol className={gaya.hipotesis}>
              {t.protokol.baris.map((b) => (
                <li key={b.h}>
                  <h3><span>{b.h}</span>{b.isi}</h3>
                  <p className={gaya.status} data-status={b.dukung}>{b.dukung === "ya" ? t.protokol.ya : t.protokol.sebagian}</p>
                  <dl>
                    <div><dt>{t.protokol.kepala[1]}</dt><dd>{b.syarat}</dd></div>
                    <div><dt>{b.h === "H6" ? (bahasa === "id" ? "Hasil di CU-BEMS" : "Result in CU-BEMS") : t.protokol.kepala[2]}</dt><dd>{b.hasil(A)}</dd></div>
                  </dl>
                </li>
              ))}
            </ol>
            <p>{t.protokol.susulan}</p>
          </Bab>

          <Bab id="jalan" judul={t.jalan.judul} teks={t.jalan.teks}>
            <ol className={gaya.langkah}>
              {t.jalan.langkah.map(([teks, perintah], i) => (
                <li key={i}>
                  <p>{teks}</p>
                  {perintah ? <Perintah teks={perintah} bahasa={bahasa} /> : <a className="tombol" href="/unduh/kode-dan-hasil.zip" download>{t.jalan.tombol}</a>}
                </li>
              ))}
            </ol>
          </Bab>

          <Bab id="tabel" judul={t.tabel.judul} teks={t.tabel.teks}>
            <div className={tabel.gulung} tabIndex={0} role="region" aria-label={`${t.tabel.kepala.join(", ")} (CSV)`}>
              <table className={`${tabel.tabel} ${gaya.unduhan}`}>
                <thead><tr>{t.tabel.kepala.map((k) => <th key={k} scope="col">{k}</th>)}</tr></thead>
                <tbody>
                  {t.tabel.isi.map(([n, arti]) => (
                    <tr key={n}>
                      <th scope="row" className="mono">{n}</th>
                      <td>{arti}</td>
                      <td><a href={`/tabel/intel/${n}.csv`} download>Intel Lab</a> <a href={`/tabel/cubems/${n}.csv`} download>CU-BEMS</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Bab>
        </div>
      </main>
      <Penutup bahasa={bahasa} halaman="metode" />
    </>
  );
}
