/** Web Worker: mengunduh rekaman asli dan menghitung ulang hasil utama tanpa membuat halaman tersendat. */

import type { TepiBW, TepiMA } from "./filter.ts";
import { bandingkan, derauSensor, median, risiko, type Bagian, type Risiko } from "./hitung.ts";
import { bukaGzip, uraikan, type Rekaman } from "./rekaman.ts";

export type Ringkas = { sigma: number; rmseMA: number; rmseBW: number; jendelaMA: number; selisih: number; menang: number; sensor: number };
export type Permintaan =
  | { jenis: "klaim"; dataset: "intel" | "cubems"; sigma: number[] }
  | { jenis: "pasangan"; dataset: "intel" | "cubems"; sigma: number[]; ma: TepiMA; bw: TepiBW; bagian: Bagian };
export type Tahap = "unduh" | "derau" | "sama" | "scipy" | "pasangan";
export type Jawaban =
  | { jenis: "maju"; tahap: Tahap; porsi: number }
  | { jenis: "klaim"; derau: number; sensorDerau: number; bacaan: number; rekaman: number; sama: Ringkas[]; scipy: Ringkas[]; tengah: Ringkas[] }
  | { jenis: "pasangan"; hasil: Ringkas[] }
  | { jenis: "gagal"; sebab: "unduh" | "hitung" };

const kirim = (j: Jawaban) => self.postMessage(j);
const data = new Map<string, Rekaman>();
const simpanan = new Map<string, Record<Bagian, Risiko>>();

async function muat(dataset: "intel" | "cubems"): Promise<Rekaman> {
  const ada = data.get(dataset);
  if (ada) return ada;
  const jawab = await fetch(`/rekaman/${dataset}.bin`);
  if (!jawab.ok || !jawab.body) throw new Error("unduh");
  const total = Number(jawab.headers.get("content-length")) || 0;
  const potongan: Uint8Array[] = [];
  let sudah = 0;
  for (const pembaca = jawab.body.getReader(); ; ) {
    const { done, value } = await pembaca.read();
    if (done) break;
    potongan.push(value);
    sudah += value.length;
    if (total) kirim({ jenis: "maju", tahap: "unduh", porsi: Math.min(1, sudah / total) });
  }
  const isi = uraikan(await bukaGzip(await new Blob(potongan as BlobPart[]).arrayBuffer()));
  data.set(dataset, isi);
  kirim({ jenis: "maju", tahap: "unduh", porsi: 1 });
  return isi;
}

function risikoTersimpan(r: Rekaman, nama: "ma" | "bw", tepi: TepiMA | TepiBW, maju: (p: number) => void): Record<Bagian, Risiko> {
  const kunci = `${r.dataset}|${nama}|${tepi}`;
  const lama = simpanan.get(kunci);
  if (lama) {
    maju(1);
    return lama;
  }
  const baru = risiko(r, nama, tepi, maju);
  simpanan.set(kunci, baru);
  return baru;
}

function pasangan(r: Rekaman, ma: TepiMA, bw: TepiBW, sigma: number[], tahap: Tahap): Record<Bagian, Ringkas[]> {
  // Butterworth sekitar delapan kali lebih lama daripada MA.
  const a = risikoTersimpan(r, "ma", ma, (p) => kirim({ jenis: "maju", tahap, porsi: 0.12 * p }));
  const b = risikoTersimpan(r, "bw", bw, (p) => kirim({ jenis: "maju", tahap, porsi: 0.12 + 0.88 * p }));
  const ringkas = (bagian: Bagian) => sigma.map((s): Ringkas => {
    const h = bandingkan(a[bagian], b[bagian], s);
    return { sigma: s, rmseMA: h.rmseMA, rmseBW: h.rmseBW, jendelaMA: h.jendelaMA, selisih: h.selisih, menang: h.bwLebihBaik, sensor: h.sensor };
  });
  return { seluruh: ringkas("seluruh"), tengah: ringkas("tengah") };
}

self.onmessage = async ({ data: m }: MessageEvent<Permintaan>) => {
  let r: Rekaman;
  try {
    r = await muat(m.dataset);
  } catch {
    kirim({ jenis: "gagal", sebab: "unduh" });
    return;
  }
  try {
    if (m.jenis === "pasangan") {
      kirim({ jenis: "pasangan", hasil: pasangan(r, m.ma, m.bw, m.sigma, "pasangan")[m.bagian] });
      return;
    }
    kirim({ jenis: "maju", tahap: "derau", porsi: 0 });
    const derau = derauSensor(r);
    kirim({ jenis: "maju", tahap: "derau", porsi: 1 });
    const sama = pasangan(r, "even", "even", m.sigma, "sama");
    const scipy = pasangan(r, "reflect", "odd9", m.sigma, "scipy");
    kirim({
      jenis: "klaim", derau: median(derau.map((d) => d.derau)), sensorDerau: derau.length, bacaan: derau.reduce((a, d) => a + d.bacaan, 0), rekaman: r.rekaman.length,
      sama: sama.seluruh, scipy: scipy.seluruh, tengah: scipy.tengah,
    });
  } catch {
    kirim({ jenis: "gagal", sebab: "hitung" });
  }
};
