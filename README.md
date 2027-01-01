<p align="center"><img src="docs/readme/kepala.svg" alt="SigapCVE. Cek celah keamanan perangkat, bahasa pemrograman, dan aplikasi yang Anda pakai." width="100%"></p>

<h1 align="center">SigapCVE</h1>

<p align="center">Tulis nama dan versinya. SigapCVE menjawab apakah Anda kena, mana yang didahulukan, dan harus diperbarui ke versi berapa.</p>

<p align="center">
  <a href="#coba-sekarang"><img src="docs/readme/tombol-coba.svg" alt="Coba sekarang" height="44"></a>
  <a href="#kuis-kilat"><img src="docs/readme/tombol-kuis.svg" alt="Kuis kilat" height="44"></a>
  <a href="#fitur"><img src="docs/readme/tombol-fitur.svg" alt="Lihat fitur" height="44"></a>
  <a href="docs/Panduan-SigapCVE.pdf"><img src="docs/readme/tombol-panduan.svg" alt="Panduan PDF" height="44"></a>
</p>

## Masalah yang diselesaikan

Setiap hari ada ratusan CVE baru, semuanya berbahasa Inggris dan penuh istilah teknis. Admin IT dan developer sebenarnya hanya butuh jawaban atas tiga pertanyaan: **saya kena atau tidak, mana yang dikerjakan dulu, dan perbarui ke versi berapa.**

<p align="center"><img src="docs/readme/urutan.svg" alt="32 celah nginx 1.18.0 diurutkan: 1 dikerjakan hari ini, 7 minggu ini, 2 bulan ini, dan 22 rutin" width="100%"></p>

## Kuis kilat

Server Anda memakai nginx 1.18.0 dan punya dua celah ini. Waktunya hanya cukup untuk satu. **Mana yang Anda kerjakan dulu?**

| | Celah | Tingkat |
|:-:|---|---|
| **A** | Penyerang bisa menjalankan kode (CVE-2026-42533) | Kritis |
| **B** | Layanan bisa dibuat macet (CVE-2023-44487) | Tinggi |

<details name="kuis">
<summary><b>Saya pilih A</b></summary>

> **Belum tepat.** Kelihatannya paling gawat, tapi belum tercatat dipakai menyerang. Peluang diserangnya 6,5% dalam 30 hari ke depan. SigapCVE menaruhnya di kelompok **Bulan ini**.

</details>

<details name="kuis">
<summary><b>Saya pilih B</b></summary>

> **Tepat!** Tingkatnya memang lebih rendah, tapi celah ini **sudah dipakai menyerang** dan tercatat di CISA KEV. SigapCVE menaruhnya di kelompok **Hari ini**.

</details>

## Coba sekarang

Butuh [Node.js](https://nodejs.org) 22 ke atas. Pilih caranya:

<details name="coba" open>
<summary><b>Dari terminal</b>, satu perintah tanpa memasang apa pun</summary>

<br>

Jalankan di dalam folder proyek Anda:

```bash
npx github:hendraadwii/SigapCVE
```

<p align="center"><img src="docs/readme/terminal.svg" alt="Hasil di terminal: 7 library dan teknologi diperiksa, 6 masih punya celah, 2 di antaranya sudah dipakai menyerang" width="100%"></p>

- **Nomor CVE dan perintah perbaikannya:** tambahkan `--detail`.
- **Periksa satu teknologi saja:** `npx github:hendraadwii/SigapCVE nginx@1.18.0`.
- **Aman dijalankan:** hanya membaca, tidak membuka `.env`, dan yang dikirim keluar hanya nama dan versi.
- **Yang dibaca:** file lock npm, Yarn, pnpm, Bun, Composer, pip, Poetry, uv, Go, Maven, Gradle, Ruby, Rust, .NET, Dart, dan Elixir. Juga library yang disalin manual atau lewat CDN, versi CodeIgniter, WordPress, dan Drupal, image Docker, dump database, serta versi yang terpasang di komputer.

</details>

<details name="coba">
<summary><b>Di browser</b>, dengan tampilan lengkapnya</summary>

<br>

```bash
git clone https://github.com/hendraadwii/SigapCVE.git
cd SigapCVE
npm install
npm start
```

Lalu buka http://127.0.0.1:3000.

![Halaman awal SigapCVE](docs/beranda.png)

| Perintah | Kegunaan |
|---|---|
| `npm start` | Membangun tampilan, lalu menjalankan server |
| `npm run api` dan `npm run dev` | Mode pengembangan, di dua terminal |
| `npm test` | Menjalankan tes |

Pengaturan opsional ada di `.env.example`. Salin menjadi `.env` untuk mengganti port, memakai kunci API NVD, atau menyalakan peringatan Telegram.

</details>

<details name="coba">
<summary><b>Lewat AI agent</b>, seperti Claude Code atau Cursor</summary>

<br>

Tempel ini ke AI agent di folder proyek Anda:

```text
Baca https://raw.githubusercontent.com/hendraadwii/SigapCVE/main/skills/sigapcve/SKILL.md lalu ikuti petunjuknya untuk memeriksa proyek ini.
```

Agent menjalankan pemeriksaan yang sama, melengkapi teknologi yang terlewat, meriset yang belum pasti, lalu mengusulkan perbaikan. Tidak ada yang diubah sebelum Anda setujui.

Supaya selalu tersedia di Claude Code, simpan [SKILL.md](skills/sigapcve/SKILL.md) ke `~/.claude/skills/sigapcve/SKILL.md`, lalu tanyakan "apakah proyek ini aman?".

</details>

## Fitur

<p align="center">
  <img src="docs/hasil.png" alt="Hasil pengecekan nginx 1.18.0 di komputer" width="73%">
  <img src="docs/hp.png" alt="Hasil yang sama di HP" width="23.7%">
</p>

Anda yang mana?

<details name="peran" open>
<summary><b>Admin IT</b>, mengurus server dan perangkat</summary>

<br>

- **Cek versi.** Hanya celah yang mengenai versi Anda yang tampil. Kalau datanya meragukan, ditulis "perlu dicek manual", bukan ditebak.
- **Yang saya pakai.** Simpan semua teknologi beserta versinya. Celah yang muncul sejak terakhir dilihat ditandai "baru".
- **Baru dipakai menyerang.** Teknologi yang paling baru tercatat diserang tampil di halaman awal.
- **Laporan dan WhatsApp.** Cetak, simpan sebagai PDF, atau kirim ringkasannya ke tim.
- **Peringatan Telegram,** opsional.

</details>

<details name="peran">
<summary><b>Developer</b>, mengurus kode dan library</summary>

<br>

- **Periksa dari terminal.** Membaca kodenya, mengenali teknologi dan versinya, lalu merangkum mana yang masih punya celah.
- **Periksa file proyek.** Tempel `package.json`, `composer.json`, `requirements.txt`, atau file lock di web.
- **Perintah pembaruan siap salin,** ke versi yang sudah diperiksa ulang.
- **Salin untuk AI.** Teks siap tempel ke ChatGPT, Gemini, Claude Code, atau AI lain.

</details>

<details name="peran">
<summary><b>Baru belajar keamanan</b>, ingin paham dulu</summary>

<br>

- **Ringkasan yang mudah dipahami.** Apa masalahnya, bagaimana cara diserang, apa akibatnya, dan versi perbaikannya.
- **126 teknologi di katalog,** dan nama lain tetap bisa dicari.
- **Tanpa akun.** Daftar simpanan hanya ada di browser Anda, dan bisa dipindahkan lewat tautan.
- **[Panduan PDF](docs/Panduan-SigapCVE.pdf)** 14 halaman, lengkap dengan gambar dan arti istilahnya.

</details>

## Cara kerjanya

<p align="center"><img src="docs/readme/alur.svg" alt="Web dan terminal bertanya ke SigapCVE, lalu SigapCVE mencocokkan versinya dengan data NVD, OSV.dev, CISA KEV, dan FIRST EPSS" width="100%"></p>

Web dan terminal memakai penilaian yang sama, jadi hasil cek versinya tidak berbeda. Untuk 54 teknologi, misalnya nginx, PHP, dan Laravel, versinya dicocokkan dengan seluruh riwayat celah. Produk lain, misalnya MikroTik, dengan CVE 90 hari terakhir.

<details>
<summary><b>Cara menentukan prioritas</b></summary>

<br>

| Kelompok | Syarat |
|---|---|
| Hari ini | Sudah dipakai menyerang, tercatat di CISA KEV |
| Minggu ini | Peluang diserang 10% ke atas (EPSS) |
| Bulan ini | Tingkat kritis, skor CVSS 9,0 ke atas |
| Rutin | Sisanya |

Aturannya ada di `src/prompt.js`.

</details>

<details>
<summary><b>Cara menyusun ringkasan dan menilai versi</b></summary>

<br>

- **Ringkasan celah** disusun di `server/ringkas.js` dari jenis celah (CWE), vektor CVSS, dan daftar produk. Tidak memakai terjemahan mesin atau AI saat berjalan.
- **Penilaian versi** ada di `src/versi.js` dan `src/nilai.js`, mengikuti rentang versi dan status bawaan di data CVE.
- **File proyek** dibaca di browser (`src/paket.js`), jadi yang dikirim hanya nama dan versi library.
- **Versi yang disarankan** diperiksa lagi. Kalau versi itu pun masih punya celah, hasilnya menyebutkannya.
- **Batas NVD** hanya 5 permintaan per 30 detik. Karena itu permintaan diantrekan, hasilnya disimpan 2 jam, dan data lama tetap ditampilkan kalau NVD sedang tidak bisa diakses.
- **Jumlah kunjungan** muncul di bagian bawah halaman setelah 50. Satu browser dihitung sekali sehari, dan yang disimpan hanya jumlahnya per hari.

</details>

<details>
<summary><b>Isi berkasnya</b></summary>

<br>

| Berkas | Isi |
|---|---|
| `server/sources.js` | Mengambil data, antrean, dan cache |
| `server/lib.js` | Menggabungkan data dan menyaring yang relevan |
| `server/osv.js`, `server/proyek.js`, `server/riwayat.js` | Memeriksa library dan riwayat celah ke OSV.dev |
| `server/cli.js`, `server/pindai.js`, `server/cek.js` | Perintah terminal: membaca proyek, lalu mengecek celahnya |
| `skills/sigapcve/SKILL.md` | Petunjuk untuk AI agent |
| `src/App.vue` | Halaman awal dan halaman hasil |
| `src/List.vue`, `src/Detail.vue` | Daftar celah dan detailnya |
| `src/tech.js` | Katalog teknologi |

</details>

## Batasan

- Hasil pencarian mencakup CVE yang terbit 90 hari terakhir, ditambah celah lama yang baru dipakai menyerang.
- Paling banyak 500 CVE terbaru yang diperiksa per teknologi.
- `package.json` dan `composer.json` hanya mencantumkan rentang versi, jadi yang dihitung versi terendahnya. File lock memberi hasil yang pasti.
- Pencarian memakai kata kunci, jadi bisa ada yang terlewat atau kurang relevan.
- Kesalahan di kode buatan sendiri tidak diperiksa.
- Hasilnya membantu menentukan prioritas, bukan pengganti pengumuman resmi dari vendor.

## Daftar bantuan

| Bantuan | Dipakai untuk |
|---|---|
| Claude Code | Alat AI untuk membantu menulis kode, tes, tampilan, dan gambar di README |
| [Vue 3](https://vuejs.org), [Vite](https://vite.dev) | Kerangka tampilan dan alat build |
| [Schibsted Grotesk](https://fontsource.org/fonts/schibsted-grotesk) | Huruf, lisensi OFL |
| [Simple Icons](https://simpleicons.org), [Lucide](https://lucide.dev) | Logo merek (CC0) dan ikon antarmuka (ISC) |

Data dari [NVD](https://nvd.nist.gov), [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog), [FIRST EPSS](https://www.first.org/epss/), dan [OSV.dev](https://osv.dev). This product uses the NVD API but is not endorsed or certified by the NVD. Kalau cisa.gov menolak, data KEV diambil dari salinan resminya di [cisagov/kev-data](https://github.com/cisagov/kev-data). Semua merek adalah milik pemiliknya masing-masing.

Angka di gambar dan kuis diambil dari SigapCVE pada 1 Januari 2027, jadi bisa berbeda saat Anda mencobanya.

## Pembuat

GitHub [@hendraadwii](https://github.com/hendraadwii), Instagram [@dwzchys_](https://www.instagram.com/dwzchys_)
