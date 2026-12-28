import "server-only";
import { statSync } from "node:fs";
import { join } from "node:path";

/** Ukuran berkas di folder public, dalam bita. Dibaca saat build. */
export const ukuranBerkas = (jalur: string): number => statSync(join(process.cwd(), "public", jalur)).size;
