import type { Metadata } from "next";
import { Hitung, HITUNG } from "@/halaman/Hitung";

export const metadata: Metadata = { title: HITUNG.id.judul, description: HITUNG.id.ringkasan, alternates: { languages: { id: "/hitung-ulang", en: "/en/recompute" } } };

export default function Halaman() {
  return <Hitung bahasa="id" />;
}
