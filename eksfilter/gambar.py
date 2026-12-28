"""Gambar untuk paper. Semua angka dibaca dari hasil/, kecuali contoh deret waktu pada gambar `ujung`.

Bahasa label diatur lewat "bahasa_gambar" di config.json: "id" (koma desimal) atau "en".
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.colors import LinearSegmentedColormap, LogNorm, TwoSlopeNorm
from matplotlib.ticker import FuncFormatter

from . import data, teori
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
INGGRIS = {
    "dkk.": "et al.", "Uji awal kami": "Our pilot", "sensor": "sensors", "Sisa rata-rata 45 menit, Intel Lab": "45-min average residual, Intel Lab",
    "Terukur di sini": "Measured here", "Taksiran dari data": "Estimated from the data", "Asumsi paper terdahulu": "Assumed in earlier work",
    "langkah ADC": "ADC step", "Simpangan baku derau (°C)": "Noise standard deviation (°C)", "Besar derau: terukur dan yang dipakai": "Noise level: measured vs. used in earlier work",
    "derau putih": "white noise", "Waktu rata-rata (menit)": "Averaging time (min)", "Simpangan Allan (°C)": "Allan deviation (°C)", "Simpangan Allan hanya naik": "Allan deviation only rises",
    "pada derau terukur\n(lingkaran kosong),\nmediannya tanpa MA": "at the measured noise\n(open circles), the\nmedian is no averaging", "Jendela MA terbaik (menit)": "Best moving-average window (min)",
    "Jendela terbaik mengikuti besar derau": "The best window follows the noise level", "Derau sebenarnya (°C)": "Actual noise (°C)", "Derau yang diasumsikan (°C)": "Assumed noise (°C)",
    "RMSE relatif terhadap pilihan terbaik": "RMSE relative to the best choice", "Kerugian jika derau salah ditetapkan": "Cost of assuming the wrong noise level",
    "Periode perubahan suhu (menit)": "Period of temperature change (min)", "Rapat spektrum daya (°C²/Hz)": "Power spectral density (°C²/Hz)", "Spektrum suhu": "Temperature spectrum",
    "Kemiringan spektrum, β": "Spectral slope, β", "Keunggulan (%)": "Advantage (%)", "Teori dan hasil ukur": "Theory and measurements", "teori": "theory",
    "orde": "order", "kebijakan tepi sama": "same edge policy", "bawaan SciPy": "SciPy defaults", "pengaturan uji awal": "settings of our pilot", "Butterworth lebih baik": "Butterworth better", "MA lebih baik": "Moving average better",
    "Keunggulan RMSE Butterworth (%)": "RMSE advantage of Butterworth (%)", "Kebijakan tepi Butterworth": "Butterworth edge policy", "Kebijakan tepi MA": "Moving-average edge policy", "derau": "noise", "sampel": "samples",
    "masukan berderau": "noisy input", "suhu terekam": "recorded temperature", "Waktu sebelum akhir rekaman (menit)": "Time before the end of the record (min)", "Suhu (°C)": "Temperature (°C)", "Contoh: mote": "Example: sensor",
    "derau masukan": "noise of the input", "Jarak dari ujung rekaman (menit)": "Distance from the end of the record (min)", "Galat di dekat ujung, 50 mote": "Error near the ends, 50 sensors",
    "Waktu (jam)": "Time (h)", "Waktu (menit)": "Time (min)", "Rekaman asli": "Original record", "Perbesaran 20 menit": "20-minute close-up", "Ditambah derau 0,5 °C": "With 0.5 °C noise added",
    "1. Data terbuka": "1. Open data", "Intel Lab: 54 sensor, tiap 30 detik\nCU-BEMS: lantai 2–7, tiap 60 detik": "Intel Lab: 54 sensors, every 30 s\nCU-BEMS: floors 2–7, every 60 s",
    "2. Seleksi": "2. Selection", "buang bacaan rusak dan lonjakan\nperbaiki format desimal CU-BEMS\npotong menjadi rekaman 6 jam": "drop faulty readings and spikes\nrepair the CU-BEMS decimals\ncut into 6-hour records",
    "3. Ukur derau": "3. Measure the noise", "selisih orde dua, simpangan Allan\nkalibrasi pada suhu tiruan\n(pertanyaan 1)": "second differences, Allan deviation\ncalibration on synthetic temperature\n(question 1)",
    "4. Hitung galat harapan": "4. Compute the expected error", "4 filter, 4 kebijakan tepi, bawaan SciPy\nderau asli dan derau 0,05–2 °C\n(pertanyaan 2 dan 3)": "4 filters, 4 edge policies, SciPy defaults\nactual noise and 0.05–2 °C noise\n(questions 2 and 3)",
    "5. Pilih parameter": "5. Choose the parameter", "dari sensor lain, GCV, SURE,\nvarians Allan, rumus Sadeghi\n(pertanyaan 4)": "from other sensors, GCV, SURE,\nAllan variance, Sadeghi rule\n(question 4)",
    "6. Uji dan jelaskan": "6. Test and explain", "Wilcoxon, Holm, bootstrap\nuji ketahanan\nkemiringan spektrum suhu": "Wilcoxon, Holm, bootstrap\nrobustness checks\nslope of the temperature spectrum",
    "Satu parameter": "One setting for all", "Varians Allan": "Allan variance", "Rumus Sadeghi": "Sadeghi rule", "Median tambahan RMSE (%)": "Median extra RMSE (%)",
}
_bahasa = "id"


def _t(teks: str) -> str:
    return teks if _bahasa == "id" else INGGRIS[teks]


def _angka(x: float, bentuk: str = "g") -> str:
    teks = format(x, bentuk).replace("-", "−")
    return teks.replace(".", ",") if _bahasa == "id" else teks


def _simpan(fig, akar: Path, nama: str) -> None:
    folder = akar / "gambar"
    folder.mkdir(exist_ok=True)
    fig.savefig(folder / f"{nama}.png")
    fig.savefig(folder / f"{nama}.pdf", metadata={"CreationDate": None})
    plt.close(fig)


def _sumbu_log(ax, sumbu: str, tanda: list[float]) -> None:
    getattr(ax, f"set_{sumbu}scale")("log")
    getattr(ax, f"set_{sumbu}ticks")(tanda, [_angka(t) for t in tanda])
    getattr(ax, f"set_{sumbu}ticks")([], minor=True)


def _sumbu_biasa(ax, sumbu: str, bentuk: str = "g") -> None:
    getattr(ax, f"{sumbu}axis").set_major_formatter(FuncFormatter(lambda v, _: _angka(0 if abs(v) < 1e-12 else v, bentuk)))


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


def gambar_alur(akar: Path) -> None:
    kotak = [("1. Data terbuka", "Intel Lab: 54 sensor, tiap 30 detik\nCU-BEMS: lantai 2–7, tiap 60 detik"),
             ("2. Seleksi", "buang bacaan rusak dan lonjakan\nperbaiki format desimal CU-BEMS\npotong menjadi rekaman 6 jam"),
             ("3. Ukur derau", "selisih orde dua, simpangan Allan\nkalibrasi pada suhu tiruan\n(pertanyaan 1)"),
             ("4. Hitung galat harapan", "4 filter, 4 kebijakan tepi, bawaan SciPy\nderau asli dan derau 0,05–2 °C\n(pertanyaan 2 dan 3)"),
             ("5. Pilih parameter", "dari sensor lain, GCV, SURE,\nvarians Allan, rumus Sadeghi\n(pertanyaan 4)"),
             ("6. Uji dan jelaskan", "Wilcoxon, Holm, bootstrap\nuji ketahanan\nkemiringan spektrum suhu")]
    fig, a = plt.subplots(figsize=(7.2, 2.75), layout="constrained")
    a.set_xlim(0, 100)
    a.set_ylim(0, 100)
    a.axis("off")
    lebar, tinggi, kolom, baris = 30, 38, (0.5, 35, 69.5), (60, 2)
    panah = {"arrowstyle": "-|>", "color": TINTA2, "linewidth": 1.1, "shrinkA": 0, "shrinkB": 0, "mutation_scale": 9}
    for i, (judul, isi) in enumerate(kotak):
        x, y = kolom[i % 3], baris[i // 3]
        a.add_patch(plt.Rectangle((x, y), lebar, tinggi, facecolor="#f3f8fe", edgecolor=BIRU, linewidth=0.9))
        a.text(x + lebar / 2, y + tinggi - 4.5, _t(judul), ha="center", va="top", fontsize=8.5, fontweight="bold", color=TINTA)
        a.text(x + lebar / 2, y + tinggi - 15, _t(isi), ha="center", va="top", fontsize=7.3, color=TINTA, linespacing=1.35)
        if i % 3 < 2:
            a.annotate("", xy=(kolom[i % 3 + 1], y + tinggi / 2), xytext=(x + lebar, y + tinggi / 2), arrowprops=panah)
    tengah = (baris[0] + baris[1] + tinggi) / 2  # panah siku dari kotak 3 ke kotak 4
    a.plot([kolom[2] + lebar / 2] * 2 + [kolom[0] + lebar / 2], [baris[0], tengah, tengah], color=TINTA2, linewidth=1.1, solid_joinstyle="miter")
    a.annotate("", xy=(kolom[0] + lebar / 2, baris[1] + tinggi), xytext=(kolom[0] + lebar / 2, tengah), arrowprops=panah)
    _simpan(fig, akar, "alur")


def gambar_contoh(akar: Path, cfg: dict) -> None:
    """Satu rekaman Intel Lab yang lengkap: asli, diperbesar pada bagian tenang, dan setelah ditambah derau yang lazim dipakai."""
    j, _ = data.jendela_intel(cfg, akar)
    rentang = np.ptp(j.acuan, axis=0)
    k = int(np.flatnonzero((j.ada.mean(axis=0) > 0.95) & (rentang > 2) & (rentang < 4))[0])
    ada, x = j.ada[:, k], j.acuan[:, k]
    n = round(1200 / j.periode_s)
    gerak = np.convolve(np.diff(x, 2) ** 2, np.ones(n - 2), mode="valid")  # bagian 20 menit yang paling tenang, tanpa sampel hilang
    lengkap = np.convolve(ada, np.ones(n), mode="valid") > n - 0.5
    i = int(np.argmin(np.where(lengkap, gerak, np.inf)))
    fig, (a, b, c) = plt.subplots(1, 3, figsize=(7.2, 2.35), layout="constrained")
    jam = np.arange(len(x)) * j.periode_s / 3600
    a.plot(jam[ada], x[ada], color=BIRU, linewidth=1)
    a.axvspan(jam[i], jam[i + n - 1], color=ORANYE, alpha=0.25, linewidth=0)
    menit = np.arange(n) * j.periode_s / 60
    b.plot(menit, x[i:i + n], color=ABU, linewidth=0.8)
    b.scatter(menit, x[i:i + n], s=9, color=BIRU, linewidth=0, zorder=3)
    berderau = x + 0.5 * np.random.default_rng(4).normal(size=len(x))
    c.plot(jam[ada], berderau[ada], color=TINTA2, linewidth=0.5)
    a.set_ylim(c.get_ylim())
    for s, judul, sumbu, bentuk in ((a, f"a  {_t('Rekaman asli')}, mote {j.sensor[k]}", "Waktu (jam)", "g"), (b, "b  " + _t("Perbesaran 20 menit"), "Waktu (menit)", ".2f"), (c, "c  " + _t("Ditambah derau 0,5 °C"), "Waktu (jam)", "g")):
        s.set_title(judul)
        s.set_xlabel(_t(sumbu))
        _sumbu_biasa(s, "x")
        _sumbu_biasa(s, "y", bentuk)
    a.set_ylabel(_t("Suhu (°C)"))
    _simpan(fig, akar, "contoh")


def gambar_derau(akar: Path, hasil: dict[str, Path]) -> None:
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
        baris.append(_t("Uji awal kami") if nama == "Previous project" else nama.replace("et al.", _t("dkk.")))
        y += 1

    noise = {d: pd.read_csv(p / "e1_noise_per_sensor.csv") for d, p in hasil.items()}
    for d, t in noise.items():
        sebaran(f"{NAMA_DATASET[d]}, {len(t)} {_t('sensor')}", t["tenang"], BIRU)
    batas1 = y - 0.5
    sebaran(_t("Sisa rata-rata 45 menit, Intel Lab"), noise["intel"]["sisa_45_menit"], ORANYE)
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
    for atas, teks, x, rata in ((-0.72, "Terukur di sini", 7e-5, "left"), (batas1 + 0.3, "Taksiran dari data", 7e-5, "left"), (batas2 + 0.3, "Asumsi paper terdahulu", 20, "right")):
        kiri.text(x, atas, _t(teks), fontsize=7, color=TINTA2, va="center", ha=rata, style="italic")
    kiri.axvline(0.0098, color=TINTA2, linewidth=1, linestyle=(0, (6, 4)), zorder=0)
    kiri.text(0.0112, -0.72, f"{_t('langkah ADC')} {_angka(0.0098)} °C", fontsize=7, color=TINTA2, va="center")
    kiri.set_xlabel(_t("Simpangan baku derau (°C)"))
    kiri.set_title("a  " + _t("Besar derau: terukur dan yang dipakai"))

    for d, warna in (("cubems", ORANYE), ("intel", BIRU)):
        if d not in hasil:
            continue
        a = pd.read_csv(hasil[d] / "e1_allan.csv").set_index("tau_s")
        x = a.index.to_numpy() / 60
        kanan.fill_between(x, a.quantile(0.05, axis=1), a.quantile(0.95, axis=1), color=warna, alpha=0.12, linewidth=0)
        kanan.plot(x, a.median(axis=1), color=warna, marker="o", markersize=3.2, label=f"{NAMA_DATASET[d]} (median, 5–95%)")
    x = np.array([0.5, 64])
    kanan.plot(x, 0.5 / np.sqrt(x / 0.5), color=TINTA2, linewidth=1.2, linestyle=(0, (6, 4)))
    kanan.text(13.5, 0.105, f"{_t('derau putih')}, {_angka(0.5)} °C", fontsize=7, color=TINTA2, rotation=-32, rotation_mode="anchor")
    _sumbu_log(kanan, "x", [0.5, 1, 2, 5, 10, 20, 60, 120])
    _sumbu_log(kanan, "y", [0.01, 0.03, 0.1, 0.3, 1])
    kanan.set_xlabel(_t("Waktu rata-rata (menit)"))
    kanan.set_ylabel(_t("Simpangan Allan (°C)"))
    kanan.legend(loc="lower right")
    kanan.set_title("b  " + _t("Simpangan Allan hanya naik"))
    _simpan(fig, akar, "derau")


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
    kiri.annotate(_t("pada derau terukur\n(lingkaran kosong),\nmediannya tanpa MA"), xy=(0.0083, 0.55), xytext=(0.0026, 9), fontsize=7.5, color=TINTA2, arrowprops={"arrowstyle": "-", "color": ABU, "linewidth": 0.8, "shrinkB": 5})
    _sumbu_log(kiri, "x", [0.003, 0.01, 0.03, 0.1, 0.3, 1, 2])
    _sumbu_log(kiri, "y", [0.5, 1, 2, 5, 10, 20, 50])
    kiri.set_xlim(0.0022, 2.6)
    kiri.set_xlabel(_t("Simpangan baku derau (°C)"))
    kiri.set_ylabel(_t("Jendela MA terbaik (menit)"))
    kiri.legend(loc="lower right")
    kiri.set_title("a  " + _t("Jendela terbaik mengikuti besar derau"))

    t = pd.read_csv(hasil["intel"] / "e3b_salah_sigma.csv").query("filter == 'MA'")
    urutan = ["asli"] + [str(s) for s in sorted(float(s) for s in t["sigma_benar"].unique() if s != "asli")]
    m = t.pivot(index="sigma_diasumsikan", columns="sigma_benar", values="rasio_terhadap_terbaik").loc[urutan, urutan]
    label = [_angka(ringkas["intel"]["e1"]["tenang"]["median"], ".3f")] + [_angka(float(s)) for s in urutan[1:]]
    gbr = kanan.pcolormesh(m.to_numpy(), cmap=SEKUENSIAL, norm=LogNorm(1, 25), edgecolor="white", linewidth=1.5)
    for (i, j), v in np.ndenumerate(m.to_numpy()):
        kanan.text(j + 0.5, i + 0.5, _angka(v, ".1f" if v < 9.95 else ".0f"), ha="center", va="center", fontsize=7.5, color="white" if v > 4.5 else TINTA)
    kanan.set_xticks(np.arange(len(label)) + 0.5, label)
    kanan.set_yticks(np.arange(len(label)) + 0.5, label)
    kanan.invert_yaxis()
    kanan.grid(visible=False)
    kanan.spines[:].set_visible(False)
    kanan.set_xlabel(_t("Derau sebenarnya (°C)"))
    kanan.set_ylabel(_t("Derau yang diasumsikan (°C)"))
    batang = fig.colorbar(gbr, ax=kanan, ticks=[1, 2, 5, 10, 20], format=lambda v, _: f"{v:g}×", pad=0.02, aspect=28)
    batang.outline.set_visible(False)
    batang.minorticks_off()
    batang.set_label(_t("RMSE relatif terhadap pilihan terbaik"), color=TINTA)
    kanan.set_title("b  " + _t("Kerugian jika derau salah ditetapkan"))
    _simpan(fig, akar, "parameter")


def gambar_teori(akar: Path, hasil: dict[str, Path], ringkas: dict) -> None:
    fig = plt.figure(figsize=(7.2, 3.5), layout="constrained")
    luar = fig.add_gridspec(1, 2, width_ratios=[1, 1.45])
    kiri = fig.add_subplot(luar[0])
    kanan = luar[1].subgridspec(2, 2).subplots(sharex=True, sharey=True)
    kiri.axvspan(10, 120, color="#f1f1f1", linewidth=0, zorder=0)
    for d, warna in (("intel", BIRU), ("cubems", ORANYE)):
        if d not in hasil:
            continue
        s = pd.read_csv(hasil[d] / "e7_spektrum.csv")
        s = s[s["frekuensi_hz"] <= 1 / (2.5 * ringkas[d]["periode_s"])]
        menit = 1 / s["frekuensi_hz"] / 60
        kiri.fill_between(menit, s["q1"], s["q3"], color=warna, alpha=0.14, linewidth=0)
        kiri.plot(menit, s["median"], color=warna, linewidth=1.3, label=f"{NAMA_DATASET[d]}, β = {_angka(ringkas[d]['e7']['p_spektrum']['median'], '.1f')}")
    _sumbu_log(kiri, "x", [360, 120, 60, 30, 10, 5, 2])
    kiri.set_yscale("log")
    kiri.set_yticks([], minor=True)
    kiri.set_xlim(400, 1.2)
    kiri.set_xlabel(_t("Periode perubahan suhu (menit)"))
    kiri.set_ylabel(_t("Rapat spektrum daya (°C²/Hz)"))
    kiri.legend(loc="lower left")
    kiri.set_title("a  " + _t("Spektrum suhu"))

    # satu panel per filter; warna = dataset, sama seperti panel kiri
    p = np.linspace(2, 4.5, 51)
    for a, nama in zip(kanan.flat, ("Butterworth orde 1", "Butterworth orde 2", "Butterworth orde 4", "Savitzky-Golay")):
        a.axhline(0, color=TINTA2, linewidth=0.8)
        a.plot(p, [teori.keunggulan(nama, v) for v in p], color=ABU, linewidth=2.4, label=_t("teori"))
        for d, warna in (("intel", BIRU), ("cubems", ORANYE)):
            if d in hasil:
                t = pd.read_csv(hasil[d] / "e7_teori.csv").query("filter == @nama")
                a.scatter(t["p_lokal"], t["terukur_persen"], s=20, color=warna, edgecolor="white", linewidth=0.6, zorder=3, label=NAMA_DATASET[d])
        a.text(0.04, 0.95, nama.replace("orde", _t("orde")), transform=a.transAxes, fontsize=7.5, va="top", color=TINTA)
        a.set_xlim(1.95, 4.55)
        a.set_ylim(-7, 14)
        a.set_yticks([-5, 0, 5, 10])
        _sumbu_biasa(a, "x", "g")
        _sumbu_biasa(a, "y")
    kanan[0, 0].set_title("b  " + _t("Teori dan hasil ukur"))
    kanan[0, 0].legend(loc="lower left", fontsize=6.8, handletextpad=0.5, borderaxespad=0.1, labelspacing=0.25)
    for a in kanan[1]:
        a.set_xlabel(_t("Kemiringan spektrum, β"))
    for a in kanan[:, 0]:
        a.set_ylabel(_t("Keunggulan (%)"))
    _simpan(fig, akar, "teori")


def gambar_tepi(akar: Path, hasil: dict[str, Path]) -> None:
    fig, ax = plt.subplots(2, len(hasil), figsize=(3.6 * len(hasil), 5.6), layout="constrained", squeeze=False)
    baris, kolom = [*TEPI, "reflect"], [*TEPI, "odd, 9 sampel"]
    khusus = {("replicate", "odd, 9 sampel"): "*", ("reflect", "odd, 9 sampel"): "†"}  # uji awal dan bawaan SciPy
    for j, (d, folder) in enumerate(hasil.items()):
        t = pd.read_csv(folder / "e4_per_sigma.csv")
        a = ax[0, j]
        a.axhline(0, color=TINTA2, linewidth=0.8)
        for kebijakan, warna, bentuk, nama in (("keduanya even", BIRU, "o-", "kebijakan tepi sama"), ("pipeline lama", TINTA2, "s--", "pengaturan uji awal"), ("bawaan SciPy", ORANYE, "D-", "bawaan SciPy")):
            b = t[t["kebijakan"] == kebijakan]
            y = b["selisih_median_persen"]
            a.errorbar(b["sigma"], y, yerr=[y - b["ci_bawah"], b["ci_atas"] - y], color=warna, fmt=bentuk, linewidth=1.2 if bentuk == "s--" else 1.6, markersize=4.2, markeredgecolor="white",
                       markeredgewidth=0.6, elinewidth=1, label=_t(nama))
        _sumbu_log(a, "x", [0.05, 0.1, 0.2, 0.5, 1, 2])
        _sumbu_biasa(a, "y")
        a.set_ylim(-40, 13)
        a.set_xlabel(_t("Simpangan baku derau (°C)"))
        a.set_title(f"{'ab'[j]}  {NAMA_DATASET[d]}")
        a.text(0.047, 12.5, _t("Butterworth lebih baik"), fontsize=7, color=TINTA2, va="top")
        a.text(0.047, -39, _t("MA lebih baik"), fontsize=7, color=TINTA2, va="bottom")
        if j == 0:
            a.set_ylabel(_t("Keunggulan RMSE Butterworth (%)"))
            a.legend(loc="lower left", bbox_to_anchor=(0, 0.1))

        m = pd.read_csv(folder / "e4_matriks_tepi.csv").pivot(index="tepi_ma", columns="tepi_butterworth", values="selisih_median_persen").loc[baris, kolom]
        a = ax[1, j]
        gbr = a.pcolormesh(m.to_numpy(), cmap=DIVERGEN, norm=TwoSlopeNorm(0, -17, 17), edgecolor="white", linewidth=1.5)
        for (r, c), v in np.ndenumerate(m.to_numpy()):
            tebal = "bold" if m.index[r] == m.columns[c] else "normal"
            a.text(c + 0.5, r + 0.5, _angka(v, "+.1f") + khusus.get((m.index[r], m.columns[c]), ""), ha="center", va="center", fontsize=8, fontweight=tebal, color="white" if abs(v) > 9.5 else TINTA)
        a.set_xticks(np.arange(len(kolom)) + 0.5, [*TEPI, f"odd,\n9 {_t('sampel')}"])
        a.set_yticks(np.arange(len(baris)) + 0.5, baris)
        a.invert_yaxis()
        a.grid(visible=False)
        a.spines[:].set_visible(False)
        a.set_xlabel(_t("Kebijakan tepi Butterworth"))
        if j == 0:
            a.set_ylabel(_t("Kebijakan tepi MA"))
        a.set_title(f"{'cd'[j]}  {NAMA_DATASET[d]}, {_t('derau')} {_angka(0.5)} °C")
    batang = fig.colorbar(gbr, ax=ax[1, :], ticks=[-15, -10, -5, 0, 5, 10, 15], format=lambda v, _: "0%" if v == 0 else f"{_angka(v, '+g')}%", pad=0.01, aspect=22)
    batang.outline.set_visible(False)
    _simpan(fig, akar, "tepi")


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
    kiri.scatter(menit[akhir], y[akhir], s=7, color=ABU, linewidth=0, label=f"{_t('masukan berderau')} (+{_angka(0.5)} °C)")
    kiri.plot(menit[akhir], asli[akhir], color=TINTA, linewidth=1.2, label=_t("suhu terekam"))
    for tepi, warna in (("odd", ORANYE), ("even", BIRU)):
        kiri.plot(menit[akhir], butterworth(y[:, None], terbaik, tepi)[akhir, 0], color=warna, label=f"Butterworth, {tepi}")
    _sumbu_biasa(kiri, "x")
    _sumbu_biasa(kiri, "y", ".1f")
    kiri.set_xlabel(_t("Waktu sebelum akhir rekaman (menit)"))
    kiri.set_ylabel(_t("Suhu (°C)"))
    kiri.legend(loc="best", fontsize=7)
    kiri.set_title(f"a  {_t('Contoh: mote')} {j.sensor[k]} Intel Lab")

    p = pd.read_csv(hasil["intel"] / "e4_profil_ujung.csv")
    x = p["menit_dari_ujung"]
    kanan.plot(x, p["Whittaker"], color=ABU, linewidth=3.2, label="Whittaker / Kalman smoother")
    for tepi, warna, nama in (("odd", ORANYE, "odd"), ("odd, 9 sampel", MERAH_MUDA, f"odd, 9 {_t('sampel')} ({_t('bawaan SciPy')})"), ("replicate", HIJAU, "replicate"), ("even", BIRU, "even"), ("shrink", KUNING, "shrink")):
        kanan.plot(x, p[f"Butterworth {tepi}"], color=warna, label=f"Butterworth, {nama}")
    kanan.axhline(0.5, color=TINTA2, linewidth=1, linestyle=(0, (6, 4)))
    kanan.text(20.0, 0.488, f"{_t('derau masukan')}, {_angka(0.5)} °C", fontsize=7, color=TINTA2, ha="right", va="top")
    kanan.set_xlim(-0.4, 20)
    kanan.set_ylim(0, 0.53)
    kanan.set_xticks([0, 5, 10, 15, 20])
    _sumbu_biasa(kanan, "y", ".1f")
    kanan.set_xlabel(_t("Jarak dari ujung rekaman (menit)"))
    kanan.set_ylabel("RMSE (°C)")
    kanan.legend(loc="center right", fontsize=7, bbox_to_anchor=(1, 0.6))
    kanan.set_title("b  " + _t("Galat di dekat ujung, 50 mote"))
    _simpan(fig, akar, "ujung")


def gambar_pemilihan(akar: Path, hasil: dict[str, Path]) -> None:
    fig, ax = plt.subplots(1, 2, figsize=(7.2, 3.1), sharey=True, layout="constrained")
    aturan = {"SURE": ("SURE", BIRU), "GCV": ("GCV", ORANYE), "Dari sensor lain (sigma diketahui)": (_t("Satu parameter"), HIJAU), "Allan": (_t("Varians Allan"), KUNING), "Sadeghi": (_t("Rumus Sadeghi"), MERAH_MUDA)}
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
        a.set_xlabel(_t("Simpangan baku derau (°C)"))
        a.set_title(f"{huruf}  {'Moving Average' if nama == 'MA' else 'Butterworth'}")
        fig.canvas.draw()
        _label_ujung(a, label, 2.0)
    ax[0].set_ylabel(_t("Median tambahan RMSE (%)"))
    _simpan(fig, akar, "pemilihan")


def semua(akar: Path) -> None:
    global _bahasa
    ringkas = json.loads((akar / "hasil/ringkasan.json").read_text(encoding="utf-8"))
    cfg = json.loads((akar / "config.json").read_text(encoding="utf-8"))
    _bahasa = cfg.get("bahasa_gambar", "id")
    hasil = {d: akar / "hasil" / d for d in ("intel", "cubems") if d in ringkas}
    if "intel" not in hasil:
        return
    with plt.rc_context(GAYA):
        gambar_alur(akar)
        gambar_contoh(akar, cfg)
        gambar_derau(akar, hasil)
        gambar_parameter(akar, hasil, ringkas)
        gambar_teori(akar, hasil, ringkas)
        gambar_tepi(akar, hasil)
        gambar_ujung(akar, hasil, cfg)
        gambar_pemilihan(akar, hasil)
