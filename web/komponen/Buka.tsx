"use client";

import * as Collapsible from "@animate-ui/react/primitives/radix-ui/collapsible";
import type { ReactNode } from "react";
import gaya from "./Buka.module.css";

/** Isi tambahan yang membuka di tempat. */
export function Buka({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <Collapsible.Root>
      <Collapsible.Trigger className={gaya.tombol}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h10M7 2v10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        {judul}
      </Collapsible.Trigger>
      <Collapsible.Content>
        <div className={gaya.isi}>{children}</div>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
