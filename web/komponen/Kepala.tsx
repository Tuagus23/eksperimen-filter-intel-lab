import Link from "next/link";
import type { ReactNode } from "react";
import { ALAMAT, NAMA_HALAMAN, type Bahasa, type Halaman } from "@/lib/bahasa";
import { Lambang } from "./Lambang";
import { PilihBahasa } from "./PilihBahasa";

const URUTAN: Halaman[] = ["hasil", "hitung", "sensor", "metode", "rujukan"];

/** Strip kuning di atas tiap halaman: nama situs, menu, dan pilihan bahasa. */
export function Kepala({ bahasa, halaman }: { bahasa: Bahasa; halaman: Halaman }) {
  const id = bahasa === "id";
  return (
    <header className="strip">
      <a className="lompat" href="#isi">{id ? "Lompat ke isi" : "Skip to content"}</a>
      <div className="wadah kepala-baris">
        <Link className="nama" href={ALAMAT[bahasa].hasil}>
          <Lambang />
          {id ? "Jadwal Bukti" : "Evidence Timetable"}
        </Link>
        <nav className="menu" aria-label={id ? "Halaman" : "Pages"}>
          {URUTAN.map((h) => (
            <Link key={h} href={ALAMAT[bahasa][h]} aria-current={h === halaman ? "page" : undefined}>
              {NAMA_HALAMAN[bahasa][h]}
            </Link>
          ))}
        </nav>
        <PilihBahasa bahasa={bahasa} tujuan={ALAMAT[id ? "en" : "id"][halaman]} />
      </div>
    </header>
  );
}

export function JudulHalaman({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <div className="wadah">
      <div className="judul-halaman">
        <h1>{judul}</h1>
        {children}
      </div>
    </div>
  );
}
