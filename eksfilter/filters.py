"""Filter linear nir-fase dengan kebijakan tepi yang bisa disamakan.

Semua filter bekerja pada sumbu 0 (waktu) untuk banyak deret sekaligus. Frekuensi dinyatakan dalam
siklus per sampel; kalikan dengan laju sampling untuk mendapat Hz.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from typing import Callable

import numpy as np
from scipy.linalg import solveh_banded
from scipy.optimize import brentq
from scipy.signal import butter, fftconvolve, savgol_coeffs, sosfilt, sosfiltfilt

TEPI = ("even", "odd", "replicate", "shrink")
_SCIPY = {"even": "even", "odd": "odd", "replicate": "constant"}
SETENGAH_DAYA = math.sqrt(0.5)


def perpanjang(x: np.ndarray, p: int, tepi: str) -> np.ndarray:
    """Tambah p sampel di kedua ujung. even = cermin, odd = cermin terbalik, replicate = nilai ujung diulang, nol = 0.

    reflect = cermin yang ikut mengulang nilai ujung, yaitu bawaan scipy.ndimage.uniform_filter1d.
    """
    if p == 0:
        return x
    if tepi == "nol":
        nol = np.zeros((p,) + x.shape[1:])
        return np.concatenate((nol, x, nol))
    if tepi == "replicate":
        return np.concatenate((np.repeat(x[:1], p, axis=0), x, np.repeat(x[-1:], p, axis=0)))
    if tepi == "reflect":
        return np.concatenate((x[p - 1::-1], x, x[:-p - 1:-1]))
    kiri, kanan = x[p:0:-1], x[-2:-p - 2:-1]
    if tepi == "odd":
        kiri, kanan = 2 * x[:1] - kiri, 2 * x[-1:] - kanan
    return np.concatenate((kiri, x, kanan))


def _dengan_tepi(inti: Callable[[np.ndarray], np.ndarray], x: np.ndarray, p: int, tepi: str) -> np.ndarray:
    """`inti` menerima deret yang sudah diperpanjang p sampel dan mengembalikan bagian aslinya.

    shrink = hasil filter dibagi hasil filter deret satuan, jadi bobot dinormalkan ulang pada data yang ada.
    """
    if tepi != "shrink":
        return inti(perpanjang(x, p, tepi))
    satuan = np.ones((len(x), 1))
    return inti(perpanjang(x, p, "nol")) / inti(perpanjang(satuan, p, "nol"))


# ---------------------------------------------------------------- filter

def moving_average(x: np.ndarray, jendela: int, tepi: str) -> np.ndarray:
    if jendela == 1:
        return x

    def inti(z):
        kumulatif = np.concatenate((np.zeros((1,) + z.shape[1:]), np.cumsum(z, axis=0)))
        return (kumulatif[jendela:] - kumulatif[:-jendela]) / jendela

    return _dengan_tepi(inti, x, jendela // 2, tepi)


def savitzky_golay(x: np.ndarray, jendela: int, tepi: str, orde: int = 2) -> np.ndarray:
    koefisien = savgol_coeffs(jendela, orde)[:, None]
    return _dengan_tepi(lambda z: fftconvolve(z, koefisien, mode="valid", axes=0), x, jendela // 2, tepi)


def panjang_pad(nu3: float, orde: int, n: int) -> int:
    """Cukup panjang agar respons filter meluruh sampai sekitar 1e-4, dibatasi panjang sinyal."""
    nu_c = cutoff_butterworth(nu3, orde)
    return min(n - 2, math.ceil(9 / (2 * math.pi * nu_c * math.sin(math.pi / (2 * orde)))))


def butterworth(x: np.ndarray, nu3: float, tepi: str, orde: int = 2, pad: int | None = None) -> np.ndarray:
    """Butterworth dua arah. `nu3` = frekuensi -3 dB SETELAH dua lintasan."""
    sos = butter(orde, cutoff_butterworth(nu3, orde), fs=1.0, output="sos")
    p = panjang_pad(nu3, orde, len(x)) if pad is None else pad
    if tepi != "shrink":
        return sosfiltfilt(sos, x, axis=0, padtype=_SCIPY[tepi], padlen=p)

    def inti(z):
        maju = sosfilt(sos, z, axis=0)
        return sosfilt(sos, maju[::-1], axis=0)[::-1][p:-p]

    return _dengan_tepi(inti, x, p, "shrink")


def whittaker(x: np.ndarray, nu3: float, tepi: str = "alami") -> np.ndarray:
    """Pemulus Whittaker-Henderson orde 2, setara Kalman smoother (RTS) dengan tren acak dan kondisi awal difus.

    Menyelesaikan (I + lam D'D) y = x. Batasnya ditangani oleh model, jadi `tepi` tidak dipakai.
    """
    n, lam = len(x), lambda_whittaker(nu3)
    utama = np.full(n, 6.0)
    utama[[0, -1]], utama[[1, -2]] = 1.0, 5.0
    sebelah = np.full(n, -4.0)
    sebelah[[1, -1]] = -2.0
    pita = np.vstack((np.full(n, lam), lam * sebelah, 1 + lam * utama))  # simpan pita atas
    return solveh_banded(pita, x, lower=False, check_finite=False)


# ---------------------------------------------------------------- bandwidth -3 dB

def respons_ma(nu, jendela: int):
    return np.sinc(jendela * np.asarray(nu, float)) / np.sinc(np.asarray(nu, float))


def respons_sg(nu, jendela: int, orde: int = 2):
    k = np.arange(jendela) - jendela // 2
    return np.cos(2 * np.pi * np.multiply.outer(np.asarray(nu, float), k)) @ savgol_coeffs(jendela, orde)


def _nu3(respons: Callable[[float], float], batas: float) -> float:
    """Frekuensi terkecil saat respons turun ke 1/sqrt(2)."""
    grid = np.linspace(1e-9, batas, 400)
    nilai = np.array([float(respons(v)) for v in grid]) - SETENGAH_DAYA
    i = int(np.argmax(nilai < 0))
    return brentq(lambda v: float(respons(v)) - SETENGAH_DAYA, grid[i - 1], grid[i])


@lru_cache(maxsize=None)
def nu3_ma(jendela: int) -> float:
    return _nu3(lambda v: respons_ma(v, jendela), min(0.5, 1 / jendela))


@lru_cache(maxsize=None)
def nu3_sg(jendela: int, orde: int = 2) -> float:
    return _nu3(lambda v: respons_sg(v, jendela, orde), min(0.5, 2.5 / jendela))


def cutoff_butterworth(nu3: float, orde: int) -> float:
    """Cutoff nominal (satu lintasan) yang memberi -3 dB di nu3 setelah dua lintasan."""
    return math.atan(math.tan(math.pi * nu3) / (math.sqrt(2) - 1) ** (1 / (2 * orde))) / math.pi


def lambda_whittaker(nu3: float) -> float:
    return (math.sqrt(2) - 1) / (2 * math.sin(math.pi * nu3)) ** 4


# ---------------------------------------------------------------- keluarga filter dan grid parameternya

@dataclass(frozen=True)
class Keluarga:
    nama: str
    parameter: tuple          # jendela (MA, SG) atau nu3 (Butterworth, Whittaker)
    nu3: tuple                # frekuensi -3 dB efektif tiap parameter
    terapkan: Callable[[np.ndarray, float, str], np.ndarray]

    def indeks_terdekat(self, nu3: float) -> int:
        return int(np.argmin(np.abs(np.log(np.array(self.nu3) / nu3))))


JENDELA_MA = (3, 5, 7, 9, 11, 13, 15, 19, 23, 27, 31, 37, 41, 51, 61, 71, 85, 101, 121, 143, 171, 201, 241)
JENDELA_SG = (5, 7, 9, 11, 15, 19, 23, 27, 33, 39, 47, 55, 67, 81, 97, 117, 141, 169, 203, 243, 291, 351)


def keluarga_filter(n: int, orde_butterworth: int = 2) -> dict[str, Keluarga]:
    """Grid parameter untuk jendela n sampel. Butterworth dan Whittaker memuat semua bandwidth milik MA."""
    ma = tuple(w for w in JENDELA_MA if w // 2 <= n - 2 and w <= n // 2)
    sg = tuple(w for w in JENDELA_SG if w // 2 <= n - 2 and w <= n // 2)
    nu_ma, nu_sg = tuple(nu3_ma(w) for w in ma), tuple(nu3_sg(w) for w in sg)
    halus = np.geomspace(nu_ma[-1], 0.3, 34)
    nu = tuple(sorted(set(nu_ma) | {float(v) for v in halus}, reverse=True))
    return {
        "MA": Keluarga("MA", ma, nu_ma, moving_average),
        "Butterworth": Keluarga("Butterworth", nu, nu, lambda x, v, tepi: butterworth(x, v, tepi, orde_butterworth)),
        "Savitzky-Golay": Keluarga("Savitzky-Golay", sg, nu_sg, savitzky_golay),
        "Whittaker": Keluarga("Whittaker", nu, nu, whittaker),
    }
