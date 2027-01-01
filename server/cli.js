#!/usr/bin/env node
// sigapcve: memeriksa proyek di folder ini, atau file dan nama@versi yang disebutkan.
import { statSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { cek, susun, tulis } from './cek.js'
import { pindai } from './pindai.js'
import { catat } from './sources.js'
import { barisTunggu, rangkum, untukAi } from './tampil.js'

const BANTUAN = `SigapCVE: cek celah keamanan proyek Anda.

  sigapcve                    periksa proyek di folder ini
  sigapcve <folder>           periksa folder lain
  sigapcve <nama@versi> ...   periksa yang disebutkan saja, misalnya nginx@1.18.0 npm:jquery@3.3.1

  --detail    tampilkan nomor CVE, tautan, dan perintah perbaikannya
  --ringkas   tampilkan rangkumannya saja, walau tidak di terminal
  -           baca daftar nama@versi dari stdin, satu per baris

Jenis library: npm: composer: pip: go: maven: gem: cargo: nuget: pub: hex:
Hanya membaca, tidak mengubah apa pun. Yang dikirim keluar hanya nama dan versi.`

const folder = (x) => { try { return statSync(x).isDirectory() } catch { return false } }
const semua = process.argv.slice(2)
const argumen = semua.filter((a) => !a.startsWith('--'))
const garis = (teks) => { const g = `── ${teks} `.padEnd(60, '─'); return process.env.NO_COLOR ? g : `\u001b[1;36m${g}\u001b[0m` }

// Satu baris yang terus bergerak selama menunggu, supaya jelas perintahnya masih berjalan.
let jam
const info = (teks) => {
  clearInterval(jam)
  if (!process.stderr.isTTY) return
  const gambar = () => process.stderr.write(`\r\u001b[K${teks && barisTunggu(teks, (performance.now() - mulai) / 1000, process.stderr.columns)}`)
  gambar()
  if (teks) jam = setInterval(gambar, 120).unref()
}
const mulai = performance.now()

async function jalankan() {
  if (argumen.includes('-')) {
    let teks = ''
    for await (const bagian of process.stdin) teks += bagian
    argumen.splice(argumen.indexOf('-'), 1, ...teks.split(/\r?\n/).map((b) => b.trim()).filter(Boolean))
  } else if (!argumen.length) argumen.push('.')

  info('Membaca proyek')
  const { daftar, gagal, catatan } = susun(argumen.filter((a) => !folder(a)))
  const tanpaVersi = []
  for (const f of argumen.filter(folder)) {
    const p = await pindai(resolve(f))
    daftar.push(...p.daftar)
    catatan.push(...p.catatan)
    tanpaVersi.push(...p.tanpaVersi)
  }
  if (!daftar.length) {
    info('')
    console.log(['Tidak ada library atau versi teknologi yang ditemukan. Jalankan di dalam folder proyek, atau sebutkan langsung, misalnya: nginx@1.18.0', ...gagal].join('\n'))
    process.exitCode = 1
    return
  }
  catat.kabar = () => info('Sumber data sedang lambat, jangan ditutup')
  info(`Memeriksa ${daftar.length} teknologi, mohon tunggu`)
  const hasil = await cek(daftar)
  catat.kabar = () => {} // pembaruan data di latar belakang tidak boleh menimpa hasil
  info('')
  const lebih = { gagal, catatan, tanpaVersi, judul: argumen.length === 1 && folder(argumen[0]) ? basename(resolve(argumen[0])) : 'Hasil pemeriksaan' }
  const layar = process.stdout.isTTY && !semua.includes('--detail')
  // AI agent dan file tidak memakai terminal, jadi langsung mendapat versi lengkapnya.
  console.log(layar ? rangkum(hasil, { ...lebih, warna: !process.env.NO_COLOR }) : semua.includes('--ringkas') ? rangkum(hasil, { ...lebih, warna: false }) : tulis(hasil, lebih))
  const ai = layar && untukAi(hasil, lebih)
  if (ai) console.log(`\n${garis('Mau dibantu AI? Salin teks di bawah ini')}\n\n${ai}\n\n${garis('Sampai sini')}`)
}

if (semua.includes('--help') || semua.includes('-h')) console.log(BANTUAN)
else await jalankan().catch((err) => {
  info('')
  console.error(`Gagal memeriksa: ${err.message}. Jangan anggap proyek ini aman, coba lagi sebentar.`)
  process.exitCode = 1
})
