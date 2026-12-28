import type { ReactNode } from "react";
import gaya from "./Bingkai.module.css";

/** Bingkai seragam untuk semua gambar: judul yang menyebut apa yang digambar, kendali, gambarnya, lalu catatan. */
export function Bingkai({ judul, ket, kendali, children, kaki }: { judul: ReactNode; ket?: ReactNode; kendali?: ReactNode; children: ReactNode; kaki?: ReactNode }) {
  return (
    <figure className={gaya.bingkai}>
      <figcaption className={gaya.judul}><strong>{judul}</strong>{ket && <span>{ket}</span>}</figcaption>
      {kendali && <div className={gaya.kendali}>{kendali}</div>}
      <div className={gaya.isi}>{children}</div>
      {kaki && <div className={gaya.kaki}>{kaki}</div>}
    </figure>
  );
}
