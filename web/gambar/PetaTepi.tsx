import { Bingkai } from "@/komponen/Bingkai";
import type { Bahasa } from "@/lib/bahasa";
import { linear } from "@/lib/skala";
import gaya from "./PetaTepi.module.css";

const TEKS = {
  id: { judul: "Sampel yang dikarang tiap perlakuan ujung", ket: "Titik penuh = data, lingkaran kosong = karangan filter", even: ["Cermin", "even"], odd: ["Cermin terbalik", "odd"], replicate: ["Nilai ujung diulang", "replicate"], shrink: ["Jendela mengecil", "shrink"], ujung: "ujung rekaman",
    arti: { even: "Sampel sebelum ujung dicerminkan.", odd: "Dicerminkan, lalu dibalik terhadap sampel terakhir.", replicate: "Sampel terakhir diulang terus.", shrink: "Tidak ada sampel tambahan; bobotnya dibagi ulang." } },
  en: { judul: "The samples each end treatment makes up", ket: "Filled dots = data, open circles = made up by the filter", even: ["Mirror", "even"], odd: ["Inverted mirror", "odd"], replicate: ["Repeated end value", "replicate"], shrink: ["Shrinking window", "shrink"], ujung: "end of record",
    arti: { even: "Samples before the end are mirrored.", odd: "Mirrored, then inverted about the last sample.", replicate: "The last sample is repeated.", shrink: "No extra samples; the weights are shared out again." } },
};
// Contoh buatan, hanya untuk menunjukkan bentuk tiap perlakuan.
const X = [2.1, 2.6, 2.2, 3.1, 3.4, 3, 3.9, 4.6];
const TAMBAH = 5;
const lanjut = { even: (k: number) => X[X.length - 1 - k], odd: (k: number) => 2 * X[X.length - 1] - X[X.length - 1 - k], replicate: () => X[X.length - 1], shrink: () => NaN };

/** Bentuk keempat perlakuan ujung pada deret pendek yang sama. */
export function PetaTepi({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const x = linear([0, X.length - 1 + TAMBAH], [10, 230]);
  const y = linear([1.6, 7.4], [128, 12]);
  return (
    <Bingkai judul={t.judul} ket={t.ket}>
    <ul className={gaya.peta}>
      {(["even", "odd", "replicate", "shrink"] as const).map((k) => (
        <li key={k}>
          <svg viewBox="0 0 240 140" role="img" aria-label={`${t[k][0]}: ${t.arti[k]}`}>
            <rect width="240" height="140" fill="var(--kertas)" />
            <rect x={x(X.length - 1)} y="0" width={240 - x(X.length - 1)} height="140" fill="var(--panel-2)" />
            <line x1={x(X.length - 1)} x2={x(X.length - 1)} y1="0" y2="140" stroke="var(--tinta)" strokeWidth="2" />
            <polyline points={X.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="var(--tinta)" strokeWidth="2" strokeLinejoin="round" />
            {k !== "shrink" && <polyline points={[X[X.length - 1], ...Array.from({ length: TAMBAH }, (_, i) => lanjut[k](i + 1))].map((v, i) => `${x(X.length - 1 + i)},${y(v)}`).join(" ")} fill="none" stroke="var(--tinta-2)" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" />}
            {X.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="5" fill="var(--tinta)" stroke="var(--kertas)" strokeWidth="1.8" />)}
            {k !== "shrink" && Array.from({ length: TAMBAH }, (_, i) => <circle key={i} cx={x(X.length + i)} cy={y(lanjut[k](i + 1))} r="4.6" fill="var(--panel-2)" stroke="var(--tinta-2)" strokeWidth="2" />)}
          </svg>
          <h3>{t[k][0]} <i lang="en">{t[k][1]}</i></h3>
          <p>{t.arti[k]}</p>
        </li>
      ))}
    </ul>
    </Bingkai>
  );
}
