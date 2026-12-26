"""Gambar untuk paper (label Inggris). Semua angka dibaca dari hasil/, kecuali contoh deret waktu di gambar 4."""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.colors import LinearSegmentedColormap, LogNorm, TwoSlopeNorm

from . import data
from .filters import TEPI, butterworth

BIRU, ORANYE, HIJAU, KUNING, MERAH_MUDA = "#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"
TINTA, TINTA2, ABU, GARIS = "#191919", "#666666", "#b4b4b4", "#e4e4e4"
SEKUENSIAL = LinearSegmentedColormap.from_list("biru", ["#ffffff", "#cce3fd", "#84b9f3", "#338ced", "#1b64be", "#0e3d7e"])
DIVERGEN = LinearSegmentedColormap.from_list("merah-biru", ["#c22f30", "#ec4647", "#f5a3a3", "#efefef", "#9dc8f7", "#338ced", "#1b64be"])
GAYA = {
    "font.family": "sans-serif", "font.sans-serif": ["Arial", "Liberation Sans", "DejaVu Sans"], "font.size": 8,
    "text.color": TINTA, "axes.labelcolor": TINTA, "axes.edgecolor": ABU, "axes.linewidth": 0.6, "axes.titlesize": 8.5, "axes.titlelocation": "left",
    "axes.titleweight": "bold", "axes.spines.top": False, "axes.spines.right": False, "axes.grid": True, "axes.axisbelow": True, "grid.color": GARIS,
    "grid.linewidth": 0.5, "xtick.color": TINTA2, "ytick.color": TINTA2, "xtick.major.size": 0, "ytick.major.size": 0, "xtick.minor.size": 0, "ytick.minor.size": 0,
    "lines.linewidth": 1.6, "lines.solid_capstyle": "round", "legend.frameon": False, "legend.fontsize": 7.5, "figure.dpi": 110, "savefig.dpi": 300, "pdf.fonttype": 42,
}
NAMA_DATASET = {"intel": "Intel Lab", "cubems": "CU-BEMS"}


def _simpan(fig, akar: Path, nama: str) -> None:
    folder = akar / "gambar"
    folder.mkdir(exist_ok=True)
    fig.savefig(folder / f"{nama}.png")
    fig.savefig(folder / f"{nama}.pdf", metadata={"CreationDate": None})
    plt.close(fig)


def _angka(x: float) -> str:
    return f"{x:g}"


def _sumbu_log(ax, sumbu: str, tanda: list[float]) -> None:
    getattr(ax, f"set_{sumbu}scale")("log")
    getattr(ax, f"set_{sumbu}ticks")(tanda, [_angka(t) for t in tanda])
    getattr(ax, f"set_{sumbu}ticks")([], minor=True)


def _label_ujung(ax, label: list[tuple[str, float, str]], x: float, jarak: float = 9.5) -> None:
    """Nama tiap garis di ujung kanannya; yang berdekatan digeser dan diberi garis penghubung."""
    ke_layar = ax.transData.transform
    urut = sorted(label, key=lambda b: b[1])
    y = [ke_layar((x, b[1]))[1] for b in urut]
    geser = list(y)
    skala = ax.figure.dpi / 72
    for _ in range(200):
        for i in range(1, len(geser)):
            kurang = jarak * skala - (geser[i] - geser[i - 1])
            if kurang > 0:
                geser[i] += kurang / 2
                geser[i - 1] -= kurang / 2
    for (teks, nilai, warna), asal, baru in zip(urut, y, geser):
        ax.annotate(teks, xy=(x, nilai), xytext=(15, (baru - asal) / skala), textcoords="offset points", va="center", fontsize=7.5, color=TINTA,
                    arrowprops={"arrowstyle": "-", "color": warna, "linewidth": 0.8, "shrinkA": 1, "shrinkB": 3}, annotation_clip=False)


def gambar_noise(akar: Path, hasil: dict[str, Path]) -> None:
    literatur = pd.read_csv(akar / "data/noise_literatur.csv")
    fig, (kiri, kanan) = plt.subplots(1, 2, figsize=(7.2, 3.5), gridspec_kw={"width_ratios": [1.25, 1]}, layout="constrained")
    acak = np.random.default_rng(1)
    baris, y = [], 0

    def sebaran(nama: str, nilai: np.ndarray, warna: str) -> None:
        nonlocal y
        kiri.scatter(nilai, y + acak.uniform(-0.2, 0.2, len(nilai)), s=9, color=warna, alpha=0.55, linewidth=0)
        baris.append(nama)
        y += 1

    def rentang(nama: str, a: float, b: float, warna: str) -> None:
        nonlocal y
        if b > a:
            kiri.plot([a, b], [y, y], color=warna, linewidth=2.4)
        kiri.scatter([a, b], [y, y], s=26, color=warna, edgecolor="white", linewidth=0.8, zorder=3)
        baris.append(nama)
        y += 1

    noise = {d: pd.read_csv(p / "e1_noise_per_sensor.csv") for d, p in hasil.items()}
    for d, t in noise.items():
        sebaran(f"{NAMA_DATASET[d]}, {len(t)} sensors", t["tenang"], BIRU)
    batas1 = y - 0.5
    sebaran("45-min average residual, Intel Lab", noise["intel"]["sisa_45_menit"], ORANYE)
    for b in literatur[literatur["jenis"] == "estimated"].itertuples():
        rentang(b.paper, b.sigma_min_c, b.sigma_maks_c, ORANYE)
    batas2 = y - 0.5
    for b in literatur[literatur["jenis"] == "assumed"].itertuples():
        rentang(b.paper, b.sigma_min_c, b.sigma_maks_c, TINTA2)
    _sumbu_log(kiri, "x", [0.0001, 0.001, 0.01, 0.1, 1, 10])
    kiri.set_xlim(6e-5, 22)
    kiri.set_ylim(y - 0.4, -1.1)
    kiri.set_yticks(range(y), baris, color=TINTA)
    kiri.grid(axis="y", visible=False)
    for t in (batas1, batas2):
        kiri.axhline(t, color=GARIS, linewidth=0.8)
    for atas, teks, x, rata in ((-0.72, "Measured here", 7e-5, "left"), (batas1 + 0.3, "Estimated from the data", 7e-5, "left"), (batas2 + 0.3, "Assumed in earlier work", 20, "right")):
        kiri.text(x, atas, teks, fontsize=7, color=TINTA2, va="center", ha=rata, style="italic")
    kiri.axvline(0.0098, color=TINTA2, linewidth=1, linestyle=(0, (6, 4)), zorder=0)
    kiri.text(0.0112, -0.72, "ADC step 0.0098 °C", fontsize=7, color=TINTA2, va="center")
    kiri.set_xlabel("Noise standard deviation (°C)")
    kiri.set_title("a  Noise level: measured vs. used in earlier work")

    for d, warna in (("cubems", ORANYE), ("intel", BIRU)):
        if d not in hasil:
            continue
        a = pd.read_csv(hasil[d] / "e1_allan.csv").set_index("tau_s")
        x = a.index.to_numpy() / 60
        kanan.fill_between(x, a.quantile(0.05, axis=1), a.quantile(0.95, axis=1), color=warna, alpha=0.12, linewidth=0)
        kanan.plot(x, a.median(axis=1), color=warna, marker="o", markersize=3.2, label=f"{NAMA_DATASET[d]} (median, 5–95%)")
    x = np.array([0.5, 64])
    kanan.plot(x, 0.5 / np.sqrt(x / 0.5), color=TINTA2, linewidth=1.2, linestyle=(0, (6, 4)))
    kanan.text(13.5, 0.105, "white noise, 0.5 °C", fontsize=7, color=TINTA2, rotation=-32, rotation_mode="anchor")
    _sumbu_log(kanan, "x", [0.5, 1, 2, 5, 10, 20, 60, 120])
    _sumbu_log(kanan, "y", [0.01, 0.03, 0.1, 0.3, 1])
    kanan.set_xlabel("Averaging time (min)")
    kanan.set_ylabel("Allan deviation (°C)")
    kanan.legend(loc="lower right")
    kanan.set_title("b  Allan deviation only rises")
    _simpan(fig, akar, "gambar1_noise")


def gambar_parameter(akar: Path, hasil: dict[str, Path], ringkas: dict) -> None:
    fig, (kiri, kanan) = plt.subplots(1, 2, figsize=(7.2, 3.2), gridspec_kw={"width_ratios": [1, 1.1]}, layout="constrained")
    for d, warna in (("intel", BIRU), ("cubems", ORANYE)):
        if d not in hasil:
            continue
        o = ringkas[d]["e3"]["jendela_optimum_per_sensor"]
        menit = ringkas[d]["periode_s"] / 60
        x = np.array([float(s) for s in o])
        med, q1, q3 = (np.array([v[k] for v in o.values()]) * menit for k in ("median", "q1", "q3"))
        kiri.fill_between(x, q1, q3, color=warna, alpha=0.14, linewidth=0)
        kiri.plot(x, med, color=warna, marker="o", markersize=4, label=f"{NAMA_DATASET[d]} (median, IQR)")
        asli = ringkas[d]["e1"]["tenang"]["median"]
        jendela = ringkas[d]["e2"]["tenang"]["jendela_ma_terbaik"]["median"]
        kiri.scatter([asli], [jendela * menit], s=42, facecolor="white", edgecolor=warna, linewidth=1.6, zorder=4)
    kiri.annotate("at the measured noise\n(open circles), no\naveraging is best", xy=(0.0083, 0.5), xytext=(0.0034, 2.6), fontsize=7.5, color=TINTA2, arrowprops={"arrowstyle": "-", "color": ABU, "linewidth": 0.8, "shrinkB": 5})
    _sumbu_log(kiri, "x", [0.003, 0.01, 0.03, 0.1, 0.3, 1, 2])
    _sumbu_log(kiri, "y", [0.5, 1, 2, 5, 10, 20, 50])
    kiri.set_xlim(0.0022, 2.6)
    kiri.set_xlabel("Noise standard deviation (°C)")
    kiri.set_ylabel("Best moving-average window (min)")
    kiri.legend(loc="lower right")
    kiri.set_title("a  The best window follows the noise level")

    t = pd.read_csv(hasil["intel"] / "e3b_salah_sigma.csv").query("filter == 'MA'")
    urutan = ["asli"] + [str(s) for s in sorted(float(s) for s in t["sigma_benar"].unique() if s != "asli")]
    m = t.pivot(index="sigma_diasumsikan", columns="sigma_benar", values="rasio_terhadap_terbaik").loc[urutan, urutan]
    label = [f"{ringkas['intel']['e1']['tenang']['median']:.3f}"] + [_angka(float(s)) for s in urutan[1:]]
    gbr = kanan.pcolormesh(m.to_numpy(), cmap=SEKUENSIAL, norm=LogNorm(1, 25), edgecolor="white", linewidth=1.5)
    for (i, j), v in np.ndenumerate(m.to_numpy()):
        kanan.text(j + 0.5, i + 0.5, f"{v:.1f}" if v < 9.95 else f"{v:.0f}", ha="center", va="center", fontsize=7.5, color="white" if v > 4.5 else TINTA)
    kanan.set_xticks(np.arange(len(label)) + 0.5, label)
    kanan.set_yticks(np.arange(len(label)) + 0.5, label)
    kanan.invert_yaxis()
    kanan.grid(visible=False)
    kanan.spines[:].set_visible(False)
    kanan.set_xlabel("Actual noise (°C)")
    kanan.set_ylabel("Noise assumed when choosing the window (°C)")
    batang = fig.colorbar(gbr, ax=kanan, ticks=[1, 2, 5, 10, 20], format=lambda v, _: f"{v:g}×", pad=0.02, aspect=28)
    batang.outline.set_visible(False)
    batang.minorticks_off()
    batang.set_label("RMSE relative to the best choice", color=TINTA)
    kanan.set_title("b  Cost of assuming the wrong noise level")
    _simpan(fig, akar, "gambar2_parameter")


def gambar_tepi(akar: Path, hasil: dict[str, Path]) -> None:
    fig, ax = plt.subplots(2, len(hasil), figsize=(3.6 * len(hasil), 5.2), layout="constrained", squeeze=False, gridspec_kw={"height_ratios": [1, 0.92]})
    kolom = [*TEPI, "odd, 9 sampel"]
    for j, (d, folder) in enumerate(hasil.items()):
        t = pd.read_csv(folder / "e4_per_sigma.csv")
        a = ax[0, j]
        a.axhline(0, color=TINTA2, linewidth=0.8)
        for kebijakan, warna, nama in (("keduanya even", BIRU, "same edge policy"), ("pipeline lama", ORANYE, "different edge policies")):
            b = t[t["kebijakan"] == kebijakan]
            y = b["selisih_median_persen"]
            a.errorbar(b["sigma"], y, yerr=[y - b["ci_bawah"], b["ci_atas"] - y], color=warna, marker="o", markersize=4.5, markeredgecolor="white", markeredgewidth=0.6, elinewidth=1, label=nama)
        _sumbu_log(a, "x", [0.05, 0.1, 0.2, 0.5, 1, 2])
        a.set_ylim(-14.5, 10.5)
        a.set_xlabel("Noise standard deviation (°C)")
        a.set_title(f"{'ab'[j]}  {NAMA_DATASET[d]}")
        a.text(0.047, 9.9, "Butterworth better", fontsize=7, color=TINTA2, va="top")
        a.text(0.047, -13.9, "Moving average better", fontsize=7, color=TINTA2, va="bottom")
        if j == 0:
            a.set_ylabel("RMSE advantage of Butterworth (%)")
            a.legend(loc="lower left", bbox_to_anchor=(0, 0.1))

        m = pd.read_csv(folder / "e4_matriks_tepi.csv").pivot(index="tepi_ma", columns="tepi_butterworth", values="selisih_median_persen").loc[list(TEPI), kolom]
        a = ax[1, j]
        gbr = a.pcolormesh(m.to_numpy(), cmap=DIVERGEN, norm=TwoSlopeNorm(0, -17, 17), edgecolor="white", linewidth=1.5)
        for (r, c), v in np.ndenumerate(m.to_numpy()):
            tebal = "bold" if r == c else "normal"
            lama = m.index[r] == "replicate" and m.columns[c] == "odd, 9 sampel"
            a.text(c + 0.5, r + 0.5, f"{v:+.1f}".replace("-", "−") + ("*" if lama else ""), ha="center", va="center", fontsize=8, fontweight=tebal, color="white" if abs(v) > 9.5 else TINTA)
        a.set_xticks(np.arange(len(kolom)) + 0.5, [*TEPI, "odd,\n9 samples"])
        a.set_yticks(np.arange(len(TEPI)) + 0.5, TEPI)
        a.invert_yaxis()
        a.grid(visible=False)
        a.spines[:].set_visible(False)
        a.set_xlabel("Butterworth edge policy")
        if j == 0:
            a.set_ylabel("Moving-average edge policy")
        a.set_title(f"{'cd'[j]}  {NAMA_DATASET[d]}, noise 0.5 °C")
    batang = fig.colorbar(gbr, ax=ax[1, :], ticks=[-15, -10, -5, 0, 5, 10, 15], format=lambda v, _: "0%" if v == 0 else f"{v:+g}%".replace("-", "−"), pad=0.01, aspect=22)
    batang.outline.set_visible(False)
    _simpan(fig, akar, "gambar3_tepi")


def gambar_ujung(akar: Path, hasil: dict[str, Path], cfg: dict) -> None:
    fig, (kiri, kanan) = plt.subplots(1, 2, figsize=(7.2, 3.0), layout="constrained")
    # contoh nyata: satu jendela Intel Lab yang lengkap, dengan suhu berubah di ujungnya
    j, _ = data.jendela_intel(cfg, akar)
    lengkap = j.ada[-120:].mean(axis=0) > 0.9
    ubah = np.abs(j.acuan[-1] - j.acuan[-60])
    k = int(np.flatnonzero(lengkap & (ubah > 0.8) & (ubah < 1.6))[0])
    asli = j.acuan[:, k]
    y = asli + 0.5 * np.random.default_rng(4).normal(size=len(asli))
    terbaik = pd.read_csv(hasil["intel"] / "e3_terbaik.csv").query("filter == 'Butterworth' and sigma == 0.5")["f3db_hz"].iloc[0] * j.periode_s
    menit = (np.arange(len(asli)) - len(asli) + 1) * j.periode_s / 60
    akhir = menit >= -60
    kiri.scatter(menit[akhir], y[akhir], s=7, color=ABU, linewidth=0, label="noisy input (0.5 °C added)")
    kiri.plot(menit[akhir], asli[akhir], color=TINTA, linewidth=1.2, label="recorded temperature")
    for tepi, warna in (("odd", ORANYE), ("even", BIRU)):
        kiri.plot(menit[akhir], butterworth(y[:, None], terbaik, tepi)[akhir, 0], color=warna, label=f"Butterworth, {tepi} extension")
    kiri.set_xlabel("Time before the end of the record (min)")
    kiri.set_ylabel("Temperature (°C)")
    kiri.legend(loc="best", fontsize=7)
    kiri.set_title(f"a  Example: Intel Lab sensor {j.sensor[k]}")

    p = pd.read_csv(hasil["intel"] / "e4_profil_ujung.csv")
    x = p["menit_dari_ujung"]
    kanan.plot(x, p["Whittaker"], color=ABU, linewidth=3.2, label="Whittaker / Kalman smoother")
    for tepi, warna in (("odd", ORANYE), ("odd, 9 sampel", MERAH_MUDA), ("replicate", HIJAU), ("even", BIRU), ("shrink", KUNING)):
        kanan.plot(x, p[f"Butterworth {tepi}"], color=warna, label="Butterworth, " + tepi.replace("9 sampel", "9 samples (SciPy default)"))
    kanan.axhline(0.5, color=TINTA2, linewidth=1, linestyle=(0, (6, 4)))
    kanan.text(20.0, 0.488, "noise of the input, 0.5 °C", fontsize=7, color=TINTA2, ha="right", va="top")
    kanan.set_xlim(-0.4, 20)
    kanan.set_ylim(0, 0.53)
    kanan.set_xticks([0, 5, 10, 15, 20])
    kanan.set_xlabel("Distance from the end of the record (min)")
    kanan.set_ylabel("RMSE (°C)")
    kanan.legend(loc="center right", fontsize=7, bbox_to_anchor=(1, 0.6))
    kanan.set_title("b  Error near the ends, 50 sensors")
    _simpan(fig, akar, "gambar4_ujung")


def gambar_pemilihan(akar: Path, hasil: dict[str, Path]) -> None:
    fig, ax = plt.subplots(1, 2, figsize=(7.2, 3.1), sharey=True, layout="constrained")
    aturan = {"SURE": ("SURE", BIRU), "GCV": ("GCV", ORANYE), "Dari sensor lain (sigma diketahui)": ("One setting for all", HIJAU), "Allan": ("Allan variance", KUNING), "Sadeghi": ("Sadeghi rule", MERAH_MUDA)}
    t = pd.read_csv(hasil["intel"] / "e5_pemilihan.csv")
    for a, nama, huruf in zip(ax, ("MA", "Butterworth"), "ab"):
        _sumbu_log(a, "y", [1, 2, 5, 10, 20, 50, 100])
        _sumbu_log(a, "x", [0.05, 0.1, 0.2, 0.5, 1, 2])
        a.set_ylim(1.2, 130)
        a.set_xlim(0.045, 2.2)
        label = []
        for kunci, (teks, warna) in aturan.items():
            b = t[(t["filter"] == nama) & (t["aturan"] == kunci)]
            if len(b):
                a.plot(b["sigma"], b["rugi_median_persen"], color=warna, marker="o", markersize=4, markeredgecolor="white", markeredgewidth=0.5)
                label.append((teks, float(b["rugi_median_persen"].iloc[-1]), warna))
        a.set_xlabel("Noise standard deviation (°C)")
        a.set_title(f"{huruf}  {'Moving average' if nama == 'MA' else 'Butterworth'}")
        fig.canvas.draw()
        _label_ujung(a, label, 2.0)
    ax[0].set_ylabel("Median extra RMSE vs. best choice (%)")
    _simpan(fig, akar, "gambar5_pemilihan")


def semua(akar: Path) -> None:
    ringkas = json.loads((akar / "hasil/ringkasan.json").read_text(encoding="utf-8"))
    cfg = json.loads((akar / "config.json").read_text(encoding="utf-8"))
    hasil = {d: akar / "hasil" / d for d in ("intel", "cubems") if d in ringkas}
    if "intel" not in hasil:
        return
    with plt.rc_context(GAYA):
        gambar_noise(akar, hasil)
        gambar_parameter(akar, hasil, ringkas)
        gambar_tepi(akar, hasil)
        gambar_ujung(akar, hasil, cfg)
        gambar_pemilihan(akar, hasil)
