import type { Metadata } from "next";
import Link from "next/link";
import { Lambang } from "@/komponen/Lambang";
import { kelasHuruf } from "./huruf";
import "./gaya.css";

export const metadata: Metadata = { title: "404", robots: { index: false } };

export default function TidakAda() {
  return (
    <html lang="id" className={kelasHuruf}>
      <body className="kepala" style={{ minHeight: "100vh" }}>
        <main className="wadah" style={{ display: "grid", gap: 20, alignContent: "center", justifyItems: "start", minHeight: "100vh", paddingBlock: 40 }}>
          <Lambang ukuran={48} />
          <h1 style={{ fontSize: "3rem" }}>Halaman ini tidak ada di jadwal.</h1>
          <p>Alamatnya mungkin salah ketik. <span lang="en">This page is not on the timetable; the address may be mistyped.</span></p>
          <p style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Link className="tombol" href="/">Ke halaman hasil</Link>
            <Link className="tombol tipis" style={{ minHeight: 48 }} href="/en" lang="en">Go to the results</Link>
          </p>
        </main>
      </body>
    </html>
  );
}
