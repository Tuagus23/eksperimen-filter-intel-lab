import { HitungUlang, type AcuanPython } from "@/gambar/HitungUlang";
import { JudulHalaman, Kepala } from "@/komponen/Kepala";
import { Penutup } from "@/komponen/Penutup";
import type { Bahasa, Dataset } from "@/lib/bahasa";
import { ukuranBerkas } from "@/lib/berkas";
import { baris, dariBerkas } from "@/lib/tabel";
import gaya from "./Hitung.module.css";

export const HITUNG = {
  id: {
    judul: "Hitung ulang hasil utamanya",
    ringkasan: "Peramban mengunduh rekaman asli, menjalankan kedua filter, lalu mencocokkan hasilnya dengan program Python.",
    pengantar: "Peramban Anda mengunduh rekaman yang dipakai naskah, menjalankan kedua filter pada semua sensor, lalu mencocokkan hasilnya dengan keluaran program Python.",
    caraJudul: "Mengapa kecocokannya berarti",
    cara: [
      ["Ditulis terpisah", "Filter, kebijakan tepi, penaksir derau, dan pemilihan parameternya ditulis ulang dalam TypeScript, tanpa SciPy. Kesalahan di satu program tidak otomatis terulang di program lain."],
      ["Mulai dari bacaan sensor", "Berkas yang diunduh berisi bacaan asli, belum berisi hasil. Angka Python baru dipakai pada langkah terakhir sebagai pembanding."],
      ["Tanpa angka acak", "Galat harapannya dihitung eksak dari bobot filter, jadi hasilnya sama setiap kali dijalankan dan di perangkat mana pun."],
      ["Yang tidak dihitung di sini", "Selang kepercayaan, nilai p, dan uji GCV memakai bilangan acak dari NumPy. Hasilnya ada di tabel unduhan dan bisa diulang dengan program Python."],
    ],
  },
  en: {
    judul: "Recompute the main results",
    ringkasan: "Your browser downloads the original records, runs both filters, and compares the results with the Python program.",
    pengantar: "Your browser downloads the records used in the manuscript, runs both filters on every sensor, and compares the results with the output of the Python program.",
    caraJudul: "Why a match means something",
    cara: [
      ["Written separately", "The filters, end treatments, noise estimator, and parameter choice are rewritten in TypeScript, without SciPy. A mistake in one program is not carried over to the other by itself."],
      ["Starts from sensor readings", "The downloaded file holds original readings and no results. The Python numbers enter only at the last step, as the comparison."],
      ["No random numbers", "The expected error is computed exactly from the filter weights, so the result is the same on every run and every device."],
      ["Not computed here", "Confidence intervals, p-values, and the GCV tests rely on random numbers from NumPy. They are in the downloadable tables and can be repeated with the Python program."],
    ],
  },
};

const python = (d: Dataset): AcuanPython[Dataset] => ({
  derau: dariBerkas("ringkasan", [d, "e1", "tenang", "median"]),
  sama: baris(d, "e4_per_sigma", { kebijakan: "keduanya even" }).map((b) => b.selisih_median_persen as number),
  scipy: baris(d, "e4_per_sigma", { kebijakan: "bawaan SciPy" }).map((b) => b.selisih_median_persen as number),
  tengah: dariBerkas("ringkasan", [d, "e4", "bawaan_scipy_tanpa_ujung", "selisih_median_persen"]),
});

export function Hitung({ bahasa }: { bahasa: Bahasa }) {
  const t = HITUNG[bahasa];
  return (
    <>
      <Kepala bahasa={bahasa} halaman="hitung" />
      <main id="isi">
        <JudulHalaman judul={t.judul}><p>{t.pengantar}</p></JudulHalaman>
        <div className="wadah">
        <HitungUlang bahasa={bahasa} python={{ intel: python("intel"), cubems: python("cubems") }} ukuran={{ intel: ukuranBerkas("rekaman/intel.bin"), cubems: ukuranBerkas("rekaman/cubems.bin") }} />
        <section className={gaya.cara} aria-labelledby="cara-judul">
          <h2 id="cara-judul">{t.caraJudul}</h2>
          <dl>{t.cara.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </section>
        </div>
      </main>
      <Penutup bahasa={bahasa} halaman="hitung" />
    </>
  );
}
