// Penghitung kunjungan. Yang disimpan hanya jumlah per hari, tanpa alamat IP atau data pengunjung.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { lokal } from '../src/share.js'

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|node/i
const MAKS_PER_MENIT = 60 // supaya angkanya tidak bisa dinaikkan dengan cepat oleh skrip

// Browser mengirimnya sekali sehari. Komputer sendiri, bot, dan permintaan dari situs lain tidak dihitung.
export function layak(headers) {
  const asal = headers['sec-fetch-site']
  return !lokal(headers.host ?? 'localhost') && Boolean(headers['user-agent']) && !BOT.test(headers['user-agent']) && (!asal || asal === 'same-origin')
}
export const hariWib = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })
const jumlah = (hari) => Object.values(hari).reduce((a, b) => a + b, 0)

export function penghitung(file) {
  let muat = null
  let antrean = Promise.resolve()
  let menit = { ke: 0, n: 0 }
  // File yang rusak tidak ditimpa: lebih baik berhenti menghitung daripada menghapus angka lama.
  const baca = () => muat ??= readFile(file, 'utf8').then((isi) => {
    const { hari } = JSON.parse(isi)
    if (!hari || !Object.values(hari).every(Number.isInteger)) throw new Error('isi file kunjungan tidak dikenali')
    return hari
  }, (err) => { if (err.code === 'ENOENT') return {}; throw err }).catch((err) => { muat = null; throw err })

  return {
    total: async () => jumlah(await baca()),
    async tambah(now = Date.now()) {
      const hari = await baca()
      const ke = Math.floor(now / 60_000)
      if (menit.ke !== ke) menit = { ke, n: 0 }
      if (++menit.n > MAKS_PER_MENIT) return jumlah(hari)
      const tanggal = hariWib(now)
      hari[tanggal] = (hari[tanggal] ?? 0) + 1
      const total = jumlah(hari)
      // Ditulis ke file sementara dulu, supaya tidak rusak kalau server mati di tengah jalan.
      antrean = antrean.catch(() => {}).then(async () => {
        await mkdir(new URL('./', file), { recursive: true })
        const sementara = new URL(`${file.href}.baru`)
        await writeFile(sementara, JSON.stringify({ hari }))
        await rename(sementara, file)
      })
      await antrean
      return total
    }
  }
}
