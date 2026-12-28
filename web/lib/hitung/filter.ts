/**
 * Moving Average dan Butterworth orde 2 dua arah, dengan kebijakan tepi yang bisa dipilih.
 * Port dari eksfilter/filters.py. Frekuensi dalam siklus per sampel.
 */

export type TepiMA = "even" | "odd" | "replicate" | "shrink" | "reflect";
export type TepiBW = "even" | "odd" | "replicate" | "shrink" | "odd9";
export type NamaFilter = "ma" | "bw";

export const JENDELA_MA = [3, 5, 7, 9, 11, 13, 15, 19, 23, 27, 31, 37, 41, 51, 61, 71, 85, 101, 121, 143, 171, 201, 241];

type Cara = "even" | "odd" | "replicate" | "reflect" | "nol";

/** Tulis x yang diperpanjang p sampel di kedua ujung ke `z`. Panjang hasilnya n + 2p. */
function perpanjang(x: Float64Array, n: number, p: number, cara: Cara, z: Float64Array): void {
  for (let i = 0; i < n; i++) z[p + i] = x[i];
  const awal = x[0];
  const akhir = x[n - 1];
  for (let i = 1; i <= p; i++) {
    let kiri = 0;
    let kanan = 0;
    if (cara === "even") {
      kiri = x[i];
      kanan = x[n - 1 - i];
    } else if (cara === "odd") {
      kiri = 2 * awal - x[i];
      kanan = 2 * akhir - x[n - 1 - i];
    } else if (cara === "replicate") {
      kiri = awal;
      kanan = akhir;
    } else if (cara === "reflect") {
      kiri = x[i - 1];
      kanan = x[n - i];
    }
    z[p - i] = kiri;
    z[p + n - 1 + i] = kanan;
  }
}

// ---------------------------------------------------------------- bandwidth

/** Frekuensi -3 dB rata-rata bergerak selebar `w` sampel. */
export function nu3MA(w: number): number {
  const sinc = (u: number) => (u === 0 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));
  let bawah = 1e-9;
  let atas = Math.min(0.5, 1 / w);
  for (let i = 0; i < 80; i++) {
    const t = (bawah + atas) / 2;
    if (sinc(w * t) / sinc(t) > Math.SQRT1_2) bawah = t;
    else atas = t;
  }
  return (bawah + atas) / 2;
}

/** Cutoff satu lintasan yang memberi -3 dB di nu3 setelah dua lintasan (orde 2). */
export function cutoffButterworth(nu3: number): number {
  return Math.atan(Math.tan(Math.PI * nu3) / Math.pow(Math.SQRT2 - 1, 0.25)) / Math.PI;
}

/** Semua jendela dan frekuensi yang dicoba untuk rekaman n sampel, sama seperti di program Python. */
export function parameterFilter(n: number): { ma: number[]; bw: number[] } {
  const ma = JENDELA_MA.filter((w) => w >> 1 <= n - 2 && w <= Math.floor(n / 2));
  const nu = ma.map(nu3MA);
  const kecil = nu[nu.length - 1];
  for (let i = 1; i < 34; i++) nu.push(i === 33 ? 0.3 : kecil * Math.pow(0.3 / kecil, i / 33));
  return { ma, bw: nu.sort((a, b) => b - a) };
}

// ---------------------------------------------------------------- filter

/** Fungsi yang memfilter satu deret: hasilnya ditulis ke `y`. */
export type Penyaring = (x: Float64Array, y: Float64Array) => void;

export function buatMA(n: number, w: number, tepi: TepiMA): Penyaring {
  if (w === 1) return (x, y) => y.set(x.subarray(0, n));
  const p = w >> 1;
  const z = new Float64Array(n + 2 * p);
  const total = new Float64Array(n + 2 * p + 1);
  const cara: Cara = tepi === "shrink" ? "nol" : tepi;
  return (x, y) => {
    perpanjang(x, n, p, cara, z);
    for (let i = 0; i < z.length; i++) total[i + 1] = total[i] + z[i];
    for (let i = 0; i < n; i++) {
      // shrink: dibagi jumlah sampel yang benar-benar ada di dalam jendela
      const banyak = tepi === "shrink" ? Math.min(i, p) + Math.min(n - 1 - i, p) + 1 : w;
      y[i] = (total[i + w] - total[i]) / banyak;
    }
  };
}

export function buatButterworth(n: number, nu3: number, tepi: TepiBW): Penyaring {
  const nuC = cutoffButterworth(nu3);
  const k = Math.tan(Math.PI * nuC);
  const skala = 1 / (1 + Math.SQRT2 * k + k * k);
  const b0 = k * k * skala;
  const b1 = 2 * b0;
  const a1 = 2 * (k * k - 1) * skala;
  const a2 = (1 - Math.SQRT2 * k + k * k) * skala;
  // keadaan awal filter untuk masukan tetap 1, seperti scipy.signal.sosfilt_zi
  const awal0 = (b1 - a1 * b0 + b0 - a2 * b0) / (1 + a1 + a2);
  const awal1 = (1 + a1) * awal0 - (b1 - a1 * b0);

  const p = tepi === "odd9" ? 9 : Math.min(n - 2, Math.ceil(9 / (2 * Math.PI * nuC * Math.sin(Math.PI / 4))));
  const panjang = n + 2 * p;
  const z = new Float64Array(panjang);

  /** Maju lalu mundur di tempat. `mantap` = mulai dari keadaan tunak seperti sosfiltfilt; tanpa itu mulai dari nol. */
  function duaArah(mantap: boolean): void {
    let s0 = mantap ? awal0 * z[0] : 0;
    let s1 = mantap ? awal1 * z[0] : 0;
    for (let i = 0; i < panjang; i++) {
      const x = z[i];
      const y = b0 * x + s0;
      s0 = b1 * x - a1 * y + s1;
      s1 = b0 * x - a2 * y;
      z[i] = y;
    }
    s0 = mantap ? awal0 * z[panjang - 1] : 0;
    s1 = mantap ? awal1 * z[panjang - 1] : 0;
    for (let i = panjang - 1; i >= 0; i--) {
      const x = z[i];
      const y = b0 * x + s0;
      s0 = b1 * x - a1 * y + s1;
      s1 = b0 * x - a2 * y;
      z[i] = y;
    }
  }

  if (tepi === "shrink") {
    const satu = new Float64Array(n).fill(1);
    perpanjang(satu, n, p, "nol", z);
    duaArah(false);
    const pembagi = z.slice(p, p + n);
    return (x, y) => {
      perpanjang(x, n, p, "nol", z);
      duaArah(false);
      for (let i = 0; i < n; i++) y[i] = z[p + i] / pembagi[i];
    };
  }
  const cara: Cara = tepi === "odd9" ? "odd" : tepi;
  return (x, y) => {
    perpanjang(x, n, p, cara, z);
    duaArah(true);
    for (let i = 0; i < n; i++) y[i] = z[p + i];
  };
}

export function buatFilter(nama: NamaFilter, n: number, parameter: number, tepi: TepiMA | TepiBW): Penyaring {
  return nama === "ma" ? buatMA(n, parameter, tepi as TepiMA) : buatButterworth(n, parameter, tepi as TepiBW);
}

/** Matriks H [baris t, kolom j] dari filter mana pun, didapat dengan memfilter deret impuls. */
export function matriks(f: Penyaring, n: number): Float64Array {
  const h = new Float64Array(n * n);
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    x[j] = 1;
    f(x, y);
    x[j] = 0;
    for (let t = 0; t < n; t++) h[t * n + j] = y[t];
  }
  return h;
}
