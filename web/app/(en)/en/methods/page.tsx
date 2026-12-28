import type { Metadata } from "next";
import { Metode } from "@/halaman/Metode";
import { METODE } from "@/isi/metode";

export const metadata: Metadata = { title: METODE.en.judul, description: METODE.en.ringkasan, alternates: { languages: { id: "/metode", en: "/en/methods" } } };

export default function Halaman() {
  return <Metode bahasa="en" />;
}
