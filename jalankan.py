"""Menjalankan seluruh eksperimen dan menyimpan tabel, ringkasan, dan gambar.

    python jalankan.py                   semua eksperimen pada kedua dataset
    python jalankan.py --hanya intel     hanya Intel Lab
    python jalankan.py --unduh-cubems    unduh dataset kedua dulu (205 MB dari Figshare)
    python jalankan.py --eksperimen e8   hanya eksperimen tertentu; hasil lain dipertahankan
"""

from __future__ import annotations

import os

for _nama in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_nama, "1")  # paralelisme diatur lewat proses, bukan lewat BLAS

import argparse
import json
import platform
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from functools import lru_cache
from pathlib import Path

import numpy as np
import scipy

from eksfilter import data, eksperimen

AKAR = Path(__file__).resolve().parent
CFG = json.loads((AKAR / "config.json").read_text(encoding="utf-8"))
URUTAN = ("e4", "e6", "e5", "e7", "e2", "e8", "e3", "e3b", "e1")  # yang terlama lebih dulu


@lru_cache(maxsize=None)
def muat(dataset: str) -> tuple[eksperimen.Kasus, dict]:
    if dataset == "intel":
        jendela, sesi = data.jendela_intel(CFG, AKAR)
        baris = data.baca_intel(CFG["intel"], AKAR)
        tambahan = {"penyaringan": dict(zip(("baris_terbaca", "baris_jenuh", "baris_jenuh_lolos_ambang_tegangan", "baris_sah"), baris["hitungan"].tolist())),
                    "periode_epoch": data.periksa_periode(baris, CFG["intel"]["periode_s"])}
    else:
        jendela, sesi, perbaikan = data.jendela_cubems(CFG, AKAR)
        tambahan = {"perbaikan_desimal": perbaikan}
    return eksperimen.Kasus(jendela, sesi, CFG, CFG[dataset]["langkah_adc_c"]), tambahan


def kerjakan(dataset: str, nama: str) -> tuple[str, str, dict, float]:
    mulai = time.perf_counter()
    hasil = eksperimen.SEMUA[nama](muat(dataset)[0])
    folder = AKAR / "hasil" / dataset
    folder.mkdir(parents=True, exist_ok=True)
    for berkas, tabel in hasil["tabel"].items():
        tabel.to_csv(folder / f"{berkas}.csv", index=False, lineterminator="\n", float_format="%.8g")
    return dataset, nama, hasil["angka"], time.perf_counter() - mulai


def main() -> None:
    argumen = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    argumen.add_argument("--hanya", choices=["intel", "cubems"])
    argumen.add_argument("--unduh-cubems", action="store_true")
    argumen.add_argument("--eksperimen", nargs="+", choices=URUTAN, default=URUTAN)
    pilihan = argumen.parse_args()
    folder_cubems = AKAR / CFG["cubems"]["folder"]
    if pilihan.unduh_cubems:
        data.unduh_cubems(folder_cubems)

    dataset = [pilihan.hanya] if pilihan.hanya else ["intel", "cubems"]
    if "cubems" in dataset and not (all((folder_cubems / n).exists() for n in data.CUBEMS_2018) or folder_cubems.with_suffix(".npz").exists()):
        print("CU-BEMS dilewati karena datanya belum ada. Jalankan dengan --unduh-cubems untuk mengunduhnya.")
        dataset.remove("cubems")

    berkas = AKAR / "hasil/ringkasan.json"
    ringkasan = json.loads(berkas.read_text(encoding="utf-8")) if berkas.exists() else {}
    for d in dataset:  # dimuat dulu di sini supaya cache data dibuat satu kali
        kasus, tambahan = muat(d)
        j = kasus.jendela
        per_sensor = np.unique(j.sensor, return_counts=True)[1]
        ringkasan[d] = {**ringkasan.get(d, {}), "jumlah_jendela": int(j.acuan.shape[1]), "jumlah_sensor": len(set(j.sensor)), "sampel_per_jendela": j.n, "periode_s": j.periode_s,
                        "kelengkapan_rata2": float(j.ada.mean()), "jumlah_hari": len(set((j.mulai_s // 86400).astype(int))),
                        "jendela_per_sensor": {"median": float(np.median(per_sensor)), "min": int(per_sensor.min()), "maks": int(per_sensor.max())}, **tambahan}
    with ProcessPoolExecutor(max_workers=min(4, os.cpu_count() or 1)) as kolam:
        tugas = [kolam.submit(kerjakan, d, nama) for nama in pilihan.eksperimen for d in dataset]
        for selesai in as_completed(tugas):
            d, nama, angka, detik = selesai.result()
            ringkasan[d][nama] = angka
            print(f"  {d} {nama}: {detik:.0f} detik", flush=True)
    for d in dataset:
        ringkasan[d] = dict(sorted(ringkasan[d].items(), key=lambda kv: (kv[0] in eksperimen.SEMUA, kv[0])))
    ringkasan["lingkungan"] = {"python": platform.python_version(), "numpy": np.__version__, "scipy": scipy.__version__}
    berkas.write_text(json.dumps(ringkasan, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    from eksfilter import gambar
    gambar.semua(AKAR)
    print("Selesai. Tabel di hasil/, gambar di gambar/.")


if __name__ == "__main__":
    sys.exit(main())
