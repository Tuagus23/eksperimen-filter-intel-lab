export type Skala = ((v: number) => number) & { balik: (p: number) => number };

export function linear([a, b]: [number, number], [p, q]: [number, number]): Skala {
  const f = ((v: number) => p + ((v - a) / (b - a)) * (q - p)) as Skala;
  f.balik = (x) => a + ((x - p) / (q - p)) * (b - a);
  return f;
}

export function logaritma([a, b]: [number, number], [p, q]: [number, number]): Skala {
  const s = linear([Math.log(a), Math.log(b)], [p, q]);
  const f = ((v: number) => s(Math.log(v))) as Skala;
  f.balik = (x) => Math.exp(s.balik(x));
  return f;
}

/** Garis bantu dengan jarak rapi (1, 2, atau 5 kali pangkat sepuluh). */
export function garisBantu(a: number, b: number, kira = 5): number[] {
  const kasar = (b - a) / kira;
  const pangkat = 10 ** Math.floor(Math.log10(kasar));
  const langkah = [1, 2, 5, 10].map((k) => k * pangkat).find((k) => k >= kasar * 0.7)!;
  const hasil: number[] = [];
  for (let i = Math.ceil(a / langkah - 1e-9); i * langkah <= b + langkah * 1e-9; i++) hasil.push(Number((i * langkah).toPrecision(12)));
  return hasil;
}

export function lintasan(x: ArrayLike<number>, y: ArrayLike<number>): string {
  let d = "";
  let turun = true;
  for (let i = 0; i < x.length; i++) {
    if (!Number.isFinite(y[i])) {
      turun = true;
      continue;
    }
    d += `${turun ? "M" : "L"}${x[i].toFixed(1)} ${y[i].toFixed(1)}`;
    turun = false;
  }
  return d;
}
