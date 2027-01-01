<p align="center"><img src="public/og.png" alt="SigapCVE, cek celah keamanan" width="640"></p>

<h1 align="center">SigapCVE</h1>

<p align="center">Cek celah keamanan perangkat, bahasa pemrograman, dan aplikasi yang Anda pakai, dalam bahasa Indonesia.</p>

![Halaman awal SigapCVE](docs/beranda.png)

## Masalah yang diselesaikan

Setiap hari ada ratusan CVE baru, semuanya berbahasa Inggris dan penuh istilah teknis. Admin IT dan developer sebenarnya hanya butuh jawaban atas tiga pertanyaan:

1. Apakah yang saya pakai kena?
2. Mana yang harus dikerjakan lebih dulu?
3. Harus diperbarui ke versi berapa?

SigapCVE menjawab ketiganya di satu halaman.

## Fitur

- **Cek versi.** Tulis versi yang dipakai, lalu yang tampil hanya celah yang mengenai versi itu. Kalau datanya meragukan, ditulis "perlu dicek manual", bukan ditebak.
- **Ringkasan bahasa Indonesia.** Apa masalahnya, bagaimana cara diserang, apa akibatnya, dan versi perbaikannya.
- **Periksa file proyek.** Tempel `package.json`, `composer.json`, `requirements.txt`, atau file lock. Yang keluar: library yang bermasalah, versi amannya, dan perintah pembaruannya.
- **Prioritas yang jelas.** Yang sudah dipakai menyerang ditandai merah dan berkedip.
- **Baru dipakai menyerang.** Teknologi yang paling baru tercatat diserang tampil di halaman awal.
- **Salin untuk AI.** Teks siap tempel ke AI chat, atau ke AI yang bisa memeriksa proyek.
- **Bagikan ke WhatsApp.** Ringkasan pendek beserta tautan hasilnya.
- **Laporan siap cetak.** Ringkas, dan bisa disimpan sebagai PDF.
- **126 teknologi di katalog,** dan nama lain tetap bisa dicari.
- **Peringatan Telegram,** opsional.

| Hasil pengecekan versi | Di HP |
|---|---|
| ![Hasil pengecekan Next.js 14.2.24](docs/hasil.png) | <img src="docs/hp.png" alt="Tampilan di HP" width="260"> |

## Menjalankan

Butuh [Node.js](https://nodejs.org) 22 ke atas.

```bash
git clone https://github.com/hendraadwii/SigapCVE.git
cd SigapCVE
npm install
npm start
```

Buka http://127.0.0.1:3000.

| Perintah | Kegunaan |
|---|---|
| `npm start` | Membangun tampilan, lalu menjalankan server |
| `npm run api` dan `npm run dev` | Mode pengembangan, di dua terminal |
| `npm test` | Menjalankan tes |

Pengaturan opsional ada di `.env.example`. Salin menjadi `.env` untuk mengganti port, memakai kunci API NVD, atau menyalakan peringatan Telegram.

## Cara kerjanya

```
Browser (Vue)  ->  Server Node.js  ->  NVD        daftar CVE dan versi terdampak
                        |          ->  CISA KEV   yang sudah dipakai menyerang
                   data/cache      ->  EPSS       peluang diserang 30 hari ke depan
                                   ->  OSV.dev    celah pada library npm, Composer, dan pip
```

NVD membatasi 5 permintaan per 30 detik. Karena itu permintaan diantrekan, hasilnya disimpan 2 jam, dan data lama tetap ditampilkan kalau NVD sedang tidak bisa diakses.

**Prioritas** ditentukan di `src/prompt.js`:

| Kelompok | Syarat |
|---|---|
| Hari ini | Sudah dipakai menyerang, tercatat di CISA KEV |
| Minggu ini | Peluang diserang 10% ke atas (EPSS) |
| Bulan ini | Skor CVSS 9,0 ke atas |
| Rutin | Sisanya |

**Ringkasan bahasa Indonesia** disusun di `server/ringkas.js` dari data terstruktur: jenis celah (CWE), vektor CVSS, dan daftar produk. Tidak memakai terjemahan mesin atau AI saat berjalan.

**Pemeriksaan file proyek** membaca file di browser (`src/paket.js`), jadi yang dikirim hanya nama dan versi library. Versi tujuannya diperiksa lagi, supaya tidak menyarankan versi yang ternyata juga punya celah.

**Penilaian versi** ada di `src/versi.js`, mengikuti rentang versi dan status bawaan di data CVE.

| Berkas | Isi |
|---|---|
| `server/sources.js` | Mengambil data, antrean, dan cache |
| `server/lib.js` | Menggabungkan data dan menyaring yang relevan |
| `server/osv.js`, `server/proyek.js` | Memeriksa library proyek ke OSV.dev |
| `src/App.vue` | Halaman awal dan halaman hasil |
| `src/List.vue`, `src/Detail.vue` | Daftar celah dan detailnya |
| `src/tech.js` | Katalog teknologi |

## Batasan

- Mencakup CVE yang terbit 90 hari terakhir, ditambah celah lama yang baru dipakai menyerang.
- Paling banyak 500 CVE terbaru yang diperiksa per teknologi.
- `package.json` dan `composer.json` hanya mencantumkan rentang versi, jadi yang dihitung versi terendahnya. File lock memberi hasil yang pasti.
- Pencarian memakai kata kunci, jadi bisa ada yang terlewat atau kurang relevan.
- Hasilnya membantu menentukan prioritas, bukan pengganti pengumuman resmi dari vendor.

## Daftar bantuan

| Bantuan | Dipakai untuk |
|---|---|
| Claude Code | Alat AI untuk membantu menulis kode, tes, dan tampilan |
| [Vue 3](https://vuejs.org), [Vite](https://vite.dev) | Kerangka tampilan dan alat build |
| [Schibsted Grotesk](https://fontsource.org/fonts/schibsted-grotesk) | Huruf, lisensi OFL |
| [Simple Icons](https://simpleicons.org), [Lucide](https://lucide.dev) | Logo merek (CC0) dan ikon antarmuka (ISC) |

Data dari [NVD](https://nvd.nist.gov), [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog), [FIRST EPSS](https://www.first.org/epss/), dan [OSV.dev](https://osv.dev). This product uses the NVD API but is not endorsed or certified by the NVD. Kalau cisa.gov menolak, data KEV diambil dari salinan resminya di [cisagov/kev-data](https://github.com/cisagov/kev-data). Semua merek adalah milik pemiliknya masing-masing.

## Pembuat

GitHub [@hendraadwii](https://github.com/hendraadwii), Instagram [@dwzchys_](https://www.instagram.com/dwzchys_)
