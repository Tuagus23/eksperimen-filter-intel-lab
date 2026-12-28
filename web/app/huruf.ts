import { Sofia_Sans, Sofia_Sans_Condensed } from "next/font/google";

const biasa = Sofia_Sans({ subsets: ["latin"], variable: "--huruf", display: "swap" });
const ramping = Sofia_Sans_Condensed({ subsets: ["latin"], variable: "--huruf-ramping", display: "swap" });

export const kelasHuruf = `${biasa.variable} ${ramping.variable}`;
