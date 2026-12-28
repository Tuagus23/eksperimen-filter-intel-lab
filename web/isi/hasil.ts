import type { ReactNode } from "react";
import type { IsiPapan } from "@/komponen/Papan";
import type { Kunci } from "@/lib/angka";
import type { Bahasa } from "@/lib/bahasa";
import { HASIL_EN } from "./hasil.en";
import { HASIL_ID } from "./hasil.id";

export type NamaBagian = "derau" | "jendela" | "tepi-sama" | "ujung" | "spektrum" | "gcv" | "ketahanan";

/** Teks yang memuat angka: `A` mengganti kunci dengan angka yang bisa dilacak. */
export type Teks = (A: (k: Kunci, akhir?: string) => ReactNode) => ReactNode;

export type IsiBagian = {
  no: string;
  pendek: string;
  judul: string;
  teks: Teks[];
  cara: Teks[];
  catatan: Teks;
  /** Tabel yang dipakai bagian ini, tanpa nama dataset. */
  tabel: string[];
};

export type IsiHasil = {
  judulTab: string;
  ringkasanTab: string;
  judul: [string, string];
  pengantar: string;
  tombol: string;
  papan: IsiPapan;
  batang: { judul: string; teks: string };
  label: { cara: string; catatan: string; tabel: string; daftar: string; lompat: string };
  bagian: Record<NamaBagian, IsiBagian>;
  batasan: { pendek: string; judul: string; butir: [string, Teks][] };
};

export const HASIL: Record<Bahasa, IsiHasil> = { id: HASIL_ID, en: HASIL_EN };
export const URUTAN_BAGIAN: NamaBagian[] = ["derau", "jendela", "tepi-sama", "ujung", "spektrum", "gcv", "ketahanan"];
