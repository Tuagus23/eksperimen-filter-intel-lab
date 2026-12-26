"""Prediksi parameter dan selisih antarfilter dari kemiringan spektrum suhu saja.

Untuk sinyal dengan spektrum daya S(f) = A f^-p dan derau putih, filter dengan respons H(f h) dan lebar jendela h memberi

    MSE(h) = A h^(p-1) B + c / h,   B = integral |1 - H(u)|^2 u^-p du,   c sebanding dengan sigma^2 V,   V = integral |H(u)|^2 du.

Minimumnya terjadi pada h yang sebanding dengan sigma^(2/p), dan nilai minimumnya sebanding dengan B^(1/p) V^((p-1)/p).
Di naskah, p ditulis beta, sedangkan B dan V ditulis K1 dan K2. Jadi peringkat filter hanya bergantung pada p. Berlaku di bagian tengah sinyal (tanpa pengaruh tepi) dan untuk p di antara 1 dan 5.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np
from scipy.signal import detrend, get_window

from .data import Jendela

_U = np.geomspace(1e-6, 1e4, 200_001)  # frekuensi dikali lebar jendela
_DU = np.gradient(_U)
_W = np.pi * _U
_BATAS = 2e-2  # di bawah ini 1 - H dihitung dari deret Taylor agar tidak kehilangan presisi



def _respons_sg() -> np.ndarray:
    """Savitzky-Golay orde 2 waktu kontinu: kernel (9 - 15 t^2) / 8 pada |t| < 1."""
    rata = np.sin(_W) / _W
    kuadrat = rata + 2 * np.cos(_W) / _W ** 2 - 2 * np.sin(_W) / _W ** 3
    return (9 * rata - 15 * kuadrat) / 4


FILTER = {
    # nama: (respons H(u), suku pertama 1 - H untuk u kecil)
    "MA": (np.sinc(_U), _W ** 2 / 6),
    "Butterworth orde 1": (1 / (1 + _U ** 2), _U ** 2),
    "Butterworth orde 2": (1 / (1 + _U ** 4), _U ** 4),
    "Butterworth orde 4": (1 / (1 + _U ** 8), _U ** 8),
    "Savitzky-Golay": (_respons_sg(), _W ** 4 / 280),
}


@lru_cache(maxsize=None)
def _mse_minimum(nama: str, p: float) -> float:
    """MSE terkecil yang bisa dicapai, sampai faktor yang sama untuk semua filter."""
    respons, kecil = FILTER[nama]
    galat = np.where(_U < _BATAS, kecil, 1 - respons)
    bias = float(np.sum(galat ** 2 * _U ** -p * _DU))
    varians = float(np.sum(respons ** 2 * _DU))
    return bias ** (1 / p) * varians ** ((p - 1) / p)


def keunggulan(nama: str, p: float) -> float:
    """Keunggulan RMSE (persen) sebuah filter terhadap MA pada parameter terbaik masing-masing."""
    if not 1 < p < 5:
        raise ValueError("p harus di antara 1 dan 5.")
    return 100 * (1 - (_mse_minimum(nama, float(p)) / _mse_minimum("MA", float(p))) ** 0.5)


def pangkat_jendela(p: float) -> float:
    """Jendela terbaik sebanding dengan sigma^pangkat."""
    return 2 / p


def spektrum(jendela: Jendela) -> tuple[np.ndarray, np.ndarray]:
    """Frekuensi (Hz) dan rapat spektrum daya satu sisi tiap sensor (°C^2/Hz). Tren linear dibuang, taper Hann."""
    taper = get_window("hann", jendela.n)[:, None]
    skala = 2 * jendela.periode_s / float((taper ** 2).sum())
    daya = skala * np.abs(np.fft.rfft(detrend(jendela.acuan, axis=0) * taper, axis=0)) ** 2
    rata = np.array([daya[:, jendela.sensor == s].mean(axis=1) for s in np.unique(jendela.sensor)]).T
    return np.fft.rfftfreq(jendela.n, jendela.periode_s), rata


def kemiringan(frekuensi: np.ndarray, daya: np.ndarray, bawah_hz: float, atas_hz: float) -> np.ndarray:
    """p tiap sensor dari regresi log S terhadap log f pada satu pita frekuensi."""
    pita = (frekuensi >= bawah_hz) & (frekuensi <= atas_hz)
    x = np.log(frekuensi[pita])
    x = x - x.mean()
    return -(x[:, None] * np.log(daya[pita])).sum(axis=0) / (x ** 2).sum()
