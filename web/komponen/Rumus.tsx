import katex from "katex";
import "katex/dist/katex.min.css";

/** Rumus LaTeX yang disusun saat build, jadi peramban hanya menerima HTML dan MathML. */
export function Rumus({ tex, blok = false }: { tex: string; blok?: boolean }) {
  const html = katex.renderToString(tex, { displayMode: blok, output: "htmlAndMathml", strict: "error", throwOnError: true });
  return blok ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <span dangerouslySetInnerHTML={{ __html: html }} />;
}
