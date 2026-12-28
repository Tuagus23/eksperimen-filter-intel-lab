/**
 * Perhitungan utama paper: galat harapan yang eksak, pemilihan parameter silang, dan penaksir derau.
 * Port dari eksfilter/risk.py, stats.py, dan noise.py.
 */

import { buatFilter, matriks, parameterFilter, type NamaFilter, type TepiBW, type TepiMA } from "./filter.ts";
import { ambilRekaman, type Rekaman } from "./rekaman.ts";

export type Bagian = "seluruh" | "tengah";

/** Bias kuadrat dan gain derau tiap [parameter, sensor], sudah dirata-ratakan atas rekaman milik sensor itu. */
export type Risiko = { parameter: number[]; sensor: string[]; bias2: Float64Array[]; gain: Float64Array[] };

export type Kemajuan = (porsi: number) => void;

export function median(v: ArrayLike<number>): number {
  const s = Float64Array.from(v).sort();
  const t = s.length >> 1;
  return s.length === 0 ? NaN : s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2;
}

/** Sensor yang punya rekaman 6 jam, urut seperti numpy.unique (urutan teks). */
export function sensorBerekaman(r: Rekaman): string[] {
  return [...new Set(r.rekaman.map(([s]) => r.sensor[r.sesi[s][0]]))].sort((a, b) => (a < b ? -1 : 1));
}

/**
 * MSE harapan = bias2 + sigma^2 * gain. Bias dihitung dengan memfilter rekaman asli, gain dari jumlah kuadrat bobot filter.
 * Hanya bacaan asli yang dinilai. "tengah" mengabaikan 30 menit di tiap ujung.
 */
export function risiko(r: Rekaman, nama: NamaFilter, tepi: TepiMA | TepiBW, kemajuan?: Kemajuan): Record<Bagian, Risiko> {
  const { n } = r;
  const banyak = r.rekaman.length;
  const parameter = parameterFilter(n)[nama];
  const sensor = sensorBerekaman(r);
  const milik = r.rekaman.map(([s]) => sensor.indexOf(r.sensor[r.sesi[s][0]]));
  const jumlah = new Float64Array(sensor.length);
  for (const m of milik) jumlah[m]++;

  const BAGIAN = [["seluruh", 0], ["tengah", Math.round((30 * 60) / r.periode_s)]] as const;
  const acuan = new Float64Array(n * banyak);
  const ada = new Uint8Array(n * banyak);
  const nilai = BAGIAN.map(() => new Float64Array(banyak));
  for (let c = 0; c < banyak; c++) {
    ambilRekaman(r, c, acuan.subarray(c * n, (c + 1) * n), ada.subarray(c * n, (c + 1) * n));
    BAGIAN.forEach(([, ujung], q) => {
      for (let t = ujung; t < n - ujung; t++) nilai[q][c] += ada[c * n + t];
    });
  }

  const y = new Float64Array(n);
  const kosong = (): Risiko => ({ parameter, sensor, bias2: parameter.map(() => new Float64Array(sensor.length)), gain: parameter.map(() => new Float64Array(sensor.length)) });
  const hasil: Record<Bagian, Risiko> = { seluruh: kosong(), tengah: kosong() };
  parameter.forEach((p, ke) => {
    const f = buatFilter(nama, n, p, tepi);
    const h = matriks(f, n);
    const gainWaktu = new Float64Array(n);
    for (let t = 0; t < n; t++) for (let j = 0, k = t * n; j < n; j++, k++) gainWaktu[t] += h[k] * h[k];
    for (let c = 0; c < banyak; c++) {
      const x = acuan.subarray(c * n, (c + 1) * n);
      f(x, y);
      const s = milik[c];
      BAGIAN.forEach(([bagian, ujung], q) => {
        let galat = 0;
        let derau = 0;
        for (let t = ujung; t < n - ujung; t++) {
          if (!ada[c * n + t]) continue;
          const d = y[t] - x[t];
          galat += d * d;
          derau += gainWaktu[t];
        }
        hasil[bagian].bias2[ke][s] += galat / nilai[q][c] / jumlah[s];
        hasil[bagian].gain[ke][s] += derau / nilai[q][c] / jumlah[s];
      });
    }
    kemajuan?.((ke + 1) / parameter.length);
  });
  return hasil;
}

/** RMSE tiap sensor, memakai parameter yang paling baik pada semua sensor lain. */
export function rmseSilang(r: Risiko, sigma: number): { rmse: Float64Array; parameter: number } {
  const m = r.sensor.length;
  const rmse = r.bias2.map((b, p) => b.map((v, s) => Math.sqrt(v + sigma * sigma * r.gain[p][s])));
  const total = rmse.map((v) => v.reduce((a, x) => a + x, 0));
  const hasil = new Float64Array(m);
  const suara = new Array<number>(rmse.length).fill(0);
  for (let s = 0; s < m; s++) {
    let i = 0;
    for (let p = 1; p < rmse.length; p++) if (total[p] - rmse[p][s] < total[i] - rmse[i][s]) i = p;
    hasil[s] = rmse[i][s];
    suara[i]++;
  }
  return { rmse: hasil, parameter: r.parameter[suara.indexOf(Math.max(...suara))] };
}

export type Banding = {
  sigma: number;
  rmseMA: number;
  rmseBW: number;
  jendelaMA: number;
  /** Median keunggulan Butterworth dalam persen RMSE MA; negatif = MA lebih baik. */
  selisih: number;
  bwLebihBaik: number;
  sensor: number;
  ma: Float64Array;
  bw: Float64Array;
};

export function bandingkan(ma: Risiko, bw: Risiko, sigma: number): Banding {
  const a = rmseSilang(ma, sigma);
  const b = rmseSilang(bw, sigma);
  const beda = a.rmse.map((v, i) => (100 * (v - b.rmse[i])) / v);
  const rata = (v: Float64Array) => v.reduce((x, q) => x + q, 0) / v.length;
  return {
    sigma, rmseMA: rata(a.rmse), rmseBW: rata(b.rmse), jendelaMA: a.parameter, selisih: median(beda),
    bwLebihBaik: beda.filter((v) => v > 0).length, sensor: beda.length, ma: a.rmse, bw: b.rmse,
  };
}

const BLOK = 20;
const MIN_PER_BLOK = 8;
export const MIN_SAMPEL_DERAU = 1000;

/** Derau tiap sensor: median varians selisih kedua pada blok 20 selisih, dari semua sesi yang cukup panjang. */
export function derauSensor(r: Rekaman): { sensor: string; derau: number; bacaan: number }[] {
  const varians: number[][] = r.sensor.map(() => []);
  const bacaan = new Array<number>(r.sensor.length).fill(0);
  r.sesi.forEach(([s, , banyak], ke) => {
    const x = r.suhu.subarray(r.mulai[ke], r.mulai[ke] + banyak);
    for (let i = 0; i < banyak; i++) if (x[i] === x[i]) bacaan[s]++;
    for (let b = 0; (b + 1) * BLOK <= banyak - 2; b++) {
      let jumlah = 0;
      let ada = 0;
      for (let i = b * BLOK; i < (b + 1) * BLOK; i++) {
        const d = x[i + 2] - 2 * x[i + 1] + x[i];
        if (d === d) {
          jumlah += d * d;
          ada++;
        }
      }
      if (ada >= MIN_PER_BLOK) varians[s].push(jumlah / ada / 6 / r.koreksi_median[ada]);
    }
  });
  return r.sensor
    .map((sensor, i) => ({ sensor, derau: Math.sqrt(median(varians[i])), bacaan: bacaan[i] }))
    .filter((v) => v.bacaan >= MIN_SAMPEL_DERAU && Number.isFinite(v.derau));
}
