import { angka, ringkas, type Bahasa } from "@/lib/bahasa";
import gaya from "./TabelBanding.module.css";

export type BarisBanding = { sigma: number; jendela: number; ma: number; bw: number; beda: number; bawah: number; atas: number; menang: number; sensor: number };

const TEKS = {
  id: { derau: "Derau (°C)", jendela: "Jendela MA (sampel)", ma: "Galat MA (°C)", bw: "Galat Butterworth (°C)", beda: "Butterworth lebih baik", sensor: "Sensor", selang: "Titik = median antarsensor. Garis = selang kepercayaan 95%." },
  en: { derau: "Noise (°C)", jendela: "MA window (samples)", ma: "MA error (°C)", bw: "Butterworth error (°C)", beda: "Butterworth better by", sensor: "Sensors", selang: "Dot = median across sensors. Line = 95% confidence interval." },
};

const MAKS = 10;
const letak = (v: number) => `${(100 * v) / MAKS}%`;

/** Tabel utama perbandingan: angka di kiri, selisih dan ketidakpastiannya digambar di kanan. */
export function TabelBanding({ bahasa, judul, baris }: { bahasa: Bahasa; judul: string; baris: BarisBanding[] }) {
  const t = TEKS[bahasa];
  return (
    <figure className={gaya.bingkai}>
      <div className={gaya.gulung} tabIndex={0} role="region" aria-label={`${judul}: ${t.beda}`}>
        <table className={gaya.tabel}>
          <caption>{judul}</caption>
          <thead>
            <tr>
              <th scope="col">{t.derau}</th>
              <th scope="col">{t.jendela}</th>
              <th scope="col">{t.ma}</th>
              <th scope="col">{t.bw}</th>
              <th scope="col">{t.sensor}</th>
              <th scope="col">{t.beda}</th>
              <th scope="col" className={gaya.sumbu} aria-hidden="true">{[0, 5, 10].map((v) => <span key={v} style={{ left: letak(v) }}>{v}%</span>)}</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.sigma}>
                <th scope="row">{ringkas(bahasa, b.sigma)}</th>
                <td>{b.jendela}</td>
                <td>{angka(bahasa, b.ma, 3)}</td>
                <td>{angka(bahasa, b.bw, 3)}</td>
                <td>{b.menang}/{b.sensor}</td>
                <td className={gaya.beda}>{angka(bahasa, b.beda, 1)}%</td>
                <td className={gaya.gambar}>
                  <span className="hanya-pembaca">95%: {angka(bahasa, b.bawah, 1)}–{angka(bahasa, b.atas, 1)}%</span>
                  <div aria-hidden="true">
                    {[0, 5, 10].map((v) => <s key={v} style={{ left: letak(v) }} />)}
                    <i style={{ left: letak(b.bawah), width: letak(b.atas - b.bawah) }} />
                    <b style={{ left: letak(b.beda) }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>{t.selang}</figcaption>
    </figure>
  );
}
