"""Eksperimen E1-E7. Setiap fungsi menerima `Kasus` (satu dataset) dan mengembalikan tabel serta angka ringkas."""

from __future__ import annotations

from dataclasses import dataclass
from functools import cached_property

import numpy as np
import pandas as pd

from . import noise, risk, stats, teori
from .data import HARI_AWAL, Jendela
from .filters import TEPI, Keluarga, butterworth, keluarga_filter, moving_average, nu3_ma, whittaker
from .pilih import uji_gcv_bercelah, uji_pemilihan

MIN_SAMPEL_NOISE = 1000   # sensor dengan data lebih sedikit tidak ditaksir noise-nya
NU3_SUHU_SEMU = 0.05      # suhu semu untuk kalibrasi penaksir: perubahan lebih cepat dari ~20 sampel dihaluskan


@dataclass
class Kasus:
    jendela: Jendela
    sesi: dict[str, list[tuple[float, np.ndarray]]]
    cfg: dict
    langkah_adc_c: float

    def __post_init__(self) -> None:
        self.sigma = self.cfg["sigma_c"]
        self.tepi = self.cfg["tepi_utama"]
        self.ujung = round(self.cfg["ujung_menit"] * 60 / self.jendela.periode_s)

    def menit(self, sampel) -> float:
        return float(sampel) * self.jendela.periode_s / 60

    def hz(self, nu) -> float:
        return float(nu) / self.jendela.periode_s

    @cached_property
    def keluarga(self) -> dict[str, Keluarga]:
        return keluarga_filter(self.jendela.n)

    @cached_property
    def risiko_utama(self) -> dict[str, dict[str, risk.Risiko]]:
        bagian = risk.bagian_waktu(self.jendela.n, self.ujung)
        return {nama: risk.risiko(k, self.jendela, self.tepi, bagian) for nama, k in self.keluarga.items()}

    @cached_property
    def noise_sensor(self) -> pd.DataFrame:
        """Taksiran noise tiap sensor dari seluruh sesinya, bukan hanya dari jendela terpilih."""
        baris = []
        for nama, sesi in self.sesi.items():
            deret = [x for _, x in sesi if len(x) > 3 * noise.BLOK]
            banyak = int(sum(np.isfinite(x).sum() for x in deret))
            if banyak < MIN_SAMPEL_NOISE:
                continue
            baris.append({
                "sensor": nama, "jumlah_sampel": banyak,
                "selisih_1": noise.selisih_rms(deret, 1), "selisih_2": noise.selisih_rms(deret, 2), "selisih_3": noise.selisih_rms(deret, 3),
                "tenang": noise.noise_tenang(deret), "sisa_45_menit": noise.sisa_rata_rata(deret, self.jendela.periode_s),
                "autokorelasi_selisih": noise.autokorelasi_selisih(deret),
            })
        return pd.DataFrame(baris).dropna().reset_index(drop=True)  # sensor yang terlalu berlubang tidak punya blok tenang

    def sigma_jendela(self, kolom: str) -> np.ndarray:
        """Noise asli tiap jendela = taksiran milik sensornya."""
        peta = self.noise_sensor.set_index("sensor")[kolom]
        return peta.loc[self.jendela.sensor].to_numpy()

    def rmse(self, nama: str, sigma: float, bagian: str = "seluruh") -> np.ndarray:
        """RMSE [parameter, sensor] dengan kebijakan tepi utama."""
        return stats.rmse_sensor(self.risiko_utama[nama][bagian].mse(sigma), self.jendela.sensor)[0]


def _kuartil(nilai: np.ndarray) -> dict:
    nilai = np.asarray(nilai, float)
    return {"median": float(np.median(nilai)), "q1": float(np.quantile(nilai, 0.25)), "q3": float(np.quantile(nilai, 0.75)),
            "min": float(nilai.min()), "maks": float(nilai.max()), "jumlah": len(nilai)}


def _silang(mse: np.ndarray, sensor: np.ndarray) -> tuple[np.ndarray, int]:
    """MSE per jendela dengan parameter yang dipilih dari sensor lain, dan indeks parameter yang paling sering terpilih."""
    i = stats.parameter_dari_sensor_lain(stats.rmse_sensor(mse, sensor)[0])
    _, balik = np.unique(sensor, return_inverse=True)
    return mse[i[balik], np.arange(mse.shape[1])], int(np.bincount(i).argmax())


# ---------------------------------------------------------------- E1. Berapa noise aslinya?

def e1_noise(k: Kasus) -> dict:
    tabel = k.noise_sensor
    tau = tuple(int(t) for t in (1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128) if t < k.jendela.n // 2)
    allan = {b.sensor: noise.simpangan_allan([x for _, x in k.sesi[b.sensor]], tau) for b in tabel.itertuples()}
    kurva = pd.DataFrame(allan, index=[t * k.jendela.periode_s for t in tau]).rename_axis("tau_s")
    di_awal = int((kurva.to_numpy().argmin(axis=0) == 0).sum())

    # kalibrasi: suhu semu yang diketahui + noise putih sigma + pembulatan ADC, dengan pola sampel hilang yang sama
    acak = np.random.default_rng(k.cfg["seed"])
    semu = whittaker(k.jendela.acuan, NU3_SUHU_SEMU)
    q = k.langkah_adc_c
    baris = []
    for sigma in (0.0, 0.002, 0.005, 0.01, 0.02, 0.05):
        y = np.round((semu + sigma * acak.normal(size=semu.shape)) / q) * q
        y[~k.jendela.ada] = np.nan
        for s in np.unique(k.jendela.sensor):
            deret = list(y[:, k.jendela.sensor == s].T)
            baris.append({"sigma_benar": sigma, "sensor": s, "selisih_1": noise.selisih_rms(deret, 1), "selisih_2": noise.selisih_rms(deret, 2),
                          "selisih_3": noise.selisih_rms(deret, 3), "tenang": noise.noise_tenang(deret),
                          "sisa_45_menit": noise.sisa_rata_rata(deret, k.jendela.periode_s)})
    kalibrasi = pd.DataFrame(baris).drop(columns="sensor").groupby("sigma_benar").median().reset_index()

    angka = {kol: _kuartil(tabel[kol]) for kol in ("selisih_1", "selisih_2", "selisih_3", "tenang", "sisa_45_menit", "autokorelasi_selisih")}
    angka |= {"sensor_allan_minimum_di_satu_sampel": di_awal, "jumlah_sensor": len(tabel), "noise_pembulatan_adc": q / 12 ** 0.5,
              "rasio_median_sisa_45_menit_terhadap_tenang": float((tabel["sisa_45_menit"] / tabel["tenang"]).median())}
    return {"angka": angka, "tabel": {"e1_noise_per_sensor": tabel, "e1_allan": kurva.reset_index(), "e1_kalibrasi": kalibrasi}}


# ---------------------------------------------------------------- E2. Filter apa yang membantu pada noise asli?

def e2_noise_asli(k: Kasus) -> dict:
    """Tanpa noise tambahan. MSE terhadap suhu sebenarnya ditaksir dengan SURE."""
    j, ma = k.jendela, k.keluarga["MA"]
    dengan_kosong = Keluarga("MA", (1,) + ma.parameter, (0.5,) + ma.nu3, moving_average)
    angka, tabel = {}, []
    for kolom in ("tenang", "selisih_2"):  # selisih_2 = batas atas, karena ikut memuat perubahan suhu
        sigma = k.sigma_jendela(kolom)
        rmse, sensor = stats.rmse_sensor(risk.sure_noise_asli(dengan_kosong, j, k.tepi, sigma), j.sensor)
        rmse_bw, _ = stats.rmse_sensor(risk.sure_noise_asli(k.keluarga["Butterworth"], j, k.tepi, sigma), j.sensor)
        mentah = rmse[0]
        terbaik = np.array(dengan_kosong.parameter)[rmse.argmin(axis=0)]
        angka[kolom] = {
            "sigma_median": float(np.median(mentah)), "jendela_ma_terbaik": _kuartil(terbaik),
            "sensor_tanpa_filter_terbaik": int((terbaik == 1).sum()), "sensor_jendela_paling_besar_3": int((terbaik <= 3).sum()), "jumlah_sensor": len(sensor),
            "rmse_ma_terbaik_per_sensor": float(np.median(rmse.min(axis=0))), "rmse_butterworth_terbaik_per_sensor": float(np.median(rmse_bw.min(axis=0))),
        }
        for i, w in enumerate(dengan_kosong.parameter):
            tabel.append({"taksiran_noise": kolom, "jendela_ma": w, "menit": k.menit(w), "rmse_median": np.median(rmse[i]),
                          "rasio_median_terhadap_tanpa_filter": np.median(rmse[i] / mentah), "sensor_memburuk": int((rmse[i] > mentah).sum())})
    return {"angka": angka, "tabel": {"e2_noise_asli": pd.DataFrame(tabel)}}


# ---------------------------------------------------------------- E3. Parameter terbaik dan perbandingan filter dengan tepi sama

def e3_sapuan(k: Kasus) -> dict:
    j, b, seed = k.jendela, k.cfg["bootstrap"], k.cfg["seed"]
    hasil, banding, setara = [], [], []
    for s in k.sigma:
        mse, dipilih = {}, {}
        for nama, kel in k.keluarga.items():
            mse[nama], dipilih[nama] = _silang(k.risiko_utama[nama]["seluruh"].mse(s), j.sensor)
            nu3 = kel.nu3[dipilih[nama]]
            hasil.append({"sigma": s, "filter": nama, "rmse": stats.rmse_sensor(mse[nama], j.sensor)[0].mean(), "f3db_hz": k.hz(nu3),
                          "jendela_sampel": kel.parameter[dipilih[nama]] if nama in ("MA", "Savitzky-Golay") else np.nan,
                          "rmse_ujung": k.rmse(nama, s, "ujung")[dipilih[nama]].mean(), "rmse_tengah": k.rmse(nama, s, "tengah")[dipilih[nama]].mean()})
        for nama in ("Butterworth", "Savitzky-Golay", "Whittaker"):
            banding.append({"sigma": s, "metode_a": "MA", "metode_b": nama, **stats.bandingkan(mse["MA"], mse[nama], j.sensor, j.mulai_s, b, seed)})
        # bandwidth disamakan: Butterworth dengan -3 dB persis sama dengan jendela MA terbaik
        i_ma = dipilih["MA"]
        i_bw = k.keluarga["Butterworth"].indeks_terdekat(k.keluarga["MA"].nu3[i_ma])
        setara.append({"sigma": s, "jendela_ma": k.keluarga["MA"].parameter[i_ma], "f3db_hz": k.hz(k.keluarga["MA"].nu3[i_ma]),
                       **stats.bandingkan(k.risiko_utama["MA"]["seluruh"].mse(s)[i_ma], k.risiko_utama["Butterworth"]["seluruh"].mse(s)[i_bw], j.sensor, j.mulai_s, b, seed)})
    banding, setara = pd.DataFrame(banding), pd.DataFrame(setara)
    for t in (banding, setara):
        t["p_holm"] = stats.holm(t["p"])

    # eksponen: log jendela optimum per sensor terhadap log sigma
    kel = k.keluarga["MA"]
    optimum = np.array([_optimum_halus(k.rmse("MA", s), np.array(kel.parameter, float)) for s in k.sigma])
    di_dalam = (optimum > kel.parameter[0]).all(axis=0) & (optimum < kel.parameter[-1]).all(axis=0)
    pangkat = np.polyfit(np.log(k.sigma), np.log(optimum[:, di_dalam]), 1)[0]

    angka = {"eksponen_jendela_ma": _kuartil(pangkat) | {"sensor_di_atas_0p4": int((pangkat > 0.4).sum())},
             "jendela_optimum_per_sensor": {str(s): _kuartil(o) for s, o in zip(k.sigma, optimum)}}
    return {"angka": angka, "tabel": {"e3_terbaik": pd.DataFrame(hasil), "e3_perbandingan": banding, "e3_bandwidth_sama": setara}}


def _optimum_halus(rmse: np.ndarray, parameter: np.ndarray) -> np.ndarray:
    """Letak minimum tiap sensor, dihaluskan dengan parabola pada log parameter."""
    x = np.log(parameter)
    hasil = []
    for y in rmse.T:
        i = int(y.argmin())
        if 0 < i < len(x) - 1:
            a, b, _ = np.polyfit(x[i - 1:i + 2], y[i - 1:i + 2], 2)
            hasil.append(np.exp(np.clip(-b / (2 * a), x[i - 1], x[i + 1])))
        else:
            hasil.append(parameter[i])
    return np.array(hasil)


def e3b_salah_sigma(k: Kasus) -> dict:
    """Kerugian jika parameter dipilih untuk sigma yang diasumsikan, padahal noise sebenarnya berbeda."""
    j, baris, angka = k.jendela, [], {}
    sigma_asli = k.sigma_jendela("tenang")
    for nama in ("MA", "Butterworth"):
        kel = k.keluarga[nama]
        rmse = {str(s): np.vstack((np.full(len(np.unique(j.sensor)), s), k.rmse(nama, s))) for s in k.sigma}  # baris 0 = tanpa filter
        asli, _ = stats.rmse_sensor(risk.sure_noise_asli(kel, j, k.tepi, sigma_asli), j.sensor)
        mentah, _ = stats.rmse_sensor(sigma_asli[None] ** 2, j.sensor)
        rmse = {"asli": np.vstack((mentah, asli))} | rmse
        pilihan = {s: int(r.mean(axis=1).argmin()) for s, r in rmse.items()}
        for diasumsikan, i in pilihan.items():
            for benar, r in rmse.items():
                baris.append({"filter": nama, "sigma_diasumsikan": diasumsikan, "sigma_benar": benar,
                              "parameter": 1 if i == 0 else kel.parameter[i - 1], "rmse": r[i].mean(),
                              "rasio_terhadap_terbaik": r[i].mean() / r[pilihan[benar]].mean(), "rasio_terhadap_tanpa_filter": r[i].mean() / r[0].mean()})
        lama = str(k.cfg["sigma_proyek_lama_c"])
        angka[nama] = {"rasio_sigma_lama_pada_noise_asli": float(np.median(rmse["asli"][pilihan[lama]] / rmse["asli"][0])),
                       "rmse_sigma_lama_pada_noise_asli": float(np.median(rmse["asli"][pilihan[lama]]))}
    return {"angka": angka, "tabel": {"e3b_salah_sigma": pd.DataFrame(baris)}}


# ---------------------------------------------------------------- E4. Seberapa besar pengaruh kebijakan tepi?

def _butterworth_bawaan(kel: Keluarga) -> Keluarga:
    """Butterworth dengan pengaturan ujung bawaan `sosfiltfilt`: odd, 9 sampel."""
    return Keluarga("Butterworth", kel.parameter, kel.nu3, lambda x, v, tepi: butterworth(x, v, "odd", pad=9))


def e4_tepi(k: Kasus) -> dict:
    j, b, seed, lama = k.jendela, k.cfg["bootstrap"], k.cfg["seed"], k.cfg["sigma_proyek_lama_c"]
    bawaan = _butterworth_bawaan(k.keluarga["Butterworth"])
    risiko_ma = {t: risk.risiko(k.keluarga["MA"], j, t)["seluruh"] for t in TEPI}
    risiko_bw = {t: risk.risiko(k.keluarga["Butterworth"], j, t)["seluruh"] for t in TEPI}
    risiko_bw["odd, 9 sampel"] = risk.risiko(bawaan, j, "odd")["seluruh"]
    risiko_ma["reflect"] = risk.risiko(k.keluarga["MA"], j, "reflect")["seluruh"]

    def terbaik(r: risk.Risiko, s: float) -> np.ndarray:
        return _silang(r.mse(s), j.sensor)[0]

    matriks, per_sigma = [], []
    for ta in risiko_ma:
        for tb in risiko_bw:
            matriks.append({"tepi_ma": ta, "tepi_butterworth": tb, **stats.bandingkan(terbaik(risiko_ma[ta], lama), terbaik(risiko_bw[tb], lama), j.sensor, j.mulai_s, b, seed)})
    for s in k.sigma:
        for nama, ta, tb in [("pipeline lama", "replicate", "odd, 9 sampel"), ("bawaan SciPy", "reflect", "odd, 9 sampel")] + [(f"keduanya {t}", t, t) for t in TEPI]:
            per_sigma.append({"sigma": s, "kebijakan": nama, **stats.bandingkan(terbaik(risiko_ma[ta], s), terbaik(risiko_bw[tb], s), j.sensor, j.mulai_s, b, seed)})
    matriks, per_sigma = pd.DataFrame(matriks), pd.DataFrame(per_sigma)
    matriks["p_holm"], per_sigma["p_holm"] = stats.holm(matriks["p"]), stats.holm(per_sigma["p"])

    # galat menurut jarak dari ujung, parameter terbaik pada tepi utama
    profil = {"menit_dari_ujung": [k.menit(i) for i in range(k.ujung)]}
    for nama in ("MA", "Butterworth"):
        kel = k.keluarga[nama]
        p = kel.parameter[k.rmse(nama, lama).mean(axis=1).argmin()]
        for t in TEPI:
            profil[f"{nama} {t}"] = risk.profil_ujung(kel, p, j, t, lama, k.ujung)
        if nama == "Butterworth":
            profil["Butterworth odd, 9 sampel"] = risk.profil_ujung(bawaan, p, j, "odd", lama, k.ujung)
            # odd yang pendek memperlakukan kedua ujung berbeda, jadi sampel pertama dan terakhir juga dilaporkan terpisah
            dua_ujung = {n: dict(zip(("awal", "akhir"), np.sqrt(risk.mse_waktu(f, p, j, t, lama)[[0, -1]]).tolist())) for n, f, t in (("bawaan_scipy", bawaan, "odd"), ("even", kel, "even"))}
    nu = k.keluarga["Whittaker"].parameter[k.rmse("Whittaker", lama).mean(axis=1).argmin()]
    profil["Whittaker"] = risk.profil_ujung(k.keluarga["Whittaker"], nu, j, "alami", lama, k.ujung)

    # panjang sinyal: makin pendek, makin besar porsi ujung
    panjang = []
    for bagi in (1, 2, 3, 6):
        potongan = j.potong(j.n // bagi)
        potongan = potongan.pilih(potongan.ada[[0, -1]].all(axis=0) & (potongan.ada.mean(axis=0) >= k.cfg["kelengkapan_min"]))
        kel = keluarga_filter(potongan.n)
        kel_bawaan = _butterworth_bawaan(kel["Butterworth"])
        for nama, ta, bw, tb in (("pipeline lama", "replicate", kel_bawaan, "odd"), ("bawaan SciPy", "reflect", kel_bawaan, "odd"), ("keduanya even", "even", kel["Butterworth"], "even")):
            ra, rb = (_silang(risk.risiko(f, potongan, t)["seluruh"].mse(lama), potongan.sensor)[0] for f, t in ((kel["MA"], ta), (bw, tb)))
            panjang.append({"jam": k.menit(potongan.n) / 60, "kebijakan": nama, **stats.bandingkan(ra, rb, potongan.sensor, potongan.mulai_s, b, seed)})

    m = matriks.set_index(["tepi_ma", "tepi_butterworth"])
    angka = {"pipeline_lama": m.loc[("replicate", "odd, 9 sampel")].to_dict(), "bawaan_scipy": m.loc[("reflect", "odd, 9 sampel")].to_dict(),
             "sama": {t: m.loc[(t, t)].to_dict() for t in TEPI}, "sampel_pertama_dan_terakhir": dua_ujung}
    # pengaturan bawaan yang sama, tetapi galat di dekat ujung tidak dinilai
    tengah = {"tengah": risk.bagian_waktu(j.n, k.ujung)["tengah"]}
    ra, rb = (_silang(risk.risiko(f, j, t, tengah)["tengah"].mse(lama), j.sensor)[0] for f, t in ((k.keluarga["MA"], "reflect"), (bawaan, "odd")))
    angka["bawaan_scipy_tanpa_ujung"] = stats.bandingkan(ra, rb, j.sensor, j.mulai_s, b, seed)
    return {"angka": angka, "tabel": {"e4_matriks_tepi": matriks, "e4_per_sigma": per_sigma, "e4_profil_ujung": pd.DataFrame(profil), "e4_panjang_sinyal": pd.DataFrame(panjang)}}


# ---------------------------------------------------------------- E5. Memilih parameter tanpa acuan

def _subset(j: Jendela, per_sensor: int, seed: int) -> Jendela:
    acak = np.random.default_rng(seed)
    kolom = [np.sort(acak.permutation(np.flatnonzero(j.sensor == s))[:per_sensor]) for s in np.unique(j.sensor)]
    return j.pilih(np.concatenate(kolom))


def e5_pemilihan(k: Kasus) -> dict:
    j = _subset(k.jendela, k.cfg["jendela_per_sensor_pemilihan"], k.cfg["seed"])

    def uji(nama: str, cara) -> list[dict]:
        kel, baris = k.keluarga[nama], []
        for s, h in cara(kel, j, k.tepi, k.sigma, k.cfg["ulangan_pemilihan"], k.cfg["seed"]).items():
            rmse = {a: stats.rmse_sensor(v.mean(axis=0), j.sensor)[0] for a, v in h.items() if a != "semua"}
            per_parameter, _ = stats.rmse_sensor(h["semua"].mean(axis=0), j.sensor)
            rmse["Dari sensor lain (sigma diketahui)"] = stats.ambil(per_parameter, stats.parameter_dari_sensor_lain(per_parameter))
            if nama == "MA" and cara is uji_pemilihan:
                rmse["MA-41 (proyek lama)"] = per_parameter[kel.parameter.index(41)]
            terbaik = rmse.pop("Terbaik (oracle)")
            for aturan, r in rmse.items():
                rugi = 100 * (r / terbaik - 1)
                ci = stats.bootstrap_sensor(rugi, k.cfg["bootstrap"], k.cfg["seed"])
                baris.append({"filter": nama, "sigma": s, "aturan": aturan, "rmse": r.mean(), "rugi_median_persen": np.median(rugi), "ci_bawah": ci[0], "ci_atas": ci[1], "rugi_p90_persen": np.quantile(rugi, 0.9)})
        return baris

    def ringkas(tabel: pd.DataFrame) -> dict:
        r = tabel[tabel["aturan"] != "MA-41 (proyek lama)"].groupby(["filter", "aturan"])["rugi_median_persen"].agg(["min", "max"])
        return {f"{f} | {a}": {"min": float(x["min"]), "maks": float(x["max"])} for (f, a), x in r.iterrows()}

    tabel = pd.DataFrame([x for nama in ("MA", "Butterworth", "Whittaker") for x in uji(nama, uji_pemilihan)])
    bercelah = pd.DataFrame([x for nama in ("MA", "Butterworth") for x in uji(nama, uji_gcv_bercelah)])  # dari crosscheck, di luar protokol
    return {"angka": ringkas(tabel) | {"jumlah_jendela": j.acuan.shape[1], "bercelah": ringkas(bercelah)}, "tabel": {"e5_pemilihan": tabel, "e5_bercelah": bercelah}}


# ---------------------------------------------------------------- E6. Ketahanan terhadap asumsi

def e6_ketahanan(k: Kasus) -> dict:
    j, b, seed, baris = k.jendela, k.cfg["bootstrap"], k.cfg["seed"], []

    def catat(uji: str, s: float, mse_ma: np.ndarray, mse_bw: np.ndarray, jendela: Jendela, kel: dict[str, Keluarga]) -> None:
        (ma, i_ma), (bw, i_bw) = (_silang(m, jendela.sensor) for m in (mse_ma, mse_bw))
        baris.append({"uji": uji, "sigma": s, "jendela_ma": kel["MA"].parameter[i_ma], "f3db_butterworth_hz": k.hz(kel["Butterworth"].nu3[i_bw]),
                      **stats.bandingkan(ma, bw, jendela.sensor, jendela.mulai_s, b, seed)})

    for s in (0.1, 0.5):
        catat("utama", s, k.risiko_utama["MA"]["seluruh"].mse(s), k.risiko_utama["Butterworth"]["seluruh"].mse(s), j, k.keluarga)
    for phi in (0.5, 0.9):
        r = {nama: risk.risiko(k.keluarga[nama], j, k.tepi, phi=phi)["seluruh"] for nama in ("MA", "Butterworth")}
        for s in (0.1, 0.5):
            catat(f"noise AR(1), phi = {phi}", s, r["MA"].mse(s), r["Butterworth"].mse(s), j, k.keluarga)
    derau_acuan = k.sigma_jendela("tenang") ** 2
    r = {nama: risk.bagian_derau_acuan(k.keluarga[nama], j, k.tepi) * derau_acuan for nama in ("MA", "Butterworth")}
    for s in (0.05, 0.1, 0.5):
        catat("derau acuan dikurangkan", s, *(k.risiko_utama[nama]["seluruh"].mse(s) - r[nama] for nama in ("MA", "Butterworth")), j, k.keluarga)
    r = {nama: risk.gain_bacaan_asli(k.keluarga[nama], j, k.tepi) for nama in ("MA", "Butterworth")}
    for s in k.sigma:
        catat("noise hanya pada bacaan asli", s, *(k.risiko_utama[nama]["seluruh"].bias2 + s ** 2 * r[nama] for nama in ("MA", "Butterworth")), j, k.keluarga)
    bawaan = ((k.keluarga["MA"], "reflect"), (_butterworth_bawaan(k.keluarga["Butterworth"]), "odd"))
    bias2 = [risk.risiko(f, j, tepi)["seluruh"].bias2 for f, tepi in bawaan]
    gain = [risk.gain_bacaan_asli(f, j, tepi) for f, tepi in bawaan]
    for s in k.sigma:
        catat("bawaan SciPy, noise hanya pada bacaan asli", s, *(x + s ** 2 * y for x, y in zip(bias2, gain)), j, k.keluarga)
    lengkap = j.pilih(j.ada.mean(axis=0) >= 0.8)
    r = {nama: risk.risiko(k.keluarga[nama], lengkap, k.tepi)["seluruh"] for nama in ("MA", "Butterworth")}
    for s in (0.1, 0.5):
        catat("kelengkapan minimal 80%", s, r["MA"].mse(s), r["Butterworth"].mse(s), lengkap, k.keluarga)
    for orde in (1, 4):
        kel = keluarga_filter(j.n, orde)
        r_bw = risk.risiko(kel["Butterworth"], j, k.tepi)["seluruh"]
        for s in (0.1, 0.5):
            catat(f"Butterworth orde {orde}", s, k.risiko_utama["MA"]["seluruh"].mse(s), r_bw.mse(s), j, kel)

    # pembulatan sensor murah: tidak linear, jadi dihitung dengan simulasi pada sebagian jendela
    sebagian = _subset(j, k.cfg["jendela_per_sensor_pemilihan"], seed)
    acak = np.random.default_rng(seed + 1)
    for s, q in ((0.1, 0.1), (0.5, 0.1), (0.5, 1.0)):
        mse = {nama: 0.0 for nama in ("MA", "Butterworth")}
        for _ in range(k.cfg["ulangan_pemilihan"]):
            y = np.round((sebagian.acuan + s * acak.normal(size=sebagian.acuan.shape)) / q) * q
            for nama in mse:
                kel = k.keluarga[nama]
                mse[nama] = mse[nama] + np.array([np.where(sebagian.ada, (kel.terapkan(y, p, k.tepi) - sebagian.acuan) ** 2, 0).sum(axis=0) / sebagian.ada.sum(axis=0) for p in kel.parameter]) / k.cfg["ulangan_pemilihan"]
        catat(f"dibulatkan ke {q} °C", s, mse["MA"], mse["Butterworth"], sebagian, k.keluarga)
    tabel = pd.DataFrame(baris)
    tabel["p_holm"] = stats.holm(tabel["p"])
    return {"angka": {"selisih_min_persen": float(tabel["selisih_median_persen"].min()), "selisih_maks_persen": float(tabel["selisih_median_persen"].max())}, "tabel": {"e6_ketahanan": tabel}}


# ---------------------------------------------------------------- E7. Mengapa hasilnya begitu? (analisis tambahan, di luar protokol)

def e7_teori(k: Kasus) -> dict:
    """Bandingkan keunggulan terukur di bagian tengah sinyal dengan prediksi yang hanya memakai kemiringan spektrum."""
    j = k.jendela
    tengah = {"tengah": risk.bagian_waktu(j.n, k.ujung)["tengah"]}
    kel = {"MA": k.keluarga["MA"], "Savitzky-Golay": k.keluarga["Savitzky-Golay"], "Butterworth orde 2": k.keluarga["Butterworth"],
           **{f"Butterworth orde {o}": keluarga_filter(j.n, o)["Butterworth"] for o in (1, 4)}}
    mse = {nama: risk.risiko(f, j, k.tepi, tengah)["tengah"] for nama, f in kel.items()}
    frekuensi, daya = teori.spektrum(j)
    umum = teori.kemiringan(frekuensi, daya, 1 / 7200, 1 / 600)  # periode 10 menit sampai 2 jam
    baris = []
    for s in k.sigma:
        rmse = {nama: stats.rmse_sensor(r.mse(s), j.sensor)[0] for nama, r in mse.items()}
        terbaik = {nama: stats.ambil(r, stats.parameter_dari_sensor_lain(r)) for nama, r in rmse.items()}
        pusat = k.hz(kel["Butterworth orde 2"].nu3[int(rmse["Butterworth orde 2"].mean(axis=1).argmin())])
        p = float(np.median(teori.kemiringan(frekuensi, daya, pusat / 3, min(3 * pusat, 0.45 / j.periode_s))))
        for nama in kel:
            if nama != "MA":
                baris.append({"sigma": s, "filter": nama, "f3db_hz": pusat, "p_lokal": p, "prediksi_persen": teori.keunggulan(nama, p),
                              "terukur_persen": float(np.median(100 * (1 - terbaik[nama] / terbaik["MA"])))})
    tabel = pd.DataFrame(baris)
    galat = (tabel["prediksi_persen"] - tabel["terukur_persen"]).abs()
    pangkat = e3_sapuan(k)["angka"]["eksponen_jendela_ma"]
    return {"angka": {"p_spektrum": _kuartil(umum), "p_dari_pangkat_jendela": {"median": 2 / pangkat["median"], "q1": 2 / pangkat["q3"], "q3": 2 / pangkat["q1"]},
                      "galat_mutlak_rata2_poin_persen": float(galat.mean()), "jumlah_perbandingan": len(tabel),
                      "tanda_sama": int((np.sign(tabel["prediksi_persen"]) == np.sign(tabel["terukur_persen"])).sum())},
            "tabel": {"e7_teori": tabel, "e7_spektrum": pd.DataFrame({"frekuensi_hz": frekuensi[1:-1], "median": np.median(daya, axis=1)[1:-1],
                                                                    "q1": np.quantile(daya, 0.25, axis=1)[1:-1], "q3": np.quantile(daya, 0.75, axis=1)[1:-1]})}}


# ---------------------------------------------------------------- E8. Malam dan siang (dari crosscheck, di luar protokol)

def e8_waktu(k: Kasus) -> dict:
    """Noise menurut jam, lalu pengaruh MA pada rekaman malam dan siang.

    Noise alat ditaksir dari rekaman malam milik sensor itu sendiri, saat suhu ruangan paling tenang. Rekaman malam mulai pukul 18-24
    dan rekaman siang mulai pukul 7-13, jadi masing-masing berisi enam jam malam atau siang.
    """
    j, hari0 = k.jendela, HARI_AWAL[k.jendela.nama].weekday()
    def waktu_blok(t):
        return {"jam": (t // 3600 % 24).astype(int), "akhir_pekan": (t // 86400 + hari0) % 7 >= 5}
    blok, tambahan = [], []
    for nama in k.noise_sensor["sensor"]:
        momen = {"malam": [], "kerja": []}
        for t0, x in k.sesi[nama]:
            if len(x) > 3 * noise.BLOK:
                awal, varians = noise.varians_blok(x)
                blok.append(pd.DataFrame({"sensor": nama, **waktu_blok(t0 + awal * j.periode_s), "varians": varians}))
                awal, m = noise.momen_blok(x)
                w = waktu_blok(t0 + awal * j.periode_s)
                momen["malam"].append(m[(w["jam"] >= 18) | (w["jam"] < 6)])
                momen["kerja"].append(m[(w["jam"] >= 9) & (w["jam"] < 18) & ~w["akhir_pekan"]])
        malam, siang = (np.concatenate(v) for v in momen.values())
        if min(len(malam), len(siang)) >= 10 and np.median(siang[:, 0]) > 1.5 * np.median(malam[:, 0]):  # tanpa tambahan yang jelas, polanya tidak bermakna
            tambahan.append(noise.korelasi_tambahan(malam, siang))
    blok = pd.concat(blok)
    lokal = blok.groupby(["jam", "sensor"])["varians"].agg(["median", "size"]).query("size >= 3")["median"] ** 0.5
    per_jam = lokal.groupby("jam").agg(noise_median="median", q1=lambda v: v.quantile(0.25), q3=lambda v: v.quantile(0.75), jumlah_sensor="size").reset_index()
    kerja = blok.query("9 <= jam < 18").groupby(["akhir_pekan", "sensor"])["varians"].median().groupby("akhir_pekan").median() ** 0.5

    jam, ma = j.mulai_s / 3600 % 24, k.keluarga["MA"]
    dengan_kosong = Keluarga("MA", (1,) + ma.parameter, (0.5,) + ma.nu3, moving_average)
    waktu = {"malam": jam >= 18, "siang": (jam >= 7) & (jam < 13), "semua": np.ones(len(jam), bool)}
    y = np.where(j.ada, j.acuan, np.nan)
    noise_malam = {s: noise.noise_tenang(list(y[:, i].T)) for s in np.unique(j.sensor) if len(i := np.flatnonzero(waktu["malam"] & (j.sensor == s))) >= 2}
    sigma = np.array([noise_malam.get(s, np.nan) for s in j.sensor])
    angka = {"noise_malam": _kuartil(np.array(list(noise_malam.values()))), "jam_kerja": {"hari_kerja": float(kerja[False]), "akhir_pekan": float(kerja[True])},
             "per_jam": {"min": float(per_jam["noise_median"].min()), "maks": float(per_jam["noise_median"].max())},
             "korelasi_tambahan_jam_kerja": {f"jeda_{n + 1}": _kuartil(v) for n, v in enumerate(np.array(tambahan).T)}}
    tabel = []
    for bagian, pilih in waktu.items():
        i = np.flatnonzero(pilih & np.isfinite(sigma))
        rmse, sensor = stats.rmse_sensor(risk.sure_noise_asli(dengan_kosong, j.pilih(i), k.tepi, sigma[i]), j.sensor[i])
        terbaik = np.array(dengan_kosong.parameter)[np.nanargmin(rmse, axis=0)]
        angka[bagian] = {"jumlah_sensor": len(sensor), "jumlah_rekaman": len(i), "jendela_terbaik": _kuartil(terbaik), "sensor_tanpa_ma_terbaik": int((terbaik == 1).sum()),
                         "rmse_tanpa_ma": float(np.median(rmse[0])), "rmse_terbaik": float(np.median(np.nanmin(rmse, axis=0)))}
        for n, w in enumerate(dengan_kosong.parameter):
            tabel.append({"waktu": bagian, "jendela_ma": w, "rmse_median": np.nanmedian(rmse[n]), "rasio_median_terhadap_noise": np.nanmedian(rmse[n] / rmse[0]), "sensor_memburuk": int((rmse[n] > rmse[0]).sum()), "jumlah_sensor": len(sensor)})
    return {"angka": angka, "tabel": {"e8_per_jam": per_jam, "e8_malam_siang": pd.DataFrame(tabel)}}


SEMUA = {"e1": e1_noise, "e2": e2_noise_asli, "e3": e3_sapuan, "e3b": e3b_salah_sigma, "e4": e4_tepi, "e5": e5_pemilihan, "e6": e6_ketahanan, "e7": e7_teori, "e8": e8_waktu}
