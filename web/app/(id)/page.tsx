import type { Metadata } from "next";
import { Hasil } from "@/halaman/Hasil";
import { HASIL } from "@/isi/hasil";

export const metadata: Metadata = { title: { absolute: HASIL.id.judulTab }, description: HASIL.id.ringkasanTab, alternates: { languages: { id: "/", en: "/en" } } };

export default function Halaman() {
  return <Hasil bahasa="id" />;
}
