/** Membaca berkas rekaman yang dikemas skrip/siapkan_data.py. */

export type Kepala = {
  dataset: "intel" | "cubems";
  periode_s: number;
  n: number;
  awal: number;
  langkah: number;
  sensor: string[];
  /** [indeks sensor, detik mulai, banyak sampel] */
  sesi: [number, number, number][];
  /** [indeks sesi, sampel awal di dalam sesi] */
  rekaman: [number, number][];
  koreksi_median: Record<string, number>;
};

export type Rekaman = Kepala & {
  /** Suhu semua sesi berurutan; NaN = sampel hilang. */
  suhu: Float64Array;
  /** Letak sampel pertama tiap sesi di dalam `suhu`. */
  mulai: number[];
};

const KOSONG = 128;
const LONCAT = 127;

export async function bukaGzip(isi: ArrayBuffer): Promise<Uint8Array> {
  const aliran = new Blob([isi]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(aliran).arrayBuffer());
}

export function uraikan(b: Uint8Array): Rekaman {
  const panjang = new DataView(b.buffer, b.byteOffset, 4).getUint32(0, true);
  const kepala = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + panjang))) as Kepala;
  const suhu = new Float64Array(kepala.sesi.reduce((a, s) => a + s[2], 0));
  const mulai: number[] = [];
  let p = 4 + panjang;
  let i = 0;
  for (const [, , banyak] of kepala.sesi) {
    mulai.push(i);
    let q = 0;
    for (const akhir = i + banyak; i < akhir; i++) {
      const v = b[p++];
      if (v === KOSONG) {
        suhu[i] = NaN;
        continue;
      }
      if (v === LONCAT) {
        q += ((b[p] | (b[p + 1] << 8)) << 16) >> 16;
        p += 2;
      } else {
        q += (v << 24) >> 24;
      }
      suhu[i] = kepala.awal + kepala.langkah * q;
    }
  }
  return { ...kepala, suhu, mulai };
}

/** Satu rekaman 6 jam: `acuan` dengan celah terisi interpolasi linear, `ada` = 1 untuk bacaan asli. */
export function ambilRekaman(r: Rekaman, nomor: number, acuan: Float64Array, ada: Uint8Array): void {
  const [sesi, awal] = r.rekaman[nomor];
  const dari = r.mulai[sesi] + awal;
  for (let i = 0; i < r.n; i++) {
    const v = r.suhu[dari + i];
    acuan[i] = v;
    ada[i] = v === v ? 1 : 0;
  }
  isiCelah(acuan, ada, r.n);
}

/** Isi titik yang hilang dengan garis lurus antara dua bacaan di sekitarnya. */
export function isiCelah(x: Float64Array, ada: Uint8Array, n: number): void {
  let kiri = -1;
  for (let i = 0; i < n; i++) {
    if (!ada[i]) continue;
    if (kiri < 0) x.fill(x[i], 0, i);
    else for (let t = kiri + 1; t < i; t++) x[t] = x[kiri] + ((x[i] - x[kiri]) * (t - kiri)) / (i - kiri);
    kiri = i;
  }
  if (kiri >= 0) x.fill(x[kiri], kiri + 1, n);
}
