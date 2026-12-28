"use client";

import { CopyButton, CopyButtonIcon } from "@animate-ui/react/primitives/buttons/copy";
import type { Bahasa } from "@/lib/bahasa";
import gaya from "./Perintah.module.css";

/** Satu perintah terminal dengan tombol salin. */
export function Perintah({ teks, bahasa }: { teks: string; bahasa: Bahasa }) {
  return (
    <div className={gaya.kotak}>
      <pre tabIndex={0}><code>{teks}</code></pre>
      <CopyButton content={teks} delay={2000} className={gaya.salin} aria-label={bahasa === "id" ? "Salin perintah" : "Copy command"}>
        <CopyButtonIcon
          icon={<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="6" y="6" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 3.5V3a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v7a1 1 0 0 0 1 1h.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>}
          copiedIcon={<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.5 7 13.5 15 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        />
      </CopyButton>
    </div>
  );
}
