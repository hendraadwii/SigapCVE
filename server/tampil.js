// Rangkuman berwarna untuk dibaca orang di terminal. Versi lengkapnya ada di tulis().
import { urut } from './cek.js'

const MAKS = 10
const bersihkan = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f]/g, '')

export function rangkum({ semua, warnings }, { judul, tanpaVersi = [], gagal = [], catatan = [], warna = true } = {}) {
  const w = (kode) => (s) => warna ? `\u001b[${kode}m${s}\u001b[0m` : s
  const [tebal, redup, merah, kuning, hijau] = [w(1), w(2), w('1;31'), w('1;33'), w('1;32')]
  const pilih = (...status) => semua.filter((s) => status.includes(s.status)).sort(urut)
  const kena = pilih('kena'), mungkin = pilih('mungkin'), riset = pilih('riset'), bersih = pilih('bersih', 'bersih?')
  const tampil = [...kena.slice(0, MAKS), ...mungkin.slice(0, MAKS)]
  const lebar = Math.min(40, Math.max(0, ...tampil.map((x) => `${x.nama} ${x.versi}`.length)))

  const satu = (x) => {
    const bahaya = x.berbahaya ? 'paket berbahaya' : x.attack ? 'sudah dipakai menyerang' : (x.severity ?? 'belum dinilai').toLowerCase()
    const cat = x.attack || x.berbahaya || x.severity === 'Kritis' ? merah : x.severity === 'Tinggi' ? kuning : redup
    return [
      `  ${cat('●')} ${tebal(bersihkan(`${x.nama} ${x.versi}`).padEnd(lebar))}  ${x.celah.length} celah, ${cat(bahaya)}${x.target ? `  → ${hijau(x.target)}` : ''}`,
      x.dari?.length && `    ${redup(bersihkan(x.dari[0]) + (x.dari.length > 1 ? ` dan ${x.dari.length - 1} file lain` : ''))}`
    ].filter(Boolean).join('\n')
  }
  const bagian = (nama, list) => list.length > 0 && `${nama}\n${list.slice(0, MAKS).map(satu).join('\n')}${list.length > MAKS ? `\n  ${redup(`... dan ${list.length - MAKS} lagi`)}` : ''}`
  const serang = [...kena, ...mungkin].filter((x) => x.attack || x.berbahaya).length
  const ragu = [...riset.map((x) => `${x.nama} ${x.versi}`), ...tanpaVersi.map((t) => `${t} (versinya tidak ketemu)`), ...gagal]

  return [
    `${tebal('SigapCVE')}  ${bersihkan(judul)}\n${redup(`${semua.length} library dan teknologi diperiksa`)}`,
    serang > 0 && merah(`${serang} sudah dipakai menyerang. Kerjakan ini dulu.`),
    bagian(merah(`Masih ada celah: ${kena.length}`), kena),
    bagian(kuning(`Mungkin kena, versi pastinya belum diketahui: ${mungkin.length}`), mungkin),
    ragu.length > 0 && `${kuning(`Belum bisa dipastikan: ${ragu.length}`)}\n${ragu.slice(0, MAKS).map((r) => `  ${bersihkan(r)}`).join('\n')}`,
    hijau(`Tidak ada celah tercatat: ${bersih.length}`),
    [...new Set([...catatan, ...warnings])].map((c) => redup(`Catatan: ${bersihkan(c)}`)).join('\n'),
    redup('Nomor CVE dan perintah perbaikannya: tambahkan --detail. Sumber: OSV.dev, NVD, CISA KEV, FIRST EPSS.')
  ].filter(Boolean).join('\n\n')
}
