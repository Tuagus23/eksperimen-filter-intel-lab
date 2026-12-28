import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Pelacak } from "@/komponen/Pelacak";
import { kelasHuruf } from "../huruf";
import "../gaya.css";

export const metadata: Metadata = { title: { default: "Jadwal Bukti", template: "%s | Jadwal Bukti" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#ffce00" };

export default function TataLetak({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={kelasHuruf}>
      <body>
        {children}
        <Pelacak bahasa="id" />
      </body>
    </html>
  );
}
