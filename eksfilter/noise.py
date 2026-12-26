"""Penaksir noise per sensor dari deret suhu yang boleh berisi NaN (sampel hilang)."""

from __future__ import annotations

import math
from functools import lru_cache

import numpy as np

GAIN_SELISIH = {1: 2, 2: 6, 3: 20}  # jumlah kuadrat koefisien selisih orde k
BLOK = 20                           # selisih orde 2 per blok tenang (10 menit pada 30 detik)
MIN_PER_BLOK = 8


def selisih_rms(deret: list[np.ndarray], orde: int) -> float:
    """RMS selisih orde k, dinormalkan agar sama dengan sigma untuk noise putih. Ikut naik jika suhunya bergejolak."""
    d = np.concatenate([np.diff(x, orde) for x in deret])
    d = d[np.isfinite(d)]
    return math.sqrt(np.mean(d ** 2) / GAIN_SELISIH[orde])


@lru_cache(maxsize=None)
def _koreksi_median(m: int) -> float:
    """Median rata-rata kuadrat m selisih orde 2 dari noise putih baku; sedikit di bawah 1 karena sebarannya miring."""
    d = np.diff(np.random.default_rng(7).normal(size=(m + 2, 40000)), 2, axis=0)
    return float(np.median((d ** 2).mean(axis=0)) / 6)


def noise_tenang(deret: list[np.ndarray]) -> float:
    """Median varians lokal (blok 20 selisih orde 2). Tahan terhadap potongan yang suhunya berubah cepat."""
    lokal = []
    for x in deret:
        d2 = np.diff(x, 2) ** 2
        k = len(d2) // BLOK
        if k == 0:
            continue
        blok = d2[:k * BLOK].reshape(k, BLOK)
        jumlah = np.isfinite(blok).sum(axis=1)
        for m in np.unique(jumlah[jumlah >= MIN_PER_BLOK]):
            lokal.append(np.nanmean(blok[jumlah == m], axis=1) / 6 / _koreksi_median(int(m)))
    return math.sqrt(np.median(np.concatenate(lokal))) if lokal else math.nan


def noise_tenang_kolom(y: np.ndarray) -> np.ndarray:
    """Versi cepat untuk banyak deret lengkap sekaligus [waktu, deret]."""
    d2 = np.diff(y, 2, axis=0) ** 2
    k = len(d2) // BLOK
    lokal = d2[:k * BLOK].reshape(k, BLOK, -1).mean(axis=1) / 6
    return np.sqrt(np.median(lokal, axis=0) / _koreksi_median(BLOK))


def sisa_rata_rata(deret: list[np.ndarray], periode_s: float, blok_s: float = 900.0) -> float:
    """Cara Liesegang dkk. (2021): bacaan tiap interval 15 menit dikurangi rata-rata jendela 45 menit di sekitarnya."""
    m = round(blok_s / periode_s)
    kuadrat, banyak = 0.0, 0
    for x in deret:
        k = len(x) // m
        if k < 3:
            continue
        blok = x[:k * m].reshape(k, m)
        ada = np.isfinite(blok)
        jumlah, total = ada.sum(axis=1), np.where(ada, blok, 0).sum(axis=1)
        n3 = jumlah[:-2] + jumlah[1:-1] + jumlah[2:]
        with np.errstate(invalid="ignore"):
            rata = (total[:-2] + total[1:-1] + total[2:]) / n3
        sisa = (blok[1:-1] - rata[:, None])[ada[1:-1]]
        kuadrat, banyak = kuadrat + float(np.sum(sisa ** 2)), banyak + len(sisa)
    return math.sqrt(kuadrat / banyak) if banyak else math.nan


def simpangan_allan(deret: list[np.ndarray], jendela: tuple[int, ...]) -> np.ndarray:
    """Simpangan Allan untuk data berlubang, dengan bobot |C_t||C_(t-tau)| dari Haeri dkk. (2021), Pers. 6-7."""
    hasil = []
    for m in jendela:
        atas = bawah = 0.0
        for x in deret:
            if len(x) < 2 * m:
                continue
            ada = np.isfinite(x)
            total = np.r_[0.0, np.cumsum(np.where(ada, x, 0.0))]
            jumlah = np.r_[0, np.cumsum(ada)]
            n = (jumlah[m:] - jumlah[:-m]).astype(float)
            rata = np.divide(total[m:] - total[:-m], n, out=np.zeros_like(n), where=n > 0)
            bobot = n[m:] * n[:-m]
            atas += float(np.sum(bobot * (rata[m:] - rata[:-m]) ** 2))
            bawah += 2 * float(np.sum(bobot))
        hasil.append(math.sqrt(atas / bawah) if bawah else math.nan)
    return np.array(hasil)


def autokorelasi_selisih(deret: list[np.ndarray]) -> float:
    """Autokorelasi lag-1 dari selisih pertama. Noise putih murni memberi -0,5; suhu yang mulus memberi nilai positif."""
    a = np.concatenate([np.diff(x)[:-1] for x in deret])
    b = np.concatenate([np.diff(x)[1:] for x in deret])
    ada = np.isfinite(a) & np.isfinite(b)
    return float(np.corrcoef(a[ada], b[ada])[0, 1])
