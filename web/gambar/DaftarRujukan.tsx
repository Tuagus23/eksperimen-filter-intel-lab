"use client";

import { useMemo, useState } from "react";
import isi from "@/data/rujukan.json";
import { Segmen } from "@/komponen/Segmen";
import type { Bahasa } from "@/lib/bahasa";
import gaya from "./DaftarRujukan.module.css";

type Rujukan = (typeof isi)[number];
type Saring = "semua" | "penuh" | "bagian" | "abstrak" | "lain";

const TEKS = {
  id: {
    cari: "Cari penulis, judul, atau isi", dibaca: "Yang dibaca saat pemeriksaan", semua: "Semua", penuh: "Teks lengkap", bagian: "Bagian yang dikutip", abstrak: "Abstrak", lain: "Lainnya",
    status: { penuh: "Teks lengkap dibaca", bagian: "Bagian yang dikutip dibaca", abstrak: "Abstrak resmi dibaca", resmi: "Dokumentasi resmi dibaca", data: "Hanya data terbitannya yang dicek" } as Record<string, string>,
    untuk: "Dikutip untuk", bukti: "Bukti di sumbernya", banyak: (a: number, b: number) => `${a} dari ${b} rujukan`, kosong: "Tidak ada rujukan yang cocok.", hapus: "Tampilkan semua", hanya: "",
  },
  en: {
    cari: "Search author, title, or content", dibaca: "What was read for the check", semua: "All", penuh: "Full text", bagian: "Cited part", abstrak: "Abstract", lain: "Other",
    status: { penuh: "Full text read", bagian: "Cited part read", abstrak: "Official abstract read", resmi: "Official documentation read", data: "Only the publication data checked" } as Record<string, string>,
    untuk: "Cited for", bukti: "Evidence in the source", banyak: (a: number, b: number) => `${a} of ${b} references`, kosong: "No reference matches.", hapus: "Show all", hanya: "Indonesian version only",
  },
};

const cocok = (r: Rujukan, s: Saring) => s === "semua" || (s === "lain" ? r.dibaca === "resmi" || r.dibaca === "data" : r.dibaca === s);

export function DaftarRujukan({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const [cari, aturCari] = useState("");
  const [saring, aturSaring] = useState<Saring>("semua");
  // Versi Inggris mengikuti nomor di naskah Inggris; rujukan yang hanya ada di versi Indonesia di bagian akhir.
  const urut = useMemo(() => (bahasa === "id" ? isi : [...isi].sort((a, b) => (a.no_en ?? 100 + a.no) - (b.no_en ?? 100 + b.no))), [bahasa]);
  const kata = cari.trim().toLowerCase();
  const tampil = urut.filter((r) => cocok(r, saring) && (!kata || `${r[bahasa].penulis} ${r.judul} ${r[bahasa].untuk} ${r[bahasa].bukti}`.toLowerCase().includes(kata)));
  const banyak = (s: Saring) => isi.filter((r) => cocok(r, s)).length;

  return (
    <div className={gaya.halaman}>
      <div className={gaya.kendali}>
        <label className={gaya.cari}><span>{t.cari}</span><input type="search" value={cari} onChange={(e) => aturCari(e.target.value)} /></label>
        <div className={gaya.saring}>
          <Segmen label={t.dibaca} nilai={saring} ubah={aturSaring} pilihan={(["semua", "penuh", "bagian", "abstrak", "lain"] as const).map((s) => ({ nilai: s, teks: <>{t[s]} <small>{banyak(s)}</small></>, aria: `${t[s]}, ${banyak(s)}` }))} />
        </div>
        <p role="status">{t.banyak(tampil.length, isi.length)}</p>
      </div>
      {tampil.length === 0 ? (
        <p className={gaya.kosong}>{t.kosong} <button type="button" onClick={() => { aturCari(""); aturSaring("semua"); }}>{t.hapus}</button></p>
      ) : (
        <ol className={gaya.daftar}>
          {tampil.map((r) => {
            const no = bahasa === "id" ? r.no : r.no_en;
            return (
              <li key={r.no}>
                <span className={gaya.no}>{no ?? "–"}</span>
                <div className={gaya.sumber}>
                  <h2>{r[bahasa].penulis}</h2>
                  <p>{r.tautan ? <a href={r.tautan} rel="noreferrer" target="_blank">{r.judul}</a> : r.judul}</p>
                  <p className={gaya.status}><i data-baca={r.dibaca} />{t.status[r.dibaca]}{no === null && t.hanya ? `. ${t.hanya}` : ""}</p>
                </div>
                <dl>
                  <div><dt>{t.untuk}</dt><dd>{r[bahasa].untuk}</dd></div>
                  <div><dt>{t.bukti}</dt><dd>{r[bahasa].bukti}</dd></div>
                </dl>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
