import type { Metadata } from "next";
import { Sensor, SENSOR } from "@/halaman/Sensor";

export const metadata: Metadata = { title: SENSOR.id.judul, description: SENSOR.id.ringkasan, alternates: { languages: { id: "/sensor", en: "/en/sensors" } } };

export default function Halaman() {
  return <Sensor bahasa="id" />;
}
