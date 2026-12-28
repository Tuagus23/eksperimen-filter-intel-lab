"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ReducedMotionConfig, spring, useTempoTransition } from "@animate-ui/react/utils/motion";
import gaya from "./Rel.module.css";

export type Perhentian = { id: string; no?: string; nama: string };

/** Peta jalur di atas isi halaman: bagian yang sudah dilewati bergaris tinta, dan penandanya meluncur ke bagian yang sedang dibaca. */
export function Rel({ judul, perhentian }: { judul: string; perhentian: Perhentian[] }) {
  const [kini, aturKini] = useState<string | null>(null);
  const luncur = useTempoTransition(spring.highlight);
  const letak = perhentian.findIndex((p) => p.id === kini);

  useEffect(() => {
    const el = perhentian.map((p) => document.getElementById(p.id)).filter((v) => v !== null);
    const cari = () => {
      const batas = window.innerHeight * 0.35;
      let id: string | null = null;
      for (const e of el) if (e.getBoundingClientRect().top <= batas) id = e.id;
      aturKini(id);
    };
    const amati = new IntersectionObserver(cari, { rootMargin: "-35% 0px -64% 0px" });
    el.forEach((e) => amati.observe(e));
    cari();
    return () => amati.disconnect();
  }, [perhentian]);

  return (
    <ReducedMotionConfig>
      <nav className={gaya.rel} aria-label={judul}>
        <ol className="wadah">
          {perhentian.map((p, i) => (
            <li key={p.id} data-kini={kini === p.id || undefined} data-lewat={i < letak || undefined}>
              <a href={`#${p.id}`} aria-current={kini === p.id ? "location" : undefined}>
                <span className={gaya.titik}>{kini === p.id && <motion.i layoutId="kereta" transition={luncur} />}</span>
                <span className={gaya.nama}>{p.no && <b>{p.no}</b>} {p.nama}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className={gaya.ponsel}>
        <label className="wadah">
          <span className="hanya-pembaca">{judul}</span>
          <select value={kini ?? ""} onChange={(e) => document.getElementById(e.target.value)?.scrollIntoView()}>
            <option value="" disabled>{judul}</option>
            {perhentian.map((p) => <option key={p.id} value={p.id}>{p.no ? `${p.no}  ${p.nama}` : p.nama}</option>)}
          </select>
        </label>
      </div>
    </ReducedMotionConfig>
  );
}
