import type { Metadata } from "next";
import { Sensor, SENSOR } from "@/halaman/Sensor";

export const metadata: Metadata = { title: SENSOR.en.judul, description: SENSOR.en.ringkasan, alternates: { languages: { id: "/sensor", en: "/en/sensors" } } };

export default function Halaman() {
  return <Sensor bahasa="en" />;
}
