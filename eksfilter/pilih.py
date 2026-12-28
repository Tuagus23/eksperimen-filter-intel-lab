"""Memilih parameter filter langsung dari deret yang noisy, tanpa acuan bersih."""

from __future__ import annotations

import numpy as np

from .data import Jendela
from .filters import Keluarga, moving_average
from .noise import noise_tenang_kolom
from .risk import interpolasi, jejak_bacaan_asli


def jendela_allan(y: np.ndarray, calon: tuple[int, ...]) -> np.ndarray:
    """Indeks jendela dengan varians Allan terkecil untuk tiap kolom (Haeri dkk. 2021)."""
    total = np.concatenate((np.zeros((1, y.shape[1])), np.cumsum(y, axis=0)))
    nilai = []
    for m in calon:
        rata = (total[m:] - total[:-m]) / m
        nilai.append(((rata[m:] - rata[:-m]) ** 2).mean(axis=0))
    return np.argmin(nilai, axis=0)


def jendela_sadeghi(y: np.ndarray, sigma: np.ndarray, tepi: str, langkah_maks: int = 25) -> np.ndarray:
    """Algoritma 1 Sadeghi & Behnia (2018) untuk orde 0 (moving average): N = (144 sigma^2 / v)^(1/5), diulang sampai tetap."""
    maks = len(y) // 2
    n = np.full(y.shape[1], 3)
    aktif = np.ones(y.shape[1], bool)
    for _ in range(langkah_maks):
        lama = n.copy()
        for w in np.unique(n[aktif]):
            kolom = np.flatnonzero(aktif & (lama == w))
            halus = moving_average(y[:, kolom], int(w), tepi)
            turunan = moving_average(np.diff(halus, axis=0), int(w), tepi)
            v = (np.diff(turunan, axis=0) ** 2).mean(axis=0)
            baru = (144 * sigma[kolom] ** 2 / v) ** 0.2
            n[kolom] = np.clip(2 * (baru.astype(int) // 2) + 1, 1, maks)
        aktif &= n != lama
        if not aktif.any():
            break
    return n


def uji_pemilihan(keluarga: Keluarga, jendela: Jendela, tepi: str, sigma_c: list[float], ulangan: int, seed: int) -> dict:
    """Rugi kuadrat (terhadap acuan, pada sampel asli) untuk tiap aturan pemilihan.

    Filternya linear, jadi F(r + s*n) = F(r) + s*F(n). Hasil: {sigma: {aturan: [ulangan, jendela]}}.
    Kunci "semua" berisi rugi semua parameter [ulangan, parameter, jendela].
    """
    r, n = jendela.acuan, jendela.n
    bobot = jendela.ada / jendela.ada.sum(axis=0)
    f_r = [keluarga.terapkan(r, p, tepi) for p in keluarga.parameter]
    jejak = np.array([np.trace(keluarga.terapkan(np.eye(n), p, tepi)) / n for p in keluarga.parameter])[:, None]
    acak = np.random.default_rng(seed)
    hasil = {s: {} for s in sigma_c}
    for _ in range(ulangan):
        noise = acak.normal(size=r.shape)
        a, b, c, ra, rb, rc = ([] for _ in range(6))
        for p, fr in zip(keluarga.parameter, f_r):
            fn = keluarga.terapkan(noise, p, tepi)
            dr, dn = r - fr, noise - fn
            a.append((dr ** 2).mean(axis=0)); b.append((dr * dn).mean(axis=0)); c.append((dn ** 2).mean(axis=0))
            ra.append((dr ** 2 * bobot).sum(axis=0)); rb.append((dr * fn * bobot).sum(axis=0)); rc.append((fn ** 2 * bobot).sum(axis=0))
        a, b, c, ra, rb, rc = (np.array(v) for v in (a, b, c, ra, rb, rc))
        for s in sigma_c:
            y = r + s * noise
            sigma_taksir = noise_tenang_kolom(y)
            sisa2 = a + 2 * s * b + s ** 2 * c
            rugi = ra - 2 * s * rb + s ** 2 * rc
            pilihan = {
                "Terbaik (oracle)": rugi.argmin(axis=0),
                "SURE": (sisa2 + 2 * sigma_taksir ** 2 * jejak).argmin(axis=0),
                "GCV": (sisa2 / (1 - jejak) ** 2).argmin(axis=0),
            }
            if keluarga.nama == "MA":
                pilihan["Allan"] = jendela_allan(y, keluarga.parameter)
                jarak = np.abs(np.log(np.divide.outer(np.array(keluarga.parameter, float), jendela_sadeghi(y, sigma_taksir, tepi))))
                pilihan["Sadeghi"] = jarak.argmin(axis=0)
            kolom = np.arange(r.shape[1])
            for aturan, i in pilihan.items():
                hasil[s].setdefault(aturan, []).append(rugi[i, kolom])
            hasil[s].setdefault("semua", []).append(rugi)
    return {s: {k: np.array(v) for k, v in h.items()} for s, h in hasil.items()}


def uji_gcv_bercelah(keluarga: Keluarga, jendela: Jendela, tepi: str, sigma_c: list[float], ulangan: int, seed: int) -> dict:
    """Seperti uji_pemilihan, tetapi noise hanya ada pada bacaan asli dan celahnya diisi dari bacaan yang bernoise.

    "GCV" menghitung sisa dan jejak pada bacaan asli saja. "GCV, celah dianggap data" menghitungnya pada semua titik,
    seperti yang terjadi jika rekaman hasil interpolasi diperlakukan sebagai rekaman lengkap.
    """
    r, n = jendela.acuan, jendela.n
    celah = kiri, kanan, b_kanan = interpolasi(jendela.ada)
    bobot = {"asli": jendela.ada / jendela.ada.sum(axis=0), "semua": np.full(r.shape, 1 / n)}
    f_r = [keluarga.terapkan(r, p, tepi) for p in keluarga.parameter]
    h = [keluarga.terapkan(np.eye(n), p, tepi) for p in keluarga.parameter]
    jejak = {"asli": np.array([jejak_bacaan_asli(x, jendela.ada, celah) for x in h]), "semua": np.array([np.trace(x) / n for x in h])[:, None]}
    acak, kolom = np.random.default_rng(seed), np.arange(r.shape[1])
    hasil = {s: {} for s in sigma_c}
    for _ in range(ulangan):
        noise = acak.normal(size=r.shape)
        noise = np.take_along_axis(noise, kiri, axis=0) * (1 - b_kanan) + np.take_along_axis(noise, kanan, axis=0) * b_kanan
        suku = {k: [] for k in ("rugi", "asli", "semua")}  # tiap suku: koefisien 1, sigma, sigma^2
        for p, fr in zip(keluarga.parameter, f_r):
            fn = keluarga.terapkan(noise, p, tepi)
            for k, u, v, b in (("rugi", fr - r, fn, "asli"), ("asli", r - fr, noise - fn, "asli"), ("semua", r - fr, noise - fn, "semua")):
                suku[k].append([(u ** 2 * bobot[b]).sum(axis=0), 2 * (u * v * bobot[b]).sum(axis=0), (v ** 2 * bobot[b]).sum(axis=0)])
        suku = {k: np.array(v) for k, v in suku.items()}
        for s in sigma_c:
            rugi, sisa, sisa_semua = (np.tensordot(suku[k], [1, s, s ** 2], axes=(1, 0)) for k in ("rugi", "asli", "semua"))
            pilihan = {"Terbaik (oracle)": rugi.argmin(axis=0), "GCV": (sisa / (1 - jejak["asli"]) ** 2).argmin(axis=0),
                       "GCV, celah dianggap data": (sisa_semua / (1 - jejak["semua"]) ** 2).argmin(axis=0)}
            for aturan, i in pilihan.items():
                hasil[s].setdefault(aturan, []).append(rugi[i, kolom])
            hasil[s].setdefault("semua", []).append(rugi)
    return {s: {k: np.array(v) for k, v in x.items()} for s, x in hasil.items()}
