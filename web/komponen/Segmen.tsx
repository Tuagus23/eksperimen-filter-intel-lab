"use client";

import * as ToggleGroup from "@animate-ui/react/primitives/radix-ui/toggle-group";
import type { ReactNode } from "react";
import gaya from "./Segmen.module.css";

/** Pilihan tunggal berjajar. Penanda kuningnya meluncur ke pilihan baru. */
export function Segmen<T extends string>({ label, nilai, pilihan, ubah, tampilLabel = true }: {
  label: string; nilai: T; pilihan: { nilai: T; teks: ReactNode; aria?: string }[]; ubah: (v: T) => void; tampilLabel?: boolean;
}) {
  return (
    <div className={gaya.kelompok}>
      {tampilLabel && <span className={gaya.label} aria-hidden="true">{label}</span>}
      <ToggleGroup.Root type="single" className={gaya.rel} value={nilai} aria-label={label} onValueChange={(v) => v && ubah(v as T)}>
        {pilihan.map((p) => (
          <ToggleGroup.Item key={p.nilai} value={p.nilai} className={gaya.butir} aria-label={p.aria}>{p.teks}</ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}
