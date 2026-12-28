import Link from "next/link";
import type { ReactNode } from "react";
import { DemoGcv } from "@/gambar/DemoGcv";
import { DemoUjung } from "@/gambar/DemoUjung";
import { DerauJam } from "@/gambar/DerauJam";
import { GarisSensor } from "@/gambar/GarisSensor";
import { MalamSiang } from "@/gambar/MalamSiang";
import { MatriksTepi } from "@/gambar/MatriksTepi";
import { ProfilUjung } from "@/gambar/ProfilUjung";
import { SkalaDerau } from "@/gambar/SkalaDerau";
import { TabelAturan } from "@/gambar/TabelAturan";
import { TabelBanding } from "@/gambar/TabelBanding";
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
import { ALAMAT, NAMA_DATASET, type Bahasa } from "@/lib/bahasa";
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
    "tepi-sama": [
      <div key="a" className={gaya.duaTabel}>
        <TabelBanding bahasa={bahasa} judul={NAMA_DATASET.intel} baris={d.banding.intel} />
        <TabelBanding bahasa={bahasa} judul={NAMA_DATASET.cubems} baris={d.banding.cubems} />
      </div>,
    ],
    ujung: [<DemoUjung key="a" bahasa={bahasa} />, <ProfilUjung key="b" bahasa={bahasa} data={d.profil} />, <MatriksTepi key="c" bahasa={bahasa} />],
    spektrum: [<TebakanTeori key="a" bahasa={bahasa} beta={d.betaTeori} panel={d.panelTeori} />],
    gcv: [<DemoGcv key="a" bahasa={bahasa} />, <TabelAturan key="b" bahasa={bahasa} sigma={d.sigmaAturan} baris={d.aturan} />],
    ketahanan: [<TabelKetahanan key="a" bahasa={bahasa} sigma={d.sigmaKetahanan} baris={d.ketahanan} />],
  };
  const perhentian = [...URUTAN_BAGIAN.map((id) => ({ id, no: t.bagian[id].no, nama: t.bagian[id].pendek })), { id: "batasan", nama: t.batasan.pendek }];

  return (
    <>
      <Kepala bahasa={bahasa} halaman="hasil">
        <div className={`wadah ${gaya.pembuka}`}>
          <h1>{t.judul[0]} <span>{t.judul[1]}</span></h1>
          <div className={gaya.pengantar}>
            <p>{t.pengantar}</p>
            <Link className="tombol" href={ALAMAT[bahasa].hitung}>{t.tombol}<Panah /></Link>
          </div>
          <div className={gaya.jadwal}><Papan isi={t.papan} bahasa={bahasa} /></div>
        </div>
      </Kepala>
      <main id="isi" className="wadah">
        <section className={gaya.garis} aria-labelledby="satu-garis">
          <div className={gaya.garisJudul}>
            <h2 id="satu-garis">{t.garis.judul}</h2>
            <p>{t.garis.teks}</p>
          </div>
          <GarisSensor bahasa={bahasa} />
        </section>
        <div className={gaya.lintas}>
          <Rel judul={t.label.daftar} perhentian={perhentian} />
          <div className={gaya.isi}>
            {URUTAN_BAGIAN.map((id) => <Bagian key={id} id={id} isi={t.bagian[id]} label={t.label} bahasa={bahasa} gambar={gambar[id]} />)}
            <section id="batasan" className={gaya.batasan} aria-labelledby="batasan-judul">
              <h2 id="batasan-judul">{t.batasan.judul}</h2>
              <dl>
                {t.batasan.butir.map(([nama, teks]) => <div key={nama}><dt>{nama}</dt><dd>{teks((k, akhir) => <Angka k={k} bahasa={bahasa} akhir={akhir} />)}</dd></div>)}
              </dl>
            </section>
          </div>
        </div>
      </main>
      <Penutup bahasa={bahasa} halaman="hasil" />
    </>
  );
}
