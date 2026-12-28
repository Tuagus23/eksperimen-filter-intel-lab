"use client";

import { useEffect, useRef, useState } from "react";
import * as Popover from "@animate-ui/react/primitives/radix-ui/popover";
import type { Jejak } from "@/lib/angka";
import type { Bahasa } from "@/lib/bahasa";
import { ARTI_KOLOM } from "@/lib/kolom";

const TEKS = {
  id: {
    judul: "Asal angka ini", berkas: "Tabel", baris: "Baris", kolom: "Kolom", arti: "Artinya", unduh: "Unduh tabelnya",
    olah: { median: "median dari", min: "terkecil dari", maks: "terbesar dari", rentang: "terkecil sampai terbesar dari", jumlah: "banyaknya, yaitu" }, satuanBaris: "baris",
  },
  en: {
    judul: "Where this number comes from", berkas: "Table", baris: "Row", kolom: "Column", arti: "Meaning", unduh: "Download the table",
    olah: { median: "median of", min: "smallest of", maks: "largest of", rentang: "smallest to largest of", jumlah: "the count of" }, satuanBaris: "rows",
  },
};

/** Satu panel untuk semua angka di halaman: ditempelkan ke angka mana pun yang ditekan. */
export function Pelacak({ bahasa }: { bahasa: Bahasa }) {
  const t = TEKS[bahasa];
  const jangkar = useRef<HTMLElement>(null!);
  const panel = useRef<HTMLDivElement>(null);
  const [buka, aturBuka] = useState(false);
  const [jejak, aturJejak] = useState<Jejak | null>(null);

  useEffect(() => {
    const tekan = (e: MouseEvent) => {
      const tombol = (e.target as Element).closest<HTMLElement>("[data-jejak]");
      if (!tombol) return;
      const sama = jangkar.current === tombol && tombol.getAttribute("aria-expanded") === "true";
      jangkar.current?.setAttribute("aria-expanded", "false");
      jangkar.current = tombol;
      tombol.setAttribute("aria-expanded", String(!sama));
      aturJejak(JSON.parse(tombol.dataset.jejak!) as Jejak);
      aturBuka(!sama);
    };
    document.addEventListener("click", tekan);
    return () => document.removeEventListener("click", tekan);
  }, []);

  const tutup = () => {
    jangkar.current?.setAttribute("aria-expanded", "false");
    // Fokus kembali ke angkanya begitu panel mulai menutup, kecuali pembaca sudah pindah ke tempat lain.
    if (panel.current?.contains(document.activeElement)) jangkar.current?.focus({ preventScroll: true });
    aturBuka(false);
  };

  return (
    <Popover.Root open={buka} onOpenChange={(v) => !v && tutup()}>
      <Popover.Anchor virtualRef={jangkar} />
      <Popover.Portal>
        <Popover.Content
          key={jejak ? `${jejak.berkas}|${jejak.kolom}|${jejak.saring.join()}` : ""}
          ref={panel}
          className="panel"
          aria-label={t.judul}
          sideOffset={8}
          collisionPadding={12}
          onInteractOutside={(e) => { if ((e.target as Element).closest("[data-jejak]")) e.preventDefault(); }}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          {jejak && (
            <>
              <p className="utama angka-sama">{jejak.penuh}</p>
              <dl>
                <dt>{t.berkas}</dt>
                <dd className="mono">{jejak.berkas}</dd>
                {(jejak.saring.length > 0 || jejak.olah) && (
                  <>
                    <dt>{t.baris}</dt>
                    <dd>
                      {jejak.saring.map(([k, v]) => <div key={k}><span className="mono">{k}</span> = {v}</div>)}
                      {jejak.olah && <div>{t.olah[jejak.olah]} {jejak.banyak} {t.satuanBaris}</div>}
                    </dd>
                  </>
                )}
                <dt>{t.kolom}</dt>
                <dd className="mono">{jejak.kolom}</dd>
                {ARTI_KOLOM[jejak.kolom] && (
                  <>
                    <dt>{t.arti}</dt>
                    <dd>{ARTI_KOLOM[jejak.kolom][bahasa]}</dd>
                  </>
                )}
              </dl>
              {jejak.berkas !== "config.json" && <a className="unduh" href={`/tabel/${jejak.berkas}`} download>{t.unduh}</a>}
            </>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
