# Jadwal Bukti

Halaman pendamping naskah: reviewer mencari klaim menurut nomor bagian naskah, melihat buktinya, melacak tiap angka ke tabel asalnya, dan menghitung ulang hasil utamanya di peramban. Dua bahasa: `/` (Indonesia) dan `/en` (Inggris).

Alamatnya https://eksperimen-filter-intel-lab.vercel.app. Setiap push ke cabang `main` tayang otomatis lewat Vercel (folder proyeknya `web`).

Next.js, React, TypeScript, dan [Animate UI](https://animate-ui.com) untuk geraknya. Semua halaman statis; tidak ada server, login, atau pelacak.

## Menjalankan

```powershell
npm install
```

```powershell
npm run dev
```

## Memeriksa

| Perintah | Yang diperiksa |
|---|---|
| `npm test` | filter, penaksir derau, dan pemilihan parameter versi TypeScript lawan keluaran Python, untuk semua sensor di kedua dataset |
| `npm run lint` | aturan kode |
| `npm run build` | tipe TypeScript, dan setiap angka di teks benar-benar ada di tabelnya |

## Mengganti data

Angka tidak pernah diketik di halaman. Setelah `jalankan.py` menulis tabel baru ke `hasil/`, jalankan `npm run data` (perlu Python dan data mentah di folder `data/` proyek), lalu `npm test`.

| Folder | Isi |
|---|---|
| `app/` | alamat halaman dan gaya dasar |
| `halaman/`, `komponen/`, `gambar/` | susunan halaman, bagian bersama, dan bagan |
| `isi/` | teks kedua bahasa |
| `lib/hitung/` | filter dan perhitungan yang berjalan di peramban |
| `lib/angka.ts` | daftar angka dalam teks dan tabel asalnya |
| `data/`, `public/` | keluaran `skrip/siapkan_data.py` |
