import Link from "next/link";
import type { ReactNode } from "react";
import { Banding } from "@/gambar/Banding";
import { BatangSensor } from "@/gambar/BatangSensor";
import { DemoGcv } from "@/gambar/DemoGcv";
import { DemoUjung } from "@/gambar/DemoUjung";
import { DerauJam } from "@/gambar/DerauJam";
import { MalamSiang } from "@/gambar/MalamSiang";
import { MatriksTepi } from "@/gambar/MatriksTepi";
import { ProfilUjung } from "@/gambar/ProfilUjung";
import { SkalaDerau } from "@/gambar/SkalaDerau";
import { TabelAturan } from "@/gambar/TabelAturan";
import { TabelKetahanan } from "@/gambar/TabelKetahanan";
import { TarifSalah } from "@/gambar/TarifSalah";
import { TebakanTeori } from "@/gambar/TebakanTeori";
import { HASIL, URUTAN_BAGIAN, type NamaBagian } from "@/isi/hasil";
import { Angka } from "@/komponen/Angka";
import { Bagian } from "@/komponen/Bagian";
import { Kepala } from "@/komponen/Kepala";
import { Panah } from "@/komponen/Lambang";
import { Papan } from "@/komponen/Papan";
import { Penutup } from "@/komponen/Penutup";
import { Rel } from "@/komponen/Rel";
import { ALAMAT, type Bahasa } from "@/lib/bahasa";
import * as d from "./dataHasil";
import gaya from "./Hasil.module.css";

export function Hasil({ bahasa }: { bahasa: Bahasa }) {
  const t = HASIL[bahasa];
  const gambar: Record<NamaBagian, (ReactNode | null)[]> = {
    derau: [
      <SkalaDerau key="a" bahasa={bahasa} terdahulu={d.terdahulu(bahasa)} median={d.medianDerau} />,
      <DerauJam key="b" bahasa={bahasa} intel={d.perJam.intel} cubems={d.perJam.cubems} />,
    ],
    jendela: [<MalamSiang key="a" bahasa={bahasa} data={d.malamSiang} />, <TarifSalah key="b" bahasa={bahasa} data={d.tarif} />],
    "tepi-sama": [<Banding key="a" bahasa={bahasa} data={d.banding} />],
    ujung: [<DemoUjung key="a" bahasa={bahasa} />, <ProfilUjung key="b" bahasa={bahasa} data={d.profil} />, <MatriksTepi key="c" bahasa={bahasa} />],
    spektrum: [<TebakanTeori key="a" bahasa={bahasa} beta={d.betaTeori} panel={d.panelTeori} />],
    gcv: [<DemoGcv key="a" bahasa={bahasa} />, <TabelAturan key="b" bahasa={bahasa} sigma={d.sigmaAturan} baris={d.aturan} />],
    ketahanan: [<TabelKetahanan key="a" bahasa={bahasa} sigma={d.sigmaKetahanan} baris={d.ketahanan} />],
  };
  const perhentian = [...URUTAN_BAGIAN.map((id) => ({ id, no: t.bagian[id].no, nama: t.bagian[id].pendek })), { id: "batasan", nama: t.batasan.pendek }];

  return (
    <>
      <Kepala bahasa={bahasa} halaman="hasil" />
      <main id="isi">
        <div className={`wadah ${gaya.pembuka}`}>
          <div className={gaya.judul}>
            <h1><span>{t.judul[0]}</span> <span>{t.judul[1]}</span></h1>
            <p>{t.pengantar}</p>
            <Link className="tombol" href={ALAMAT[bahasa].hitung}>{t.tombol}<Panah /></Link>
          </div>
          <BatangSensor bahasa={bahasa} judul={t.batang.judul} teks={t.batang.teks} />
        </div>
        <div className={`wadah ${gaya.papan}`}><Papan isi={t.papan} bahasa={bahasa} /></div>
        <Rel judul={t.label.daftar} perhentian={perhentian} />
        <div className="wadah">
          {URUTAN_BAGIAN.map((id) => <Bagian key={id} id={id} isi={t.bagian[id]} label={t.label} bahasa={bahasa} gambar={gambar[id]} />)}
          <section id="batasan" className={gaya.batasan} aria-labelledby="batasan-judul">
            <h2 id="batasan-judul">{t.batasan.judul}</h2>
            <dl>
              {t.batasan.butir.map(([nama, teks]) => <div key={nama}><dt>{nama}</dt><dd>{teks((k, akhir) => <Angka k={k} bahasa={bahasa} akhir={akhir} />)}</dd></div>)}
            </dl>
          </section>
        </div>
      </main>
      <Penutup bahasa={bahasa} halaman="hasil" />
    </>
  );
}
