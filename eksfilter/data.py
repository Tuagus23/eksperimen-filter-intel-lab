"""Membaca Intel Lab dan CU-BEMS menjadi jendela suhu pada grid sampel aslinya."""

from __future__ import annotations

import csv
import gzip
import hashlib
import urllib.request
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path

import numpy as np

HARI_AWAL_INTEL = date(2004, 2, 28)
HARI_AWAL = {"Intel Lab": HARI_AWAL_INTEL, "CU-BEMS": date(2018, 7, 1)}  # detik ke-0 tiap dataset, waktu setempat
SUHU_JENUH_C = 100.0       # di atas ini bacaan pasti rusak; nilai jenuh ADC-nya 122,153 °C
TOLERANSI_JITTER_S = 25.0  # beda waktu terima terhadap epoch; lebih dari ini berarti mote mulai ulang

# Figshare 10.6084/m9.figshare.11726517.v6: nama berkas -> (id unduhan, MD5)
CUBEMS_2018 = {
    "2018Floor2.csv": (21350166, "c0fb626a0149c29fd00a0d0d06e3472d"),
    "2018Floor3.csv": (21350151, "e1f2385af5dabefd63b1f98caf44fe18"),
    "2018Floor4.csv": (21350157, "1397b807889337451bc0deba79dd5333"),
    "2018Floor5.csv": (21350148, "b394e07b6f9245becc0dbc34544334c8"),
    "2018Floor6.csv": (21350154, "e4074802fd7973a87e620a9ea1a381b6"),
    "2018Floor7.csv": (21350145, "9ff3859e4b0fd74e142b81ddfaac50a9"),
}


@dataclass(frozen=True)
class Jendela:
    """Kumpulan jendela dengan panjang sama. Sumbu 0 = waktu, sumbu 1 = jendela."""

    nama: str
    periode_s: float
    acuan: np.ndarray    # suhu; celah diisi interpolasi linear
    ada: np.ndarray      # True untuk sampel asli
    sensor: np.ndarray   # nama sensor tiap jendela
    mulai_s: np.ndarray  # detik sejak hari pertama dataset

    @property
    def n(self) -> int:
        return self.acuan.shape[0]

    def pilih(self, kolom: np.ndarray) -> "Jendela":
        return Jendela(self.nama, self.periode_s, self.acuan[:, kolom], self.ada[:, kolom], self.sensor[kolom], self.mulai_s[kolom])

    def potong(self, n_baru: int) -> "Jendela":
        """Pecah tiap jendela menjadi potongan berurutan yang lebih pendek."""
        k = self.n // n_baru
        def pecah(x):
            return np.concatenate([x[i * n_baru:(i + 1) * n_baru] for i in range(k)], axis=1)
        mulai = np.concatenate([self.mulai_s + i * n_baru * self.periode_s for i in range(k)])
        return Jendela(self.nama, self.periode_s, pecah(self.acuan), pecah(self.ada), np.tile(self.sensor, k), mulai)


# ---------------------------------------------------------------- Intel Lab

def baca_intel(cfg: dict, akar: Path) -> dict[str, np.ndarray]:
    """Baris suhu yang sah: mote, epoch, detik, suhu, dan `hitungan` baris per tahap penyaringan. Disimpan di data/intel.npz."""
    berkas = akar / cfg["berkas"]
    cache = berkas.with_name("intel.npz")
    kunci = f"v2|{cfg['sha256']}|{cfg['tegangan_min_v']}|{cfg['suhu_c']}"
    if cache.exists():
        with np.load(cache) as z:
            if str(z["kunci"]) == kunci:
                return {k: z[k] for k in ("mote", "epoch", "detik", "suhu", "hitungan")}
    if not berkas.is_file():
        raise FileNotFoundError(f"Dataset tidak ditemukan: {berkas}. Salin data.txt.gz dari proyek lama ke folder data/.")
    if hashlib.sha256(berkas.read_bytes()).hexdigest() != cfg["sha256"]:
        raise ValueError(f"Isi {berkas} berbeda dari dataset yang dipakai penelitian ini (SHA-256 tidak cocok).")

    bawah, atas = cfg["suhu_c"]
    kolom: list[tuple[int, int, float, float]] = []
    hari0 = HARI_AWAL_INTEL.toordinal()
    terbaca = jenuh = jenuh_lolos = 0
    with gzip.open(berkas, "rt", encoding="utf-8", errors="replace") as sumber:
        for baris in sumber:
            bagian = baris.rstrip("\r\n").split(" ")  # kolom kosong tetap terhitung
            try:
                epoch, mote = int(bagian[2]), int(bagian[3])
                suhu, tegangan = float(bagian[4]), float(bagian[7])
                if not 1 <= mote <= 54:
                    continue
                cukup = tegangan >= cfg["tegangan_min_v"]
                terbaca += 1
                jenuh += suhu > SUHU_JENUH_C
                jenuh_lolos += suhu > SUHU_JENUH_C and cukup
                if not (cukup and bawah < suhu < atas):
                    continue
                jam, menit, detik = bagian[1].split(":")
                hari = date.fromisoformat(bagian[0]).toordinal() - hari0
            except (IndexError, ValueError):
                continue
            kolom.append((mote, epoch, hari * 86400 + int(jam) * 3600 + int(menit) * 60 + float(detik), suhu))
    mote, epoch, detik, suhu = (np.array(k) for k in zip(*kolom))
    hasil = {"mote": mote.astype(np.int16), "epoch": epoch.astype(np.int64), "detik": detik, "suhu": suhu,
             "hitungan": np.array([terbaca, jenuh, jenuh_lolos, len(kolom)])}
    np.savez_compressed(cache, kunci=kunci, **hasil)
    return hasil


def _sesi_mentah(baris: dict[str, np.ndarray], mote: int, periode_s: float):
    """Epoch, waktu terima, dan suhu tiap sesi. Sesi baru dimulai saat waktu terima tidak lagi sejalan dengan epoch."""
    milik = baris["mote"] == mote
    urut = np.argsort(baris["detik"][milik], kind="stable")
    epoch, detik, suhu = (baris[k][milik][urut] for k in ("epoch", "detik", "suhu"))
    if len(epoch) < 2:
        return
    geser = detik - periode_s * epoch  # tetap selama penghitung epoch tidak mulai ulang
    for potong in np.split(np.arange(len(epoch)), np.flatnonzero(np.abs(np.diff(geser)) > TOLERANSI_JITTER_S) + 1):
        e, i = np.unique(epoch[potong], return_index=True)
        yield e, detik[potong][i], suhu[potong][i]


def sesi_intel(baris: dict[str, np.ndarray], mote: int, periode_s: float, lonjakan_c: float) -> list[tuple[float, np.ndarray]]:
    """Deret suhu per sesi pada grid epoch; epoch yang hilang = NaN."""
    sesi = []
    for epoch, detik, suhu in _sesi_mentah(baris, mote, periode_s):
        deret = np.full(epoch[-1] - epoch[0] + 1, np.nan)
        deret[epoch - epoch[0]] = suhu
        sesi.append((float(detik[0]), buang_lonjakan(deret, lonjakan_c)))
    return sesi


def periksa_periode(baris: dict[str, np.ndarray], periode_s: float, epoch_min: int = 2000) -> dict[str, float]:
    """Ukur detik per epoch dari waktu terima, dan bandingkan epoch dengan timestamp sebagai penunjuk waktu sampel.

    Perbandingan memakai tiga bacaan berurutan saat suhu berubah cepat: makin tepat penunjuk waktunya,
    makin kecil beda bacaan tengah terhadap garis lurus antara kedua tetangganya.
    """
    kemiringan, beda_epoch, beda_waktu = [], [], []
    for mote in np.unique(baris["mote"]):
        for epoch, detik, suhu in _sesi_mentah(baris, mote, periode_s):
            if epoch[-1] - epoch[0] >= epoch_min:
                kemiringan.append(np.polyfit(epoch - epoch[0], detik, 1)[0])
            langkah = np.diff(epoch)
            i = np.flatnonzero((langkah[:-1] == 1) & (langkah[1:] == 1))
            a, b, c = suhu[i], suhu[i + 1], suhu[i + 2]
            cepat = (np.abs(c - a) > 0.15) & (np.abs(c - a) < 2)
            porsi = (detik[i + 1] - detik[i]) / (detik[i + 2] - detik[i])
            beda_epoch.append((b - (a + c) / 2)[cepat])
            beda_waktu.append((b - a - porsi * (c - a))[cepat])
    mad = [1.4826 * float(np.median(np.abs(np.concatenate(x)))) for x in (beda_epoch, beda_waktu)]
    return {"jumlah_sesi": len(kemiringan), "detik_per_epoch_median": float(np.median(kemiringan)), "detik_per_epoch_min": float(min(kemiringan)),
            "detik_per_epoch_maks": float(max(kemiringan)), "sisa_c_dengan_epoch": mad[0], "sisa_c_dengan_timestamp": mad[1]}


def buang_lonjakan(deret: np.ndarray, ambang: float) -> np.ndarray:
    """Hapus satu sampel yang melompat > ambang padahal kedua tetangganya sepakat."""
    letak = np.flatnonzero(np.isfinite(deret))
    if len(letak) < 3:
        return deret
    v = deret[letak]
    dekat = (np.diff(letak)[:-1] <= 2) & (np.diff(letak)[1:] <= 2)
    lonjak = dekat & (np.abs(v[1:-1] - (v[:-2] + v[2:]) / 2) > ambang) & (np.abs(v[:-2] - v[2:]) < ambang / 4)
    bersih = deret.copy()
    bersih[letak[1:-1][lonjak]] = np.nan
    return bersih


def segmen_uji_awal(berkas: Path) -> dict[str, tuple[float, float]]:
    awal = datetime.combine(HARI_AWAL_INTEL, datetime.min.time())
    with open(berkas, encoding="utf-8") as sumber:
        return {str(int(b["mote"])): tuple((datetime.fromisoformat(b[k]) - awal).total_seconds() for k in ("mulai", "selesai"))
                for b in csv.DictReader(sumber)}


# ---------------------------------------------------------------- CU-BEMS

def unduh_cubems(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for nama, (kode, md5) in CUBEMS_2018.items():
        tujuan = folder / nama
        if tujuan.exists() and hashlib.md5(tujuan.read_bytes()).hexdigest() == md5:
            continue
        print(f"Mengunduh {nama} ...", flush=True)
        with urllib.request.urlopen(f"https://ndownloader.figshare.com/files/{kode}", timeout=300) as respons:
            isi = respons.read()
        if hashlib.md5(isi).hexdigest() != md5:
            raise ValueError(f"Unduhan {nama} rusak (MD5 tidak cocok).")
        tujuan.write_bytes(isi)


def perbaiki_desimal(deret: np.ndarray) -> tuple[np.ndarray, int, int]:
    """CU-BEMS menulis 25,07 sebagai 25,7. Untuk nilai satu desimal, pilih arti yang terdekat dengan tetangganya.

    Mengembalikan deret, jumlah nilai yang ambigu, dan jumlah yang diperbaiki.
    """
    ada = np.isfinite(deret)
    pecahan = np.where(ada, np.round(np.nan_to_num(deret) * 100) % 100, -1)
    ambigu = (pecahan > 0) & (pecahan % 10 == 0)
    pasti = np.flatnonzero(ada & ~ambigu)
    if len(pasti) < 2:
        return deret, int(ambigu.sum()), 0
    alternatif = np.floor(np.nan_to_num(deret)) + pecahan / 1000  # x,70 -> x,07
    tetangga = np.interp(np.arange(len(deret)), pasti, deret[pasti])
    ganti = ambigu & (np.abs(alternatif - tetangga) < np.abs(deret - tetangga))
    return np.where(ganti, alternatif, deret), int(ambigu.sum()), int(ganti.sum())


def baca_cubems(folder: Path) -> tuple[dict[str, np.ndarray], dict[str, float]]:
    """Deret suhu 1 menit per zona (NaN = hilang) setelah format desimalnya diperbaiki, dan ringkasan perbaikan."""
    import pandas as pd

    cache = folder.parent / "cubems.npz"
    if cache.exists():
        with np.load(cache) as z:
            isi = {k: z[k] for k in z.files}
        if "_pecahan_01_sampai_09" in isi:
            return {k: v for k, v in isi.items() if not k.startswith("_")}, {k[1:]: float(v) for k, v in isi.items() if k.startswith("_")}
    deret, nilai, ambigu, ganti, pecahan = {}, 0, 0, 0, np.zeros(100, int)
    for nama in CUBEMS_2018:
        tabel = pd.read_csv(folder / nama, usecols=lambda k: k.endswith("(degC)"))
        for kolom in tabel:
            x = tabel[kolom].to_numpy(float)
            if np.isfinite(x).mean() < 0.01:
                continue
            pecahan += np.bincount((np.round(x[np.isfinite(x)] * 100) % 100).astype(int), minlength=100)
            x, a, g = perbaiki_desimal(x)
            nilai, ambigu, ganti = nilai + int(np.isfinite(x).sum()), ambigu + a, ganti + g
            deret[f"L{nama[9]}{kolom.split('_')[0]}"] = x
    puluhan = np.arange(10, 100, 10)
    lain = np.setdiff1d(np.arange(10, 100), puluhan)
    ringkas = {"jumlah_nilai": nilai, "nilai_ambigu": ambigu, "nilai_diperbaiki": ganti, "pecahan_01_sampai_09": int(pecahan[1:10].sum()),
               "rasio_pecahan_puluhan_terhadap_lain": pecahan[puluhan].mean() / pecahan[lain].mean()}
    np.savez_compressed(cache, **deret, **{f"_{k}": v for k, v in ringkas.items()})
    return deret, {k: float(v) for k, v in ringkas.items()}


# ---------------------------------------------------------------- Jendela

def potong_jendela(deret: np.ndarray, n: int, kelengkapan: float, celah_maks: int, langkah: int = 20) -> list[int]:
    """Indeks awal jendela yang tidak tumpang tindih, cukup lengkap, dan tanpa celah panjang."""
    ada = np.isfinite(deret)
    letak = np.flatnonzero(ada)
    if len(letak) == 0:
        return []
    jumlah = np.r_[0, np.cumsum(ada)]
    awal_celah = letak[:-1][np.diff(letak) > celah_maks]
    hasil, i = [], 0
    while i + n <= len(deret):
        if not ada[i]:
            i += 1
            continue
        celah = awal_celah[(awal_celah >= i) & (awal_celah < i + n - 1)]
        if len(celah):
            i = int(celah[-1]) + 1
        elif not ada[i + n - 1] or jumlah[i + n] - jumlah[i] < kelengkapan * n:
            i += langkah
        else:
            hasil.append(i)
            i += n
    return hasil


def susun(nama: str, periode_s: float, sesi: dict[str, list[tuple[float, np.ndarray]]], n: int, kelengkapan: float,
          celah_maks: int, larang: dict[str, tuple[float, float]] | None = None) -> Jendela:
    """Gabungkan jendela semua sensor. `larang` = rentang waktu per sensor yang tidak boleh dipakai."""
    acuan, ada, sensor, mulai = [], [], [], []
    for id_sensor, daftar in sesi.items():
        a, b = (larang or {}).get(id_sensor, (np.inf, -np.inf))
        for t0, deret in daftar:
            waktu = t0 + periode_s * np.arange(len(deret))
            deret = np.where((waktu >= a) & (waktu <= b), np.nan, deret)
            for i in potong_jendela(deret, n, kelengkapan, celah_maks):
                x = deret[i:i + n]
                g = np.isfinite(x)
                acuan.append(np.interp(np.arange(n), np.flatnonzero(g), x[g]))
                ada.append(g)
                sensor.append(id_sensor)
                mulai.append(waktu[i])
    return Jendela(nama, periode_s, np.array(acuan).T, np.array(ada).T, np.array(sensor), np.array(mulai))


def jendela_intel(cfg: dict, akar: Path) -> tuple[Jendela, dict[str, list[tuple[float, np.ndarray]]]]:
    c = cfg["intel"]
    baris = baca_intel(c, akar)
    sesi = {str(m): sesi_intel(baris, m, c["periode_s"], cfg["lonjakan_c"]) for m in range(1, 55)}
    jendela = susun("Intel Lab", c["periode_s"], sesi, c["sampel_per_jendela"], cfg["kelengkapan_min"], c["celah_maks_sampel"],
                    segmen_uji_awal(akar / c["segmen_uji_awal"]))
    return jendela, sesi


def jendela_cubems(cfg: dict, akar: Path) -> tuple[Jendela, dict[str, list[tuple[float, np.ndarray]]], dict[str, float]]:
    c = cfg["cubems"]
    deret, ringkas = baca_cubems(akar / c["folder"])
    sesi = {k: [(0.0, buang_lonjakan(x, cfg["lonjakan_c"]))] for k, x in deret.items()}
    return susun("CU-BEMS", c["periode_s"], sesi, c["sampel_per_jendela"], cfg["kelengkapan_min"], c["celah_maks_sampel"]), sesi, ringkas
