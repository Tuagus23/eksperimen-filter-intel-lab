/** Hitung ulang hasil utama satu dataset dari rekaman asli, lalu bandingkan dengan keluaran Python. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { TepiBW, TepiMA } from "../lib/hitung/filter.ts";
import { bandingkan, derauSensor, risiko } from "../lib/hitung/hitung.ts";
import { uraikan } from "../lib/hitung/rekaman.ts";

const baca = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));

export function periksa(nama: "intel" | "cubems", pasangan: [TepiMA, TepiBW][]) {
  const r = uraikan(gunzipSync(readFileSync(new URL(`../public/rekaman/${nama}.bin`, import.meta.url))));
  const s = baca("../data/sensor.json")[nama];
  const tabel = baca("../data/tabel.json")[nama];

  const derau = derauSensor(r);
  assert.equal(derau.length, tabel.e1_noise_per_sensor.length);
  for (const b of tabel.e1_noise_per_sensor) {
    const v = derau.find((d) => d.sensor === b.sensor);
    assert.ok(v && Math.abs(v.derau / b.tenang - 1) < 1e-7, `derau sensor ${b.sensor}: ${v?.derau} lawan ${b.tenang}`);
    assert.equal(v.bacaan, b.jumlah_sampel);
  }
  for (const [ta, tb] of pasangan) {
    const { seluruh: ma, tengah: maTengah } = risiko(r, "ma", ta);
    const { seluruh: bw, tengah: bwTengah } = risiko(r, "bw", tb);
    if (ta === "reflect") {
      const tanpaUjung = baca("../data/tabel.json").ringkasan[nama].e4.bawaan_scipy_tanpa_ujung;
      const b = bandingkan(maTengah, bwTengah, 0.5);
      assert.ok(Math.abs(b.selisih - tanpaUjung.selisih_median_persen) < 1e-6, `tanpa ujung: ${b.selisih} lawan ${tanpaUjung.selisih_median_persen}`);
      assert.equal(b.bwLebihBaik, tanpaUjung.sensor_b_lebih_baik);
    }
    s.sigma.forEach((sigma: number, i: number) => {
      const b = bandingkan(ma, bw, sigma);
      for (let k = 0; k < b.sensor; k++) {
        assert.ok(Math.abs(b.ma[k] / s.ma[ta][i][k] - 1) < 1e-6, `MA ${ta} ${sigma} sensor ${k}`);
        assert.ok(Math.abs(b.bw[k] / s.bw[tb][i][k] - 1) < 1e-6, `Butterworth ${tb} ${sigma} sensor ${k}`);
      }
      const kebijakan = ta === "reflect" ? "bawaan SciPy" : `keduanya ${ta}`;
      const t = tabel.e4_per_sigma.find((q: { sigma: number; kebijakan: string }) => q.sigma === sigma && q.kebijakan === kebijakan);
      if (!t) return;
      assert.ok(Math.abs(b.selisih - t.selisih_median_persen) < 1e-6, `${kebijakan} ${sigma}: ${b.selisih} lawan ${t.selisih_median_persen}`);
      assert.equal(b.bwLebihBaik, t.sensor_b_lebih_baik);
    });
  }
}
