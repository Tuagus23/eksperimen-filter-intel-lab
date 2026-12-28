import { DaftarSensor } from "@/gambar/DaftarSensor";
import { Angka } from "@/komponen/Angka";
import { JudulHalaman, Kepala } from "@/komponen/Kepala";
import { Penutup } from "@/komponen/Penutup";
import type { Bahasa } from "@/lib/bahasa";

export const SENSOR = {
  id: { judul: "Angka tiap sensor", ringkasan: "Derau, kelengkapan, dan galat kedua filter untuk setiap sensor Intel Lab dan CU-BEMS." },
  en: { judul: "Numbers for every sensor", ringkasan: "Noise, completeness, and the error of both filters for every Intel Lab and CU-BEMS sensor." },
};

export function Sensor({ bahasa }: { bahasa: Bahasa }) {
  const A = (k: Parameters<typeof Angka>[0]["k"]) => <Angka k={k} bahasa={bahasa} />;
  return (
    <>
      <Kepala bahasa={bahasa} halaman="sensor" />
      <main id="isi">
        <JudulHalaman judul={SENSOR[bahasa].judul}>
          {bahasa === "id"
            ? <p>Derau ditaksir untuk {A("derau.sensor.intel")} sensor Intel Lab dan {A("derau.sensor.cubems")} sensor CU-BEMS. Filter diuji pada {A("rekaman.sensor.intel")} dan {A("rekaman.sensor.cubems")} sensor yang rekamannya cukup lengkap. Tekan satu baris untuk melihat rinciannya, atau judul kolom untuk mengurutkan.</p>
            : <p>Noise is estimated for {A("derau.sensor.intel")} Intel Lab and {A("derau.sensor.cubems")} CU-BEMS sensors. The filters are tested on the {A("rekaman.sensor.intel")} and {A("rekaman.sensor.cubems")} sensors whose records are complete enough. Press a row for its details, or a column heading to sort.</p>}
        </JudulHalaman>
        <div className="wadah"><DaftarSensor bahasa={bahasa} /></div>
      </main>
      <Penutup bahasa={bahasa} halaman="sensor" />
    </>
  );
}
