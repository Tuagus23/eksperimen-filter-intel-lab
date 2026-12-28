import type { Metadata } from "next";
import { Rujukan } from "@/halaman/Rujukan";
import { RUJUKAN } from "@/halaman/Rujukan";

export const metadata: Metadata = { title: RUJUKAN.id.judul, description: RUJUKAN.id.ringkasan, alternates: { languages: { id: "/rujukan", en: "/en/references" } } };

export default function Halaman() {
  return <Rujukan bahasa="id" />;
}
