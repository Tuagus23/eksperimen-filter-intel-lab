import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buatFilter, matriks, nu3MA, parameterFilter } from "../lib/hitung/filter.ts";
import { kurvaGcv } from "../lib/hitung/gcv.ts";

const acuan = JSON.parse(readFileSync(new URL("./acuan.json", import.meta.url), "utf8"));
const beda = (a: ArrayLike<number>, b: ArrayLike<number>) => Array.from(a).reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);

test("daftar parameter sama dengan Python", () => {
  for (const k of acuan.kasus.filter((k: { filter: string }) => k.filter === "masukan")) {
    const p = parameterFilter(k.n);
    assert.deepEqual(p.ma, k.ma);
    assert.equal(p.bw.length, k.nu3_bw.length);
    assert.ok(beda(p.bw, k.nu3_bw) < 1e-12);
    assert.ok(beda(k.ma.map(nu3MA), k.nu3_ma) < 1e-12);
  }
});

test("keluaran filter sama dengan Python untuk semua kebijakan tepi", () => {
  let jumlah = 0;
  for (const k of acuan.kasus) {
    if (k.filter === "masukan") continue;
    const x = Float64Array.from(acuan.kasus.find((m: { filter: string; n: number }) => m.filter === "masukan" && m.n === k.n).x);
    const y = new Float64Array(k.n);
    buatFilter(k.filter, k.n, k.p, k.tepi)(x, y);
    assert.ok(beda(y, k.y) < 1e-9, `${k.filter} ${k.tepi} ${k.p}: ${beda(y, k.y)}`);
    jumlah++;
  }
  assert.equal(jumlah, 60);
});

test("GCV sama dengan Python, dengan dan tanpa titik isian", () => {
  const { acuan: r, ada, y, nilai } = acuan.gcv;
  const n = r.length;
  const { bw } = parameterFilter(n);
  const letak = ada.map((v: number, i: number) => (v ? i : -1)).filter((i: number) => i >= 0);
  const kiri = ada.map((_: number, i: number) => letak.filter((q: number) => q <= i).pop());
  const kanan = ada.map((_: number, i: number) => letak.find((q: number) => q >= i));
  const jejak = { asli: [] as number[], semua: [] as number[] };
  for (const p of bw) {
    const h = matriks(buatFilter("bw", n, p, "even"), n);
    let a = 0;
    let s = 0;
    for (let t = 0; t < n; t++) {
      const b = kanan[t] === kiri[t] ? 0 : (t - kiri[t]) / (kanan[t] - kiri[t]);
      a += h[kiri[t] * n + t] * (1 - b) + h[kanan[t] * n + t] * b;
      s += h[t * n + t];
    }
    jejak.asli.push(a / letak.length);
    jejak.semua.push(s / n);
  }
  const hasil = kurvaGcv("bw", "even", bw, Float64Array.from(y), Float64Array.from(r), Uint8Array.from(ada), jejak);
  hasil.forEach((h, i) => {
    for (const k of ["asli", "semua", "galat"] as const) assert.ok(Math.abs(h[k] / nilai[i][k] - 1) < 1e-8, `${k} ${i}`);
  });
});
