/** Percabangan rel: satu jalur masuk, dua filter keluar. */
export function Lambang({ ukuran = 30 }: { ukuran?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 30 30" aria-hidden="true">
      <rect width="30" height="30" rx="4" fill="#17140b" />
      <path d="M4 15h7l6-6h9M11 15l6 6h9" fill="none" stroke="#ffce00" strokeWidth="2.6" strokeLinejoin="round" />
    </svg>
  );
}

export function Panah({ arah = "kanan" }: { arah?: "kanan" | "bawah" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={arah === "bawah" ? { transform: "rotate(90deg)" } : undefined}>
      <path d="M3 9h11M9.5 4.5 14 9l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
