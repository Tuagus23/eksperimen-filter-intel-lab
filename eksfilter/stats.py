"""Ringkasan per sensor, pemilihan parameter silang, bootstrap, dan uji berpasangan."""

from __future__ import annotations

import numpy as np
from scipy.stats import wilcoxon


def rmse_sensor(mse: np.ndarray, sensor: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """MSE per jendela [..., jendela] -> RMSE per sensor [..., sensor]. MSE dirata-ratakan dulu di dalam sensor."""
    nama, balik = np.unique(sensor, return_inverse=True)
    jumlah = np.zeros(mse.shape[:-1] + (len(nama),))
    np.add.at(np.moveaxis(jumlah, -1, 0), balik, np.moveaxis(mse, -1, 0))
    return np.sqrt(np.maximum(jumlah / np.bincount(balik), 0)), nama


def parameter_dari_sensor_lain(rmse: np.ndarray) -> np.ndarray:
    """Untuk tiap sensor, indeks parameter dengan RMSE rata-rata terkecil pada semua sensor lain."""
    return (rmse.sum(axis=1, keepdims=True) - rmse).argmin(axis=0)


def ambil(rmse: np.ndarray, indeks: np.ndarray) -> np.ndarray:
    return rmse[indeks, np.arange(rmse.shape[1])]


def bootstrap_sensor(nilai: np.ndarray, ulangan: int, seed: int) -> tuple[float, float]:
    """Selang 95% untuk median, dengan sensor sebagai unit."""
    i = np.random.default_rng(seed).integers(len(nilai), size=(ulangan, len(nilai)))
    return tuple(np.percentile(np.median(nilai[i], axis=1), [2.5, 97.5]))


def bootstrap_hari(mse_a: np.ndarray, mse_b: np.ndarray, sensor: np.ndarray, mulai_s: np.ndarray, ulangan: int, seed: int) -> tuple[float, float]:
    """Selang 95% untuk median selisih relatif (%), dengan hari sebagai unit. Menangkap ketergantungan antarsensor di hari yang sama."""
    _, s = np.unique(sensor, return_inverse=True)
    _, h = np.unique((mulai_s // 86400).astype(int), return_inverse=True)
    bentuk = (s.max() + 1, h.max() + 1)
    a, b = np.zeros(bentuk), np.zeros(bentuk)
    np.add.at(a, (s, h), mse_a)
    np.add.at(b, (s, h), mse_b)
    bobot = np.random.default_rng(seed).multinomial(bentuk[1], np.full(bentuk[1], 1 / bentuk[1]), size=ulangan).T
    with np.errstate(invalid="ignore", divide="ignore"):
        beda = 100 * (1 - np.sqrt((b @ bobot) / (a @ bobot)))
    return tuple(np.percentile(np.nanmedian(beda, axis=0), [2.5, 97.5]))


def holm(p: list[float]) -> list[float]:
    p = np.asarray(p, float)
    urut = np.argsort(p)
    naik = np.maximum.accumulate((len(p) - np.arange(len(p))) * p[urut])
    hasil = np.empty_like(p)
    hasil[urut] = np.minimum(naik, 1)
    return hasil.tolist()


def bandingkan(mse_a: np.ndarray, mse_b: np.ndarray, sensor: np.ndarray, mulai_s: np.ndarray, ulangan: int, seed: int) -> dict:
    """Bandingkan dua metode dari MSE per jendela. Selisih positif = metode B lebih baik (persen dari RMSE A)."""
    a, _ = rmse_sensor(mse_a, sensor)
    b, _ = rmse_sensor(mse_b, sensor)
    beda = 100 * (a - b) / a
    ci_sensor = bootstrap_sensor(beda, ulangan, seed)
    ci_hari = bootstrap_hari(mse_a, mse_b, sensor, mulai_s, ulangan, seed)
    lebar = max((ci_sensor, ci_hari), key=lambda c: c[1] - c[0])
    return {"rmse_a": float(a.mean()), "rmse_b": float(b.mean()), "selisih_median_persen": float(np.median(beda)),
            "ci_bawah": float(lebar[0]), "ci_atas": float(lebar[1]), "sensor_b_lebih_baik": int((beda > 0).sum()),
            "jumlah_sensor": len(beda), "p": float(wilcoxon(a, b).pvalue)}
