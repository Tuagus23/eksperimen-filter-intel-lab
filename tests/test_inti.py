"""Tes inti perhitungan terhadap cara independen. Jalankan: python -m unittest discover -s tests -t ."""

import json
import unittest

import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfiltfilt

from eksfilter import data, eksperimen, filters, noise, pilih, risk, stats, teori

ACAK = np.random.default_rng(3)


def jendela_buatan(n=200, k=4, hilang=0.25):
    t = np.arange(n)[:, None]
    suhu = 20 + np.sin(2 * np.pi * t / 90 + np.arange(k)) + 0.01 * t
    ada = ACAK.random((n, k)) > hilang
    ada[[0, -1]] = True
    acuan = np.column_stack([np.interp(np.arange(n), np.flatnonzero(ada[:, j]), suhu[ada[:, j], j]) for j in range(k)])
    return data.Jendela("buatan", 30.0, acuan, ada, np.array(["a", "a", "b", "b"][:k]), np.arange(k) * 86400.0), suhu


class TesFilter(unittest.TestCase):
    def test_ma_shrink_sama_dengan_rata_rata_data_yang_ada(self):
        x = ACAK.normal(size=(30, 2))
        harap = np.array([x[max(0, i - 3):i + 4].mean(axis=0) for i in range(30)])
        np.testing.assert_allclose(filters.moving_average(x, 7, "shrink"), harap, atol=1e-12)

    def test_perpanjangan_tepi(self):
        x = np.array([[1.0], [2.0], [4.0], [8.0]])
        self.assertEqual(filters.perpanjang(x, 2, "even").ravel().tolist(), [4, 2, 1, 2, 4, 8, 4, 2])
        self.assertEqual(filters.perpanjang(x, 2, "odd").ravel().tolist(), [-2, 0, 1, 2, 4, 8, 12, 14])
        self.assertEqual(filters.perpanjang(x, 2, "replicate").ravel().tolist(), [1, 1, 1, 2, 4, 8, 8, 8])

    def test_ma_reflect_sama_dengan_bawaan_scipy(self):
        x = ACAK.normal(size=(40, 2))
        np.testing.assert_allclose(filters.moving_average(x, 9, "reflect"), uniform_filter1d(x, 9, axis=0), atol=1e-12)

    def test_sinyal_konstan_tidak_berubah(self):
        x = np.full((150, 1), 21.5)
        for tepi in filters.TEPI:
            for k in filters.keluarga_filter(150).values():
                for p in (k.parameter[0], k.parameter[-1]):
                    np.testing.assert_allclose(k.terapkan(x, p, tepi), x, atol=1e-6, err_msg=f"{k.nama} {p} {tepi}")

    def test_butterworth_sama_dengan_scipy(self):
        x = ACAK.normal(size=(300, 1))
        nu_c = filters.cutoff_butterworth(0.02, 2)
        harap = sosfiltfilt(butter(2, nu_c, fs=1.0, output="sos"), x, axis=0)  # bawaan SciPy: odd, 9 sampel
        np.testing.assert_allclose(filters.butterworth(x, 0.02, "odd", pad=9), harap)

    def test_bandwidth_efektif(self):
        """Respons impuls di tengah sinyal panjang harus bernilai 1/sqrt(2) pada nu3 yang dinyatakan."""
        n = 4001
        impuls = np.zeros((n, 1))
        impuls[n // 2] = 1
        for orde in (1, 2, 4):
            for k in filters.keluarga_filter(n, orde).values():
                for i in (0, len(k.parameter) // 2):
                    h = k.terapkan(impuls, k.parameter[i], "even").ravel()
                    besar = abs(np.sum(h * np.exp(-2j * np.pi * k.nu3[i] * np.arange(n))))
                    self.assertAlmostEqual(besar, 2 ** -0.5, places=5, msg=f"{k.nama} orde {orde}")

    def test_whittaker_sama_dengan_solusi_penuh_dan_kalman_rts(self):
        n, nu = 60, 0.03
        x = ACAK.normal(size=n).cumsum()
        lam = filters.lambda_whittaker(nu)
        d = np.diff(np.eye(n), 2, axis=0)
        penuh = np.linalg.solve(np.eye(n) + lam * d.T @ d, x)
        hasil = filters.whittaker(x[:, None], nu).ravel()
        np.testing.assert_allclose(hasil, penuh, atol=1e-8)
        # Kalman smoother: x_t = 2 x_(t-1) - x_(t-2) + w, var(w) = 1/lam, noise ukur = 1, awal difus
        f, q, h = np.array([[2.0, -1.0], [1.0, 0.0]]), np.diag([1 / lam, 0.0]), np.array([1.0, 0.0])
        m, p, maju = np.zeros(2), np.eye(2) * 1e7, []
        for t, y in enumerate(x):
            if t:
                m, p = f @ m, f @ p @ f.T + q
            prediksi = (m, p)
            g = p @ h / (h @ p @ h + 1)
            m, p = m + g * (y - h @ m), p - np.outer(g, h @ p)
            maju.append((m, p, *prediksi))
        halus = [maju[-1][0]]
        for t in range(n - 2, -1, -1):
            c = maju[t][1] @ f.T @ np.linalg.inv(maju[t + 1][3])
            halus.append(maju[t][0] + c @ (halus[-1] - maju[t + 1][2]))
        np.testing.assert_allclose(hasil, np.array(halus)[::-1, 0], atol=1e-3)


class TesMalamSiang(unittest.TestCase):
    def test_varians_blok_dan_noise_tenang(self):
        x = 20 + ACAK.normal(scale=0.01, size=20000)
        x[ACAK.random(len(x)) < 0.2] = np.nan
        awal, varians = noise.varians_blok(x)
        self.assertTrue((awal % noise.BLOK == 0).all() and (np.diff(awal) > 0).all())
        self.assertAlmostEqual(np.sqrt(np.median(varians)), noise.noise_tenang([x]))
        self.assertLess(abs(noise.noise_tenang([x]) / 0.01 - 1), 0.05)

    def test_korelasi_tambahan_membedakan_noise_putih_dari_perubahan_suhu(self):
        n = 200_000
        dasar = lambda: ACAK.normal(scale=0.007, size=n)  # noqa: E731
        malam = noise.momen_blok(dasar())[1]
        putih = noise.momen_blok(dasar() + ACAK.normal(scale=0.015, size=n))[1]
        suhu = noise.momen_blok(dasar() + np.cumsum(ACAK.normal(scale=0.025, size=n)))[1]
        np.testing.assert_allclose(noise.korelasi_tambahan(malam, putih), [-2 / 3, 1 / 6], atol=0.04)
        np.testing.assert_allclose(noise.korelasi_tambahan(malam, suhu), [-1 / 2, 0], atol=0.04)

    def test_ma_membantu_malam_yang_tenang_dan_merusak_siang_yang_gelisah(self):
        n, hari, cfg = 720, 6, json.loads((data.Path(__file__).resolve().parents[1] / "config.json").read_text(encoding="utf-8"))
        sesi, kolom, sensor, mulai = {}, [], [], []
        for nama in ("a", "b", "c"):
            t = np.arange(hari * 2880)
            siang = (t % 2880 >= 840) & (t % 2880 < 2280)  # pukul 7-19
            suhu = 20 + np.cumsum(ACAK.normal(size=len(t)) * np.where(siang, 0.03, 0.0005)) + ACAK.normal(scale=0.01, size=len(t))
            sesi[nama] = [(0.0, suhu)]
            for i in range(0, len(t) - n + 1, n):
                kolom.append(suhu[i + 120:i + 120 + n] if i + 120 + n <= len(t) else suhu[i:i + n])
                sensor.append(nama)
                mulai.append(30.0 * (i + 120 if i + 120 + n <= len(t) else i))
        x = np.array(kolom).T
        e8 = eksperimen.e8_waktu(eksperimen.Kasus(data.Jendela("Intel Lab", 30.0, x, np.ones_like(x, bool), np.array(sensor), np.array(mulai)), sesi, cfg, 0.0))["angka"]
        self.assertLess(abs(e8["noise_malam"]["median"] / 0.01 - 1), 0.1)
        self.assertEqual((e8["malam"]["sensor_tanpa_ma_terbaik"], e8["siang"]["sensor_tanpa_ma_terbaik"]), (0, 3))


class TesRisiko(unittest.TestCase):
    def test_mse_eksak_sama_dengan_monte_carlo(self):
        j, _ = jendela_buatan()
        sigma, ulangan = 0.4, 3000
        for phi in (0.0, 0.7):
            akar = np.eye(j.n) if phi == 0 else risk.akar_kovarians_ar1(j.n, phi)
            for nama, p in (("MA", 15), ("Savitzky-Golay", 23), ("Butterworth", 0.02), ("Whittaker", 0.02)):
                for tepi in ("shrink", "odd"):
                    k = filters.keluarga_filter(j.n)[nama]
                    k = filters.Keluarga(nama, (p,), (0.02,), k.terapkan)
                    eksak = risk.risiko(k, j, tepi, phi=phi)["seluruh"].mse(sigma)[0, 0]
                    y = j.acuan[:, :1] + sigma * akar @ ACAK.normal(size=(j.n, ulangan))
                    galat = ((k.terapkan(y, p, tepi) - j.acuan[:, :1]) ** 2)[j.ada[:, 0]].mean(axis=0)
                    self.assertLess(abs(galat.mean() - eksak), 4 * galat.std() / ulangan ** 0.5, f"{nama} {tepi} phi={phi}")

    def test_bagian_derau_acuan(self):
        """Untuk acuan yang hanya berisi derau putih, bias2 harapannya sama dengan jumlah kuadrat baris (H - I)."""
        j, _ = jendela_buatan(k=1, hilang=0.0)
        for nama, p in (("MA", 11), ("Butterworth", 0.03)):
            k = filters.Keluarga(nama, (p,), (0.03,), filters.keluarga_filter(j.n)[nama].terapkan)
            harap = ((k.terapkan(np.eye(j.n), p, "even") - np.eye(j.n)) ** 2).sum(axis=1).mean()
            self.assertAlmostEqual(risk.bagian_derau_acuan(k, j, "even")[0, 0], harap, places=10)

    def test_kovarians_ar1(self):
        akar = risk.akar_kovarians_ar1(40, 0.8)
        np.testing.assert_allclose(akar @ akar.T, 0.8 ** np.abs(np.subtract.outer(np.arange(40), np.arange(40))), atol=1e-12)

    def test_mse_waktu_membedakan_ujung_awal_dan_akhir(self):
        nol = data.Jendela("nol", 30.0, np.zeros((300, 1)), np.ones((300, 1), bool), np.array(["a"]), np.zeros(1))
        kel = eksperimen._butterworth_bawaan(filters.keluarga_filter(300)["Butterworth"])
        p = kel.parameter[kel.indeks_terdekat(0.0164)]
        sos = butter(2, filters.cutoff_butterworth(p, 2), fs=1.0, output="sos")
        keluaran = sosfiltfilt(sos, ACAK.normal(size=(300, 40000)), axis=0)  # pengaturan bawaan SciPy
        simulasi = keluaran[[0, -1]].std(axis=1)
        hitung = np.sqrt(risk.mse_waktu(kel, p, nol, "odd", 1.0)[[0, -1]])
        np.testing.assert_allclose(hitung, simulasi, rtol=0.02)
        self.assertGreater(hitung[0], 1.4 * hitung[1])
        self.assertAlmostEqual(risk.profil_ujung(kel, p, nol, "odd", 1.0, 5)[0], np.sqrt((hitung ** 2).mean()))

    def test_gain_bacaan_asli_sama_dengan_perkalian_matriks(self):
        j, _ = jendela_buatan(n=120, hilang=0.4)
        for nama in ("MA", "Butterworth"):
            kel = filters.keluarga_filter(120)[nama]
            hitung = risk.gain_bacaan_asli(kel, j, "even")
            for i in (0, 5, len(kel.parameter) - 1):
                h = kel.terapkan(np.eye(120), kel.parameter[i], "even")
                for m in range(j.ada.shape[1]):
                    ada = np.flatnonzero(j.ada[:, m])
                    w = np.column_stack([np.interp(np.arange(120), ada, e) for e in np.eye(len(ada))])
                    self.assertAlmostEqual(hitung[i, m], ((h @ w)[ada] ** 2).sum(axis=1).mean(), places=12)
            lengkap = data.Jendela(j.nama, j.periode_s, j.acuan, np.ones_like(j.ada), j.sensor, j.mulai_s)
            np.testing.assert_allclose(risk.gain_bacaan_asli(kel, lengkap, "even"), risk.risiko(kel, lengkap, "even")["seluruh"].gain, atol=1e-12)

    def test_sure_tak_bias_dengan_sampel_hilang(self):
        """Rata-rata SURE harus sama dengan MSE terhadap suhu sebenarnya, yang tidak dilihat SURE."""
        _, suhu = jendela_buatan(k=1)
        n, sigma, ulangan = len(suhu), 0.2, 4000
        ada = ACAK.random(n) > 0.3
        ada[[0, -1]] = True
        letak = np.flatnonzero(ada)
        y = suhu + sigma * ACAK.normal(size=(n, ulangan))
        isi = np.column_stack([np.interp(np.arange(n), letak, y[letak, j]) for j in range(ulangan)])
        j = data.Jendela("x", 30.0, isi, np.repeat(ada[:, None], ulangan, axis=1), np.zeros(ulangan), np.zeros(ulangan))
        for nama, p in (("MA", 11), ("Butterworth", 0.03)):
            k = filters.Keluarga(nama, (p,), (0.03,), filters.keluarga_filter(n)[nama].terapkan)
            sure = risk.sure_noise_asli(k, j, "even", np.full(ulangan, sigma))[0]
            nyata = ((k.terapkan(isi, p, "even") - suhu) ** 2)[ada].mean(axis=0)
            beda = sure - nyata
            self.assertLess(abs(beda.mean()), 4 * beda.std() / ulangan ** 0.5, nama)


class TesTeori(unittest.TestCase):
    def test_prediksi_sama_dengan_hitungan_diskret_untuk_random_walk(self):
        """p = 2 (random walk) dan p = 4 (random walk terintegrasi): kovariansnya diketahui, jadi MSE diskretnya eksak."""
        n = 500
        akar = {2: np.tril(np.ones((n, n)))}
        akar[4] = np.cumsum(akar[2], axis=0)
        grid = {"MA": range(31, 63, 2), "Savitzky-Golay": range(75, 143, 4)}  # minimum ada di dalam rentang ini
        for p, sigma in ((2, 12.0), (4, 200.0)):
            kecil = {}
            for nama in teori.FILTER:
                keluarga, _, orde = nama.partition(" orde ")
                k = filters.keluarga_filter(n, int(orde or 2))[keluarga]
                kecil[nama] = min(((k.terapkan(akar[p], q, "even") - akar[p])[n // 2] ** 2).sum() + sigma ** 2 * (k.terapkan(np.eye(n), q, "even")[n // 2] ** 2).sum()
                                  for q in grid.get(nama, np.geomspace(0.006, 0.016, 20)))
            for nama in teori.FILTER:
                diskret = 100 * (1 - (kecil[nama] / kecil["MA"]) ** 0.5)
                self.assertAlmostEqual(teori.keunggulan(nama, p), diskret, delta=0.15, msg=f"{nama}, p = {p}")

    def test_kemiringan_spektrum_random_walk(self):
        x = np.cumsum(ACAK.normal(size=(720, 400)), axis=0)
        j = data.Jendela("x", 30.0, x, np.ones_like(x, bool), np.repeat(["a", "b"], 200), np.zeros(400))
        np.testing.assert_allclose(teori.kemiringan(*teori.spektrum(j), 1 / 7200, 1 / 600), 2.0, atol=0.2)


class TesNoise(unittest.TestCase):
    def test_penaksir_menemukan_sigma(self):
        t = np.arange(20000)
        x = 20 + np.sin(2 * np.pi * t / 1500) + ACAK.normal(scale=0.05, size=len(t))
        x[ACAK.random(len(t)) < 0.1] = np.nan
        for nilai in (noise.selisih_rms([x], 2), noise.selisih_rms([x], 3), noise.noise_tenang([x])):
            self.assertAlmostEqual(nilai, 0.05, delta=0.002)
        self.assertAlmostEqual(noise.autokorelasi_selisih([x]), -0.5, delta=0.03)

    def test_allan_noise_putih_turun_seperti_akar(self):
        x = ACAK.normal(size=50000)
        hasil = noise.simpangan_allan([x], (1, 4, 16))
        np.testing.assert_allclose(hasil, [1, 0.5, 0.25], rtol=0.06)

    def test_sisa_rata_rata_ikut_menghitung_perubahan_suhu(self):
        t = np.arange(3000)
        self.assertGreater(noise.sisa_rata_rata([0.002 * t], 30.0), 0.01)  # tanpa noise sama sekali


class TesData(unittest.TestCase):
    def test_desimal_cubems(self):
        asli = np.array([24.84, 24.9, 24.98, 25.07, 25.16, 25.7, 25.74])
        tertulis = np.array([24.84, 24.9, 24.98, 25.7, 25.16, 25.7, 25.74])
        hasil, ambigu, ganti = data.perbaiki_desimal(tertulis)
        np.testing.assert_allclose(hasil, asli)
        self.assertEqual((ambigu, ganti), (3, 1))

    def test_sesi_memakai_epoch_dan_memisahkan_mulai_ulang(self):
        baris = {"mote": np.ones(6, int), "epoch": np.array([10, 11, 13, 2, 3, 4]),
                 "detik": np.array([300.0, 333.0, 388.0, 900.0, 931.0, 959.0]), "suhu": np.array([20.0, 20.1, 20.3, 21.0, 21.1, 21.2])}
        sesi = data.sesi_intel(baris, 1, 30.0, 0.3)
        self.assertEqual([len(x) for _, x in sesi], [4, 3])
        self.assertTrue(np.isnan(sesi[0][1][2]))

    def test_periode_terukur_walau_dugaan_awal_salah(self):
        epoch = np.arange(3000)
        waktu = 30.0 * epoch + ACAK.uniform(-3, 3, len(epoch))
        baris = {"mote": np.ones(3000, int), "epoch": epoch, "detik": waktu, "suhu": 20 + np.sin(epoch / 5)}
        for dugaan in (30.0, 31.0):
            self.assertAlmostEqual(data.periksa_periode(baris, dugaan)["detik_per_epoch_median"], 30.0, places=2)

    def test_jendela_tidak_tumpang_tindih_dan_mematuhi_larangan(self):
        x = np.full(1000, 20.0)
        j = data.susun("x", 30.0, {"1": [(0.0, x)]}, 100, 0.6, 10, {"1": (3000.0, 6000.0)})
        awal = np.sort(j.mulai_s)
        self.assertTrue(np.all(np.diff(awal) >= 100 * 30.0))
        self.assertFalse(np.any((awal < 6000) & (awal + 100 * 30.0 > 3030)))

    def test_lonjakan_tunggal_dibuang_tetapi_langkah_nyata_tidak(self):
        self.assertTrue(np.isnan(data.buang_lonjakan(np.array([21.1, 21.2, 24.7, 21.2, 21.1]), 0.3)[2]))
        self.assertTrue(np.isfinite(data.buang_lonjakan(np.array([21.0, 21.0, 22.0, 22.0]), 0.3)).all())


class TesStatistik(unittest.TestCase):
    def test_holm(self):
        np.testing.assert_allclose(stats.holm([0.01, 0.04, 0.03]), [0.03, 0.06, 0.06])

    def test_parameter_dari_sensor_lain(self):
        rmse = np.array([[1.0, 5.0, 5.0], [2.0, 2.0, 2.0]])
        self.assertEqual(stats.parameter_dari_sensor_lain(rmse).tolist(), [1, 1, 1])
        self.assertEqual(stats.parameter_dari_sensor_lain(rmse[::-1]).tolist(), [0, 0, 0])

    def test_gcv_bercelah_harus_dihitung_pada_bacaan_asli(self):
        j, _ = jendela_buatan(n=360, k=4, hilang=0.35)
        kel = filters.keluarga_filter(360)["Butterworth"]
        h = pilih.uji_gcv_bercelah(kel, j, "even", [0.3], 30, 5)[0.3]
        rugi = {a: np.sqrt(v.mean() / h["Terbaik (oracle)"].mean()) - 1 for a, v in h.items() if a != "semua"}
        self.assertLess(rugi["GCV"], 0.15)
        self.assertGreater(rugi["GCV, celah dianggap data"], 0.5)
        lengkap = data.Jendela(j.nama, j.periode_s, j.acuan, np.ones_like(j.ada), j.sensor, j.mulai_s)
        a, b = (f(kel, lengkap, "even", [0.3], 3, 5)[0.3] for f in (pilih.uji_gcv_bercelah, pilih.uji_pemilihan))
        for x, y in (("GCV", "GCV"), ("GCV, celah dianggap data", "GCV"), ("semua", "semua")):
            np.testing.assert_allclose(a[x], b[y], rtol=1e-9)

    def test_jejak_bacaan_asli_sama_dengan_perkalian_matriks(self):
        j, _ = jendela_buatan(n=90, hilang=0.4)
        h = filters.butterworth(np.eye(90), 0.05, "even")
        for m in range(j.ada.shape[1]):
            ada = np.flatnonzero(j.ada[:, m])
            w = np.column_stack([np.interp(np.arange(90), ada, e) for e in np.eye(len(ada))])
            self.assertAlmostEqual(risk.jejak_bacaan_asli(h, j.ada, risk.interpolasi(j.ada))[m], np.trace((h @ w)[ada]) / len(ada), places=12)

    def test_pemilihan_sure_mendekati_oracle(self):
        j, _ = jendela_buatan(n=400, hilang=0.0)
        k = filters.keluarga_filter(400)["MA"]
        h = pilih.uji_pemilihan(k, j, "even", [0.3], 20, 1)[0.3]
        self.assertGreaterEqual(h["SURE"].mean(), h["Terbaik (oracle)"].mean())
        self.assertLess(h["SURE"].mean(), 1.25 * h["Terbaik (oracle)"].mean())


if __name__ == "__main__":
    unittest.main()
