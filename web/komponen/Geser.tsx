"use client";

import * as Slider from "@animate-ui/react/primitives/radix-ui/slider";
import type { CSSProperties } from "react";
import gaya from "./Geser.module.css";

/** Penggeser satu nilai. `teksNilai` dibacakan oleh pembaca layar. */
export function Geser({ label, nilai, maks, ubah, teksNilai, style }: {
  label: string; nilai: number; maks: number; ubah: (v: number) => void; teksNilai: string; style?: CSSProperties;
}) {
  return (
    <Slider.Root className={gaya.geser} style={style} value={[nilai]} min={0} max={maks} step={1} onValueChange={([v]) => ubah(v)}>
      <Slider.Track className={gaya.rel}><Slider.Range className={gaya.isi} /></Slider.Track>
      <Slider.Thumb className={gaya.kenop} aria-label={label} aria-valuetext={teksNilai} />
    </Slider.Root>
  );
}
