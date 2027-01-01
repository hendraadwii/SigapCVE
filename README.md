<p align="center"><img src="public/og.png" alt="SigapCVE, cek celah keamanan" width="640"></p>

<h1 align="center">SigapCVE</h1>

<p align="center">Cek celah keamanan perangkat, bahasa pemrograman, dan aplikasi yang Anda pakai.</p>

![Halaman awal SigapCVE](docs/beranda.png)

**[Baca panduan lengkapnya (PDF)](docs/Panduan-SigapCVE.pdf)**

## Masalah yang diselesaikan

Setiap hari ada ratusan CVE baru, semuanya berbahasa Inggris dan penuh istilah teknis. Admin IT dan developer sebenarnya hanya butuh jawaban atas tiga pertanyaan:

1. Apakah yang saya pakai kena?
2. Mana yang harus dikerjakan lebih dulu?
3. Harus diperbarui ke versi berapa?

SigapCVE menjawab ketiganya di satu halaman.

## Fitur

- **Cek versi.** Tulis versi yang dipakai, lalu yang tampil hanya celah yang mengenai versi itu. Kalau datanya meragukan, ditulis "perlu dicek manual", bukan ditebak. Untuk 50-an teknologi, misalnya nginx, PHP, WordPress, dan Laravel, versinya dicocokkan dengan seluruh riwayat celah di OSV.dev. Produk lain, misalnya MikroTik, dengan CVE 90 hari terakhir.
- **Ringkasan yang mudah dipahami.** Apa masalahnya, bagaimana cara diserang, apa akibatnya, dan versi perbaikannya.
- **Yang saya pakai.** Simpan teknologi dan versi yang dipakai, lalu lihat semuanya dalam satu halaman. Celah yang muncul sejak terakhir dilihat ditandai "baru". Tanpa login, daftarnya hanya ada di browser, dan bisa dipindahkan ke perangkat lain lewat tautan.
- **Periksa file proyek.** Tempel `package.json`, `composer.json`, `requirements.txt`, atau file lock. Yang keluar: library yang bermasalah, versi amannya, dan perintah pembaruannya.
- **Periksa proyek dari terminal.** Satu perintah membaca kodenya, mengenali teknologi dan versinya, lalu merangkum mana yang masih punya celah. Bisa juga dijalankan oleh AI agent.
- **Prioritas yang jelas.** Yang sudah dipakai menyerang ditandai merah dan berkedip.
- **Baru dipakai menyerang.** Teknologi yang paling baru tercatat diserang tampil di halaman awal.
- **Salin untuk AI.** Teks siap tempel ke ChatGPT, Gemini, Claude Code, atau AI lain.
- **Bagikan ke WhatsApp.** Ringkasan pendek beserta tautan hasilnya.
- **Laporan siap cetak.** Ringkas, dan bisa disimpan sebagai PDF.
- **126 teknologi di katalog,** dan nama lain tetap bisa dicari.
- **Peringatan Telegram,** opsional.
- **Jumlah kunjungan** di bagian bawah halaman, muncul setelah 50. Satu browser dihitung sekali sehari, dan yang disimpan hanya jumlahnya per hari.

| Hasil pengecekan versi | Di HP |
|---|---|
| ![Hasil pengecekan nginx 1.18.0](docs/hasil.png) | <img src="docs/hp.png" alt="Tampilan di HP" width="260"> |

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

## Periksa proyek dari terminal

Jalankan di dalam folder proyek Anda. Butuh [Node.js](https://nodejs.org) 22 ke atas, tanpa perlu memasang apa pun:

```bash
npx github:hendraadwii/SigapCVE
```

Rangkumannya langsung muncul:

```text
Masih ada celah: 2
  jquery 3.3.1        sudah dipakai menyerang  3 celah    → 3.5.0
    assets/js/jquery.min.js
  codeigniter 3.1.11  kritis                   16 celah   → 4.4.3
    system/core/CodeIgniter.php

Belum bisa dipastikan: 1
  php (versinya tidak ketemu)

Tidak ada celah tercatat: 19
```

- **Yang dibaca:** file lock npm, Yarn, pnpm, Bun, Composer, pip, Poetry, uv, Go, Maven, Gradle, Ruby, Rust, .NET, Dart, dan Elixir. Juga library yang disalin manual atau lewat CDN, versi CodeIgniter, WordPress, dan Drupal, image Docker, dump database, serta versi yang terpasang di komputer.
- **Nomor CVE dan perintah perbaikannya:** tambahkan `--detail`.
- **Periksa satu teknologi saja:** `npx github:hendraadwii/SigapCVE nginx@1.18.0`.
- **Aman dijalankan:** hanya membaca, tidak membuka `.env`, dan yang dikirim keluar hanya nama dan versi.

### Lewat AI agent

Tempel ini ke Claude Code, Cursor, atau AI agent lain di folder proyek Anda:

```text
Baca https://raw.githubusercontent.com/hendraadwii/SigapCVE/main/skills/sigapcve/SKILL.md lalu ikuti petunjuknya untuk memeriksa proyek ini.
```

Agent menjalankan pemeriksaan yang sama, melengkapi teknologi yang terlewat, meriset yang belum pasti, lalu mengusulkan perbaikan. Tidak ada yang diubah sebelum Anda setujui.

Supaya selalu tersedia di Claude Code, simpan [SKILL.md](skills/sigapcve/SKILL.md) ke `~/.claude/skills/sigapcve/SKILL.md`, lalu tanyakan "apakah proyek ini aman?".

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

**Ringkasan celah** disusun di `server/ringkas.js` dari data terstruktur: jenis celah (CWE), vektor CVSS, dan daftar produk. Tidak memakai terjemahan mesin atau AI saat berjalan.

**Pemeriksaan file proyek** membaca file di browser (`src/paket.js`), jadi yang dikirim hanya nama dan versi library. Versi tujuannya diperiksa lagi, supaya tidak menyarankan versi yang ternyata juga punya celah.

**Penilaian versi** ada di `src/versi.js`, mengikuti rentang versi dan status bawaan di data CVE.

| Berkas | Isi |
|---|---|
| `server/sources.js` | Mengambil data, antrean, dan cache |
| `server/lib.js` | Menggabungkan data dan menyaring yang relevan |
| `server/osv.js`, `server/proyek.js` | Memeriksa library proyek ke OSV.dev |
| `skills/sigapcve/SKILL.md` | Petunjuk untuk AI agent |
| `server/cli.js`, `server/pindai.js`, `server/cek.js` | Perintah terminal: membaca proyek, lalu mengecek celahnya |
| `src/App.vue` | Halaman awal dan halaman hasil |
| `src/List.vue`, `src/Detail.vue` | Daftar celah dan detailnya |
| `src/tech.js` | Katalog teknologi |

## Batasan

- Hasil pencarian mencakup CVE yang terbit 90 hari terakhir, ditambah celah lama yang baru dipakai menyerang.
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
