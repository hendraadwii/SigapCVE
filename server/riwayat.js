// Seluruh riwayat celah untuk satu versi teknologi, dengan bentuk yang sama seperti CVE di halaman hasil.
import { batasVersi, riwayat } from '../src/riwayat.js'
import { cari, periksaProyek } from './proyek.js'

const UMUR = 2 * 3600_000
const MAKS = 300
const simpanan = new Map()

// BIT-nginx-2021-23017 adalah CVE-2021-23017.
const keCve = (id) => id.replace(/^BIT-.+-(\d{4}-\d+)$/, 'CVE-$1')

// pendek: hasil untuk versi terendah dan tertinggi yang mungkin dimaksud. Yang hanya ada di salah satunya belum pasti.
export function susunRiwayat(library, nama, eko) {
  const [rendah, tinggi = rendah] = library
  const semua = new Map([...(rendah?.celah ?? []), ...(tinggi?.celah ?? [])].map((c) => [c.id, c]))
  const di = (l, id) => Boolean(l?.celah.some((c) => c.id === id))
  return [...semua.values()].map(({ perbaikan, ...c }) => {
    // Tanggal di data Bitnami adalah tanggal masuk ke OSV, bukan tanggal terbit, jadi cukup tahunnya dari nomor CVE.
    const tahun = eko === 'Bitnami' ? /^CVE-(\d{4})-/.exec(c.id)?.[1] : null
    return {
      ...c, about: true, exploited: c.attack, produk: [{ nama, versi: '', perbaikan: perbaikan ? [perbaikan] : [] }], rentang: [], produkLain: 0,
      ...(tahun && { tahun, published: `${tahun}-01-01T00:00:00Z` }), hasil: di(rendah, c.id) && di(tinggi, c.id) ? 'kena' : 'cek'
    }
  })
}

export async function riwayatVersi(term, versi, label) {
  const [eko, nama] = riwayat(term) ?? []
  const batas = nama && batasVersi(versi)
  if (!batas) return null
  const kunci = `${term}@${batas[0]}@${batas.length}`
  const lama = simpanan.get(kunci)
  if (lama && Date.now() - lama.at < UMUR) return lama.isi
  const [hasil, [ids]] = await Promise.all([periksaProyek({ eko, paket: batas.map((v) => ({ nama, versi: v })) }), cari([{ nama }], eko)])
  const library = batas.map((v) => hasil.library.find((l) => l.versi === v) ?? { celah: [] })
  const isi = {
    items: susunRiwayat(library, label, eko), diketahui: [...new Set(ids.map(keCve))],
    target: library[0].target ?? null, sisa: Boolean(library[0].sisa), warnings: hasil.warnings
  }
  // Hasil yang tidak lengkap tidak disimpan, supaya pengecekan berikutnya mencoba lagi.
  if (!hasil.warnings.length) {
    if (simpanan.size >= MAKS) simpanan.delete(simpanan.keys().next().value)
    simpanan.set(kunci, { at: Date.now(), isi })
  }
  return isi
}
