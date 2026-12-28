import type { Metadata } from "next";
import { Rujukan } from "@/halaman/Rujukan";
import { RUJUKAN } from "@/halaman/Rujukan";

export const metadata: Metadata = { title: RUJUKAN.en.judul, description: RUJUKAN.en.ringkasan, alternates: { languages: { id: "/rujukan", en: "/en/references" } } };

export default function Halaman() {
  return <Rujukan bahasa="en" />;
}
