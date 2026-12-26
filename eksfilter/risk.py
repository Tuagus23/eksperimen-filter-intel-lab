"""MSE harapan yang dihitung eksak untuk filter linear, dan penaksirnya saat acuan tidak tersedia."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .data import Jendela
from .filters import Keluarga


@dataclass(frozen=True)
class Risiko:
    """MSE harapan = bias2 + sigma^2 * gain, per [parameter, jendela]."""

    bias2: np.ndarray
    gain: np.ndarray

    def mse(self, sigma: float) -> np.ndarray:
        return self.bias2 + sigma ** 2 * self.gain


def akar_kovarians_ar1(n: int, phi: float) -> np.ndarray:
    """Akar Cholesky korelasi AR(1): L[i, j] = phi^(i-j) * (1 jika j = 0, selain itu sqrt(1 - phi^2))."""
    beda = np.subtract.outer(np.arange(n), np.arange(n))
    akar = np.where(beda >= 0, float(phi) ** np.maximum(beda, 0), 0.0)
    akar[:, 1:] *= np.sqrt(1 - phi ** 2)
    return akar


def bagian_waktu(n: int, ujung: int) -> dict[str, np.ndarray]:
    tepi = np.zeros(n, bool)
    tepi[:ujung] = tepi[n - ujung:] = True
    return {"seluruh": np.ones(n, bool), "ujung": tepi, "tengah": ~tepi}


def risiko(keluarga: Keluarga, jendela: Jendela, tepi: str, bagian: dict[str, np.ndarray] | None = None,
           phi: float = 0.0) -> dict[str, Risiko]:
    """Bias dan gain noise tiap parameter, dirata-ratakan hanya pada sampel asli di tiap bagian sinyal.

    Gain diperoleh dengan memfilter matriks identitas, sehingga pengaruh tepi ikut terhitung.
    """
    n = jendela.n
    bagian = bagian or {"seluruh": np.ones(n, bool)}
    bobot = {k: jendela.ada & b[:, None] for k, b in bagian.items()}
    bobot = {k: b / b.sum(axis=0) for k, b in bobot.items()}
    masukan_noise = np.eye(n) if phi == 0 else akar_kovarians_ar1(n, phi)
    bias2 = {k: [] for k in bagian}
    gain = {k: [] for k in bagian}
    for p in keluarga.parameter:
        galat2 = (keluarga.terapkan(jendela.acuan, p, tepi) - jendela.acuan) ** 2
        gain_waktu = (keluarga.terapkan(masukan_noise, p, tepi) ** 2).sum(axis=1)
        for k, b in bobot.items():
            bias2[k].append((galat2 * b).sum(axis=0))
            gain[k].append(gain_waktu @ b)
    return {k: Risiko(np.array(bias2[k]), np.array(gain[k])) for k in bagian}


def bagian_derau_acuan(keluarga: Keluarga, jendela: Jendela, tepi: str) -> np.ndarray:
    """Bagian bias2 yang berasal dari derau putih milik acuan sendiri, per satuan varians derau itu: rata-rata 1 - 2 H_ii + sum_j H_ij^2.

    Pengaruh interpolasi pada sampel hilang diabaikan. Hasil: [parameter, jendela].
    """
    bobot = jendela.ada / jendela.ada.sum(axis=0)
    hasil = []
    for p in keluarga.parameter:
        h = keluarga.terapkan(np.eye(jendela.n), p, tepi)
        hasil.append((1 - 2 * np.diag(h) + (h ** 2).sum(axis=1)) @ bobot)
    return np.array(hasil)


def profil_ujung(keluarga: Keluarga, parameter, jendela: Jendela, tepi: str, sigma: float, panjang: int) -> np.ndarray:
    """RMSE harapan menurut jarak dari ujung (0 = sampel paling ujung), rata-rata kedua ujung dan semua jendela."""
    galat2 = (keluarga.terapkan(jendela.acuan, parameter, tepi) - jendela.acuan) ** 2
    gain = (keluarga.terapkan(np.eye(jendela.n), parameter, tepi) ** 2).sum(axis=1)
    mse = np.ma.masked_array(galat2, ~jendela.ada).mean(axis=1).filled(np.nan) + sigma ** 2 * gain
    return np.sqrt((mse[:panjang] + mse[::-1][:panjang]) / 2)


# ---------------------------------------------------------------- tanpa acuan

def sure_noise_asli(keluarga: Keluarga, jendela: Jendela, tepi: str, sigma: np.ndarray) -> np.ndarray:
    """Taksiran tak bias (SURE) untuk MSE terhadap suhu sebenarnya pada data tanpa noise tambahan.

    Sampel hilang diisi interpolasi sebelum difilter, jadi pemulus efektifnya S = H W, dengan W = interpolasi.
    `sigma` = simpangan baku noise tiap jendela. Hasil: [parameter, jendela].
    """
    n, k = jendela.acuan.shape
    baris = np.arange(n)[:, None]
    # tetangga asli di kiri dan kanan tiap titik grid, beserta bobot interpolasinya
    letak = np.where(jendela.ada, baris, 0)
    kiri = np.maximum.accumulate(letak, axis=0)
    kanan = np.minimum.accumulate(np.where(jendela.ada, baris, n - 1)[::-1], axis=0)[::-1]
    lebar = np.maximum(kanan - kiri, 1)
    bobot_kanan = np.where(jendela.ada, 0.0, (baris - kiri) / lebar)
    bobot_kiri = 1.0 - bobot_kanan
    jumlah = jendela.ada.sum(axis=0)
    hasil = []
    for p in keluarga.parameter:
        sisa2 = np.where(jendela.ada, (keluarga.terapkan(jendela.acuan, p, tepi) - jendela.acuan) ** 2, 0.0).sum(axis=0) / jumlah
        h = keluarga.terapkan(np.eye(n), p, tepi)
        jejak = (h[kiri, baris] * bobot_kiri + h[kanan, baris] * bobot_kanan).sum(axis=0) / jumlah
        hasil.append(sisa2 + sigma ** 2 * (2 * jejak - 1))
    return np.array(hasil)
