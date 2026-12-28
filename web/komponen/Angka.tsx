import { bacaAngka, type Kunci } from "@/lib/angka";
import type { Bahasa } from "@/lib/bahasa";

/** Angka di dalam teks. Menekannya membuka panel yang menunjukkan tabel, baris, dan kolom asalnya (lihat Pelacak). */
export function Angka({ k, bahasa, akhir }: { k: Kunci; bahasa: Bahasa; /** Tanda baca sesudahnya, supaya tidak jatuh sendirian ke baris berikut. */ akhir?: string }) {
  const { teks, jejak } = bacaAngka(k, bahasa);
  const tombol = (
    <button type="button" className="angka" aria-haspopup="dialog" aria-expanded="false" data-jejak={JSON.stringify(jejak)}>
      {teks}
    </button>
  );
  return akhir ? <span className="rapat">{tombol}{akhir}</span> : tombol;
}
