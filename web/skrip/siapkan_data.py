"""Menyiapkan semua data untuk web dari folder `hasil/` dan rekaman asli. Tidak ada angka yang diketik tangan di web.

    python web/skrip/siapkan_data.py            # semua bagian
    python web/skrip/siapkan_data.py --cepat    # tanpa menghitung ulang hasil tiap sensor

Keluaran:
    web/data/tabel.json      isi semua tabel hasil/ dan ringkasan.json, dipakai halaman untuk menampilkan dan melacak angka
    web/data/sensor.json     hasil tiap sensor untuk semua pasangan kebijakan tepi
    web/data/rujukan.json    daftar rujukan dan bukti isi kutipannya
    web/data/contoh.json     beberapa rekaman asli untuk gambar yang bisa dicoba di halaman hasil
    web/public/rekaman/*.bin semua sesi dan letak rekaman 6 jam, gzip, dibaca halaman "Hitung ulang"
    web/public/tabel/        salinan CSV untuk diunduh
    web/public/unduh/        kode dan hasil dalam satu ZIP tanpa nama penulis
    web/uji/acuan.json       keluaran Python untuk menguji versi TypeScript
"""

from __future__ import annotations

import csv
import gzip
import json
import math
import shutil
import struct
import sys
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

WEB = Path(__file__).resolve().parents[1]
AKAR = WEB.parent
sys.path.insert(0, str(AKAR))

from eksfilter import data, noise, risk, stats, teori  # noqa: E402
from eksfilter.eksperimen import Kasus, _butterworth_bawaan, _silang  # noqa: E402
from eksfilter.filters import TEPI, Keluarga, butterworth, keluarga_filter, moving_average  # noqa: E402

CFG = json.loads((AKAR / "config.json").read_text(encoding="utf-8"))
SKALA = {"intel": (-38.4, 0.0098), "cubems": (0.0, 0.01)}  # suhu = awal + langkah x bilangan bulat
KOSONG, LONCAT = 128, 127  # penanda satu bita: sampel hilang, dan selisih yang tidak muat dalam satu bita


def muat(nama: str) -> Kasus:
    if nama == "intel":
        jendela, sesi = data.jendela_intel(CFG, AKAR)
    else:
        jendela, sesi, _ = data.jendela_cubems(CFG, AKAR)
    return Kasus(jendela, sesi, CFG, CFG[nama]["langkah_adc_c"])


def bulat(x, angka: int = 7):
    """Bulatkan ke sejumlah angka penting; NaN menjadi None."""
    if isinstance(x, (list, tuple, np.ndarray)):
        return [bulat(v, angka) for v in x]
    x = float(x)
    return None if not math.isfinite(x) else float(f"{x:.{angka}g}")


def tulis(p: Path, isi) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(isi, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    print(f"  {p.relative_to(AKAR)}  {p.stat().st_size / 1024:.0f} KB")


# ---------------------------------------------------------------- tabel hasil

def nilai_csv(v: str):
    if v == "":
        return None
    if v in ("True", "False"):
        return v == "True"
    try:
        return int(v) if v.lstrip("-").isdigit() else float(v)
    except ValueError:
        return v


def tabel() -> None:
    isi = {"ringkasan": json.loads((AKAR / "hasil/ringkasan.json").read_text(encoding="utf-8")), "config": CFG}
    for nama in ("intel", "cubems"):
        isi[nama] = {}
        for p in sorted((AKAR / "hasil" / nama).glob("*.csv")):
            with open(p, encoding="utf-8", newline="") as f:
                baris = [{k: nilai_csv(v) for k, v in b.items()} for b in csv.DictReader(f)]
            if "sensor" in (baris[0] if baris else {}):  # nama sensor tetap teks
                baris = [{**b, "sensor": str(b["sensor"])} for b in baris]
            isi[nama][p.stem] = baris
            tujuan = WEB / "public/tabel" / nama / p.name
            tujuan.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(p, tujuan)
    with open(AKAR / "data/noise_literatur.csv", encoding="utf-8", newline="") as f:
        isi["literatur"] = [{k: nilai_csv(v) for k, v in b.items()} for b in csv.DictReader(f)]
    # kurva prediksi untuk gambar 4.5: keunggulan tiap filter terhadap MA jika kemiringan spektrumnya beta
    beta = np.round(np.arange(1.6, 4.61, 0.1), 2)
    isi["teori"] = {"beta": beta.tolist(), **{n: bulat([teori.keunggulan(n, float(b)) for b in beta], 5) for n in ("Butterworth orde 1", "Butterworth orde 2", "Butterworth orde 4", "Savitzky-Golay")}}
    shutil.copyfile(AKAR / "hasil/ringkasan.json", WEB / "public/tabel/ringkasan.json")
    tulis(WEB / "data/tabel.json", isi)


# ---------------------------------------------------------------- rujukan

BACAAN = {"teks lengkap": "penuh", "bagian yang dikutip": "bagian", "abstrak resmi": "abstrak", "dokumentasi resmi": "resmi", "data terbitan saja": "data"}


def rujukan() -> None:
    """Daftar rujukan dan bukti isi kutipannya, dari crosscheck/cek_6_rujukan.xlsx dan terjemahannya."""
    from openpyxl import load_workbook

    inggris = json.loads((WEB / "skrip/rujukan_en.json").read_text(encoding="utf-8"))
    lembar = load_workbook(AKAR / "crosscheck/cek_6_rujukan.xlsx", data_only=True).active
    isi = []
    for b in lembar.iter_rows(min_row=11, values_only=True):
        if not isinstance(b[0], int):
            continue
        no, no_en, penulis, judul, untuk, bukti, _, dibaca, tautan = b[:9]
        untuk_en, bukti_en = inggris[str(no)]
        isi.append({"no": no, "no_en": no_en if isinstance(no_en, int) else None, "judul": judul, "dibaca": BACAAN[dibaca], "tautan": tautan,
                    "id": {"penulis": penulis, "untuk": untuk, "bukti": bukti},
                    "en": {"penulis": penulis.replace(" dkk.", " et al.").replace(" dan ", " and "), "untuk": untuk_en, "bukti": bukti_en or bukti}})
    assert len(isi) == len(inggris)
    tulis(WEB / "data/rujukan.json", isi)


# ---------------------------------------------------------------- hasil tiap sensor

def per_sensor(nama: str) -> dict:
    k = muat(nama)
    j = k.jendela
    sensor = np.unique(j.sensor)
    bawaan = _butterworth_bawaan(k.keluarga["Butterworth"])
    kombinasi = {"ma": [(t, k.keluarga["MA"], t) for t in (*TEPI, "reflect")],
                 "bw": [(t, k.keluarga["Butterworth"], t) for t in TEPI] + [("odd9", bawaan, "odd")]}
    keluar = {"sensor": sensor.tolist(), "sigma": k.sigma, "ma": {}, "bw": {}, "jendela_ma": {}, "nu3_bw": {}}
    for filter_, daftar in kombinasi.items():
        for tepi, kel, t in daftar:
            r = risk.risiko(kel, j, t)["seluruh"]
            rmse, dipilih = [], []
            for s in k.sigma:
                mse, i = _silang(r.mse(s), j.sensor)
                rmse.append(bulat(stats.rmse_sensor(mse, j.sensor)[0]))
                dipilih.append(kel.parameter[i])
            keluar[filter_][tepi] = rmse
            keluar["jendela_ma" if filter_ == "ma" else "nu3_bw"][tepi] = bulat(dipilih)

    urut = sorted(sensor.tolist() if nama == "cubems" else k.noise_sensor["sensor"], key=lambda s: (len(s), s))
    tabel_noise = k.noise_sensor.set_index("sensor")
    malam = j.mulai_s / 3600 % 24 >= 18
    y = np.where(j.ada, j.acuan, np.nan)
    ma = k.keluarga["MA"]
    dengan_kosong = Keluarga("MA", (1,) + ma.parameter, (0.5,) + ma.nu3, moving_average)
    rmse_asli, _ = stats.rmse_sensor(risk.sure_noise_asli(dengan_kosong, j, k.tepi, k.sigma_jendela("tenang")), j.sensor)
    terbaik = dict(zip(sensor, np.array(dengan_kosong.parameter)[rmse_asli.argmin(axis=0)]))

    baris = []
    for s in urut:
        kolom = np.flatnonzero(j.sensor == s)
        jam: list[list[np.ndarray]] = [[] for _ in range(24)]
        for t0, x in k.sesi[s]:
            if len(x) > 3 * noise.BLOK:
                awal, varians = noise.varians_blok(x)
                h = ((t0 + awal * j.periode_s) // 3600 % 24).astype(int)
                for q in range(24):
                    jam[q].append(varians[h == q])
        jam = [np.concatenate(v) for v in jam]
        i_malam = kolom[malam[kolom]]
        b = tabel_noise.loc[s]
        baris.append({
            "id": s, "bacaan": int(b["jumlah_sampel"]), "derau": bulat(b["tenang"]), "batas_atas": bulat(b["selisih_2"]),
            "derau_malam": bulat(noise.noise_tenang(list(y[:, i_malam].T))) if len(i_malam) >= 2 else None,
            "derau_jam": [bulat(math.sqrt(np.median(v)), 4) if len(v) >= 3 else None for v in jam],
            "rekaman": len(kolom), "kelengkapan": bulat(j.ada[:, kolom].mean(), 4) if len(kolom) else None,
            "jendela_terbaik": int(terbaik[s]) if s in terbaik else None,
        })
    return keluar | {"daftar": baris, "periode_s": j.periode_s, "n": j.n, "jumlah_rekaman": j.acuan.shape[1]}


# ---------------------------------------------------------------- rekaman asli untuk dihitung ulang

def kemas(nama: str) -> None:
    """Semua sesi yang dipakai (selisih antarbacaan, satu bita per sampel) dan letak tiap rekaman 6 jam di dalam sesinya."""
    k = muat(nama)
    j, (awal, langkah) = k.jendela, SKALA[nama]
    badan, sesi, letak, dasar = bytearray(), [], {}, 0
    urut = list(k.sesi)
    for i, s in enumerate(urut):
        for t0, x in k.sesi[s]:
            if len(x) <= 3 * noise.BLOK:  # terlalu pendek: tidak dipakai penaksir derau maupun rekaman 6 jam
                continue
            ada = np.isfinite(x)
            q = np.round((x[ada] - awal) / langkah).astype(int)
            assert np.abs(awal + langkah * q - x[ada]).max(initial=0) < 1e-9, (nama, s)
            selisih = np.full(len(x), KOSONG)
            selisih[ada] = np.diff(q, prepend=0)
            for d, g in zip(selisih.tolist(), ada.tolist()):
                if not g:
                    badan.append(KOSONG)
                elif -127 <= d <= 126:
                    badan.append(d & 255)
                else:
                    badan += bytes((LONCAT,)) + int(d).to_bytes(2, "little", signed=True)
            letak.setdefault(s, []).append((len(sesi), t0, x))
            sesi.append([i, round(t0, 3), len(x)])
            dasar += len(x)
    rekaman = []
    for c, (s, mulai) in enumerate(zip(j.sensor.tolist(), j.mulai_s.tolist())):
        n, t0, x = next(v for v in letak[s] if -1e-6 <= mulai - v[1] <= (len(v[2]) - j.n) * j.periode_s + 1e-6)
        o = round((mulai - t0) / j.periode_s)
        x, ada = x[o:o + j.n], j.ada[:, c]  # letaknya harus menunjuk ke bacaan yang sama persis
        assert np.array_equal(np.isfinite(x), ada) and np.array_equal(x[ada], j.acuan[ada, c]), (nama, c)
        rekaman.append([n, o])
    kepala = json.dumps({"dataset": nama, "periode_s": j.periode_s, "n": j.n, "awal": awal, "langkah": langkah, "sensor": urut, "sesi": sesi,
                         "rekaman": rekaman, "koreksi_median": {m: noise._koreksi_median(m) for m in range(noise.MIN_PER_BLOK, noise.BLOK + 1)}},
                        separators=(",", ":")).encode()
    p = WEB / f"public/rekaman/{nama}.bin"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(gzip.compress(struct.pack("<I", len(kepala)) + kepala + bytes(badan), 9, mtime=0))
    print(f"  {p.relative_to(AKAR)}  {p.stat().st_size / 1e6:.2f} MB, {len(sesi)} sesi, {dasar} sampel, {len(rekaman)} rekaman")


# ---------------------------------------------------------------- contoh rekaman

def jejak_gcv(kel: Keluarga, ada: np.ndarray) -> dict:
    """tr(H W) / N dan tr(H) / n tiap parameter: berapa banyak tiap bacaan ikut menentukan hasilnya sendiri."""
    n = len(ada)
    h = [kel.terapkan(np.eye(n), p, CFG["tepi_utama"]) for p in kel.parameter]
    return {"asli": bulat([risk.jejak_bacaan_asli(x, ada, risk.interpolasi(ada))[0] for x in h], 10), "semua": bulat([np.trace(x) / n for x in h], 10)}


def contoh() -> None:
    """Satu rekaman siang yang bergejolak dan satu rekaman malam yang tenang per dataset, plus satu rekaman yang berlubang."""
    isi = []
    for nama in ("intel", "cubems"):
        k = muat(nama)
        j, (awal, langkah) = k.jendela, SKALA[nama]
        jam, lengkap = j.mulai_s / 3600 % 24, j.ada.mean(axis=0)
        gerak = np.abs(np.diff(j.acuan[::max(1, j.n // 72)], axis=0)).sum(axis=0)
        miring = np.minimum(np.abs(j.acuan[0] - j.acuan[j.n // 12]), np.abs(j.acuan[-1] - j.acuan[-j.n // 12]))
        def pilih(syarat, skor, kuantil=0.95):  # tidak pernah kasus yang paling ekstrem
            i = np.flatnonzero(syarat)
            return int(i[np.argsort(skor[i])[round(kuantil * (len(i) - 1))]])
        daftar = {"siang": pilih((jam >= 7) & (jam < 13) & (lengkap > (0.9 if nama == "intel" else 0.97)), miring),
                  "malam": pilih((jam >= 18) & (lengkap > (0.9 if nama == "intel" else 0.97)), -gerak)}
        if nama == "intel":
            daftar["berlubang"] = pilih((lengkap < 0.65) & (jam >= 7) & (jam < 15), gerak, 0.5)
        for jenis, c in daftar.items():
            q = np.round((j.acuan[:, c] - awal) / langkah).astype(int)
            isi.append({"dataset": nama, "jenis": jenis, "sensor": str(j.sensor[c]), "mulai_s": float(j.mulai_s[c]), "periode_s": j.periode_s,
                        "awal": awal, "langkah": langkah, "q": [int(v) if g else None for v, g in zip(q, j.ada[:, c])],
                        "jejak": {f: jejak_gcv(k.keluarga[n], j.ada[:, [c]]) for f, n in (("ma", "MA"), ("bw", "Butterworth"))}})
    tulis(WEB / "data/contoh.json", isi)


# ---------------------------------------------------------------- acuan untuk uji TypeScript

def acuan() -> None:
    acak = np.random.default_rng(11)
    kasus = []
    for n in (720, 360):
        x = np.cumsum(acak.normal(size=n)) * 0.02 + 21
        kel = keluarga_filter(n)
        for w in (kel["MA"].parameter[0], kel["MA"].parameter[9], kel["MA"].parameter[-1]):
            for t in (*TEPI, "reflect"):
                kasus.append({"filter": "ma", "n": n, "tepi": t, "p": w, "y": moving_average(x[:, None], w, t)[:, 0].tolist()})
        for i in (0, len(kel["Butterworth"].parameter) // 2, -1):
            v = kel["Butterworth"].parameter[i]
            for t in TEPI:
                kasus.append({"filter": "bw", "n": n, "tepi": t, "p": v, "y": butterworth(x[:, None], v, t)[:, 0].tolist()})
            kasus.append({"filter": "bw", "n": n, "tepi": "odd9", "p": v, "y": butterworth(x[:, None], v, "odd", pad=9)[:, 0].tolist()})
        kasus.append({"filter": "masukan", "n": n, "x": x.tolist(), "ma": list(kel["MA"].parameter), "nu3_ma": list(kel["MA"].nu3), "nu3_bw": list(kel["Butterworth"].parameter)})
    # GCV pada satu rekaman berlubang dengan derau tertentu
    k = muat("intel")
    c = int(np.argmin(np.abs(k.jendela.ada.mean(axis=0) - 0.65)))
    j = k.jendela.pilih(np.array([c]))
    kiri, kanan, b = risk.interpolasi(j.ada)
    e = acak.normal(size=j.acuan.shape) * 0.5
    y = j.acuan + np.take_along_axis(e, kiri, 0) * (1 - b) + np.take_along_axis(e, kanan, 0) * b
    kel, gcv = k.keluarga["Butterworth"], []
    for p in kel.parameter:
        h, f = kel.terapkan(np.eye(j.n), p, "even"), kel.terapkan(y, p, "even")
        ada = j.ada[:, 0]
        gcv.append({"asli": float(((y - f)[ada, 0] ** 2).mean() / (1 - risk.jejak_bacaan_asli(h, j.ada, (kiri, kanan, b))[0]) ** 2),
                    "semua": float(((y - f) ** 2).mean() / (1 - np.trace(h) / j.n) ** 2), "galat": float(np.sqrt(((f - j.acuan)[ada, 0] ** 2).mean()))})
    tulis(WEB / "uji/acuan.json", {"kasus": kasus, "gcv": {"acuan": j.acuan[:, 0].tolist(), "ada": j.ada[:, 0].astype(int).tolist(), "y": y[:, 0].tolist(), "nilai": gcv}})


# ---------------------------------------------------------------- ZIP untuk reviewer

BACA_SAYA = """Kode dan hasil eksperimen penghalusan suhu
Code and results of the temperature smoothing experiments

ID
1. Pasang Python 3.10 atau lebih baru, lalu: pip install -r requirements.txt
2. Ambil data.txt.gz dari halaman Intel Lab Data (db.csail.mit.edu/labdata/labdata.html) dan simpan di folder data/.
3. python jalankan.py --hanya intel          hasil ditulis ke hasil/
   python jalankan.py --unduh-cubems         sekaligus mengunduh dataset kedua (205 MB)
4. python -m unittest discover -s tests -t . menjalankan tes

EN
1. Install Python 3.10 or later, then: pip install -r requirements.txt
2. Get data.txt.gz from the Intel Lab Data page (db.csail.mit.edu/labdata/labdata.html) and save it in data/.
3. python jalankan.py --hanya intel          writes the tables to hasil/
   python jalankan.py --unduh-cubems         also downloads the second dataset (205 MB)
4. python -m unittest discover -s tests -t . runs the tests

PROTOKOL.md holds the rules and hypotheses written before the main results (in Indonesian).
"""


def bungkus() -> None:
    p = WEB / "public/unduh/kode-dan-hasil.zip"
    p.parent.mkdir(parents=True, exist_ok=True)
    berkas = [AKAR / f for f in ("PROTOKOL.md", "config.json", "jalankan.py", "requirements.txt", "data/noise_literatur.csv", "data/segmen_uji_awal.csv", "hasil/ringkasan.json")]
    for pola in ("eksfilter/*.py", "tests/*.py", "hasil/*/*.csv"):
        berkas += sorted(AKAR.glob(pola))
    with zipfile.ZipFile(p, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        def masuk(nama: str, isi: bytes) -> None:
            i = zipfile.ZipInfo(f"kode-dan-hasil/{nama}", (2026, 12, 28, 0, 0, 0))
            i.compress_type, i.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(i, isi)
        masuk("BACA_SAYA.txt", BACA_SAYA.replace("\n", "\r\n").encode())
        for b in berkas:
            masuk(b.relative_to(AKAR).as_posix(), b.read_bytes())
    print(f"  {p.relative_to(AKAR)}  {p.stat().st_size / 1024:.0f} KB, {len(berkas) + 1} berkas")


if __name__ == "__main__":
    tabel()
    rujukan()
    bungkus()
    with ProcessPoolExecutor(4) as kerja:
        tugas = [kerja.submit(kemas, n) for n in ("intel", "cubems")] + [kerja.submit(contoh), kerja.submit(acuan)]
        if "--cepat" not in sys.argv:
            hasil = {n: kerja.submit(per_sensor, n) for n in ("intel", "cubems")}
            tulis(WEB / "data/sensor.json", {n: f.result() for n, f in hasil.items()})
        for t in tugas:
            t.result()
