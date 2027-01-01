// Jawaban semua alamat /api. Dipakai server lokal (server/index.js) dan Vercel (api/index.js).
import { cleanTerm } from './lib.js'
import { bersihkan, periksaProyek } from './proyek.js'
import { latest, search } from './sources.js'
import { riwayatVersi } from './riwayat.js'
import { tech } from '../src/tech.js'

export const MAX_BODY = 512 * 1024

// simpan: berapa detik hasilnya boleh dipakai ulang untuk pengunjung lain. Hasil yang tidak lengkap hanya sebentar.
const ok = (isi, detik) => ({ status: 200, isi, simpan: isi.warnings?.length ? 60 : detik })
const gagal = (status, error) => ({ status, isi: { error }, simpan: 0 })

const ALAMAT = {
  async cves(cari) {
    const term = cleanTerm(cari.get('q'))
    if (!term) return gagal(400, 'Nama stack harus 2-40 karakter (huruf, angka, spasi, . + # _ -)')
    try {
      return ok(await search(term), 1800)
    } catch (err) {
      console.error(err.message)
      return gagal(502, err.message.includes('429') ? 'NVD sedang membatasi permintaan. Tunggu sekitar 30 detik, lalu coba lagi.' : 'NVD tidak bisa dihubungi. Coba lagi sebentar.')
    }
  },
  async versi(cari) {
    const term = cleanTerm(cari.get('q'))
    try {
      const hasil = term && await riwayatVersi(term, cari.get('versi'), tech(term).label)
      return hasil ? ok(hasil, 1800) : gagal(400, 'Teknologi atau nomor versinya tidak bisa diperiksa.')
    } catch (err) {
      console.error(err.message)
      return gagal(502, 'OSV.dev tidak bisa dihubungi. Coba lagi sebentar.')
    }
  },
  async diserang() {
    const isi = await latest().catch((err) => { console.error(err.message); return [] })
    return ok(isi, isi.length ? 1800 : 0)
  },
  async proyek(cari, bacaIsi) {
    let proyek = null
    try { proyek = bacaIsi ? bersihkan(await bacaIsi()) : null } catch { /* bentuknya tidak dikenali */ }
    if (!proyek) return gagal(400, 'Daftar library tidak bisa dibaca.')
    try {
      return ok(await periksaProyek(proyek), 0)
    } catch (err) {
      console.error(err.message)
      return gagal(502, 'OSV.dev tidak bisa dihubungi. Coba lagi sebentar.')
    }
  }
}

// bacaIsi hanya diisi untuk permintaan POST.
export const jawab = (nama, cari, bacaIsi) => Object.hasOwn(ALAMAT, nama) ? ALAMAT[nama](cari, bacaIsi) : gagal(404, 'Tidak ditemukan')
export function bacaJson(teks) {
  if (teks.length > MAX_BODY) return null
  try { return JSON.parse(teks) } catch { return null }
}
