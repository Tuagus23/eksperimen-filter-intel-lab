import Link from "next/link";
import { ALAMAT, type Bahasa, type Halaman } from "@/lib/bahasa";
import { ukuranBerkas } from "@/lib/berkas";
import { Panah } from "./Lambang";

const TEKS = {
  id: {
    ajakan: "Masih ragu dengan satu angka? Hitung sendiri.",
    ajakanUnduh: "Kode dan semua tabelnya bisa Anda bawa pulang.",
    tombol: "Hitung ulang",
    unduh: "Unduh kode dan semua tabel",
    anonim: "Halaman pendamping naskah, untuk penelaah jurnal. Identitas penulis sengaja tidak ditampilkan.",
    data: "Data:",
    dkk: "dkk.",
    privasi: "Tidak ada data Anda yang dikirim ke server; semua perhitungan berjalan di peramban.",
  },
  en: {
    ajakan: "Still doubt a number? Compute it yourself.",
    ajakanUnduh: "Take the code and all tables with you.",
    tombol: "Recompute",
    unduh: "Download the code and all tables",
    anonim: "Companion page to the manuscript, for journal reviewers. The authors’ identity is withheld on purpose.",
    data: "Data:",
    dkk: "et al.",
    privasi: "Nothing you do here is sent to a server; every calculation runs in your browser.",
  },
};

export function Penutup({ bahasa, halaman }: { bahasa: Bahasa; halaman: Halaman }) {
  const t = TEKS[bahasa];
  return (
    <footer className="penutup">
      <div className="wadah">
        <div className="penutup-ajakan">
          <h2>{halaman === "hitung" ? t.ajakanUnduh : t.ajakan}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {halaman !== "hitung" && <Link className="tombol" href={ALAMAT[bahasa].hitung}>{t.tombol}<Panah /></Link>}
            <a className="tombol tipis" style={{ minHeight: 48 }} href="/unduh/kode-dan-hasil.zip" download>{t.unduh}<span style={{ fontWeight: 450 }}>ZIP, {Math.round(ukuranBerkas("unduh/kode-dan-hasil.zip") / 1024)} KB</span></a>
          </div>
        </div>
        <div className="penutup-catatan">
          <p>{t.anonim}</p>
          <p>
            {t.data} <a href="http://db.csail.mit.edu/labdata/labdata.html" rel="noreferrer">Intel Lab Data</a> (Bodik {t.dkk}, 2004), <a href="https://doi.org/10.6084/m9.figshare.11726517" rel="noreferrer">CU-BEMS</a> (Pipattanasomporn {t.dkk}, 2020). {t.privasi}
          </p>
        </div>
      </div>
    </footer>
  );
}
