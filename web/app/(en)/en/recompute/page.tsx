import type { Metadata } from "next";
import { Hitung, HITUNG } from "@/halaman/Hitung";

export const metadata: Metadata = { title: HITUNG.en.judul, description: HITUNG.en.ringkasan, alternates: { languages: { id: "/hitung-ulang", en: "/en/recompute" } } };

export default function Halaman() {
  return <Hitung bahasa="en" />;
}
