import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Pelacak } from "@/komponen/Pelacak";
import { kelasHuruf } from "../../huruf";
import "../../gaya.css";

export const metadata: Metadata = { title: { default: "Evidence Timetable", template: "%s | Evidence Timetable" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#ffce00" };

export default function TataLetak({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={kelasHuruf}>
      <body>
        {children}
        <Pelacak bahasa="en" />
      </body>
    </html>
  );
}
