"use client";

import { AnimatePresence, motion } from "motion/react";
import { blur, transition, useTempoTransition } from "@animate-ui/react/utils/motion";

/** Teks yang berganti di tempat setelah sebuah pilihan diubah: yang lama memudar, yang baru muncul. */
export function Ganti({ teks, className }: { teks: string; className?: string }) {
  const swap = useTempoTransition(transition.swap);
  return (
    <span className={className} style={{ position: "relative", display: "inline-flex" }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={teks}
          initial={{ opacity: 0, filter: blur.icon }}
          animate={{ opacity: 1, filter: "blur(0px)", transition: swap }}
          exit={{ opacity: 0, filter: blur.icon, transition: swap }}
        >
          {teks}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
