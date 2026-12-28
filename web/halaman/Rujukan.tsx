import { DaftarRujukan } from "@/gambar/DaftarRujukan";
import { JudulHalaman, Kepala } from "@/komponen/Kepala";
import { Penutup } from "@/komponen/Penutup";
import type { Bahasa } from "@/lib/bahasa";

export const RUJUKAN = {
  id: {
    judul: "Rujukan dan buktinya",
    ringkasan: "Untuk tiap rujukan: apa yang dikutip, kalimat atau isi sumbernya yang mendukung, dan seberapa banyak sumbernya dibaca.",
    pengantar: "Untuk tiap rujukan tertulis apa yang dikutip naskah, isi sumbernya yang mendukung, dan seberapa banyak sumber itu dibaca. Tanda petik berarti kutipan langsung. Nomornya mengikuti daftar pustaka naskah.",
  },
  en: {
    judul: "References and their evidence",
    ringkasan: "For each reference: what it is cited for, what the source says, and how much of the source was read.",
    pengantar: "Each entry states what the manuscript cites, what the source says, and how much of the source was read. Quotation marks mean a direct quote. The numbers follow the reference list of the English manuscript.",
  },
};

export function Rujukan({ bahasa }: { bahasa: Bahasa }) {
  return (
    <>
      <Kepala bahasa={bahasa} halaman="rujukan" />
      <main id="isi">
        <JudulHalaman judul={RUJUKAN[bahasa].judul}><p>{RUJUKAN[bahasa].pengantar}</p></JudulHalaman>
        <div className="wadah"><DaftarRujukan bahasa={bahasa} /></div>
      </main>
      <Penutup bahasa={bahasa} halaman="rujukan" />
    </>
  );
}
