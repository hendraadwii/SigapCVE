// Penilaian satu versi, dipakai bersama oleh halaman hasil, "Yang saya pakai", dan terminal supaya jawabannya selalu sama.
import { shortDate, time } from './cve.js'
import { urgency } from './prompt.js'
import { batasVersi, gabungRiwayat, produkSama, riwayat } from './riwayat.js'
import { tech } from './tech.js'
import { cekVersi, daftarProduk, periksa } from './versi.js'

export const tentang = (data) => (data?.items ?? []).filter((c) => c.about)

// Pilihan produk. Teknologi yang punya riwayat lengkap ditulis sekali dengan nama umumnya.
export function pilihan(term, data) {
  const c = daftarProduk(tentang(data), tech(term))
  if (!riwayat(term)) return c
  const { label } = tech(term), sama = produkSama(term, label)
  return { utama: [label, ...c.utama.filter((n) => !sama(n))], lain: c.lain.filter((n) => !sama(n)) }
}

// Teknologi utamanya diperiksa ke seluruh riwayat di server. Produk lain hanya ke celah 90 hari terakhir.
export const pakaiRiwayat = (term, produk, versi) => Boolean(term && riwayat(term) && produk === tech(term).label && batasVersi(versi))

// Celah 90 hari terakhir di teknologi utamanya, walau NVD menulis namanya berbeda-beda.
// Namanya harus sama persis: "PostgreSQL psqlODBC" dan "Jenkins Git Plugin" punya nomor versi sendiri.
function periksaUtama(term, items, versi) {
  const sama = produkSama(term, tech(term).label)
  return items.flatMap((c) => {
    const punya = c.rentang.filter(([n]) => sama(n)).flatMap(([, data]) => data)
    return punya.length ? [{ ...c, hasil: cekVersi(punya, versi) }] : []
  })
}

// data: jawaban /api/cves. lama: jawaban /api/versi, hanya untuk yang riwayatnya lengkap.
export function nilaiVersi({ term, produk, versi, data, lama }) {
  const penuh = pakaiRiwayat(term, produk, versi)
  const error = penuh ? lama.error : data.error
  if (error) return { error, penuh, celah: [], kena: 0, cek: 0, text: 'Belum bisa diperiksa', note: error }

  const items = tentang(data)
  const semua = penuh ? gabungRiwayat(lama, periksaUtama(term, items, versi)) : periksa(items, produk, versi)
  const celah = semua.filter((c) => c.hasil !== 'aman').sort(urgency)
  const kena = celah.filter((c) => c.hasil === 'kena').length
  const cek = celah.length - kena
  const danger = celah.some((c) => c.hasil === 'kena' && c.attack)
  const target = (penuh && lama.target) || null
  // Versi yang disarankan OSV.dev bisa masih kena celah terbaru dari NVD.
  const targetKena = Boolean(target && (lama.sisa || periksaUtama(term, items, target).some((c) => c.hasil === 'kena')))
  const kurang = [...new Set([...(data.warnings ?? []), ...(penuh ? lama.warnings : [])]), data.error && 'Celah terbaru dari NVD belum ikut diperiksa'].filter(Boolean)
  const note = [
    danger && 'Ada yang sudah dipakai menyerang',
    target && `Perbarui ke ${target}${targetKena ? ', walau versi itu pun masih punya celah' : ''}`,
    kena > 0 && cek > 0 && `${cek} lagi perlu dicek manual`,
    penuh ? `Diperiksa ke seluruh riwayat celah ${produk}` : `Dari ${semua.length} celah ${produk} ${data.since ? `sejak ${shortDate(time(data.since))}` : 'dalam 90 hari terakhir'}. Yang lebih lama belum diperiksa`,
    ...kurang
  ].filter(Boolean).join('. ')
  const text = kena ? `${kena} celah mengenai versi Anda`
    : cek ? `${cek} celah perlu dicek manual`
      : penuh ? 'Tidak ada celah tercatat untuk versi Anda' : 'Tidak ada celah baru untuk versi Anda'
  return { penuh, celah, kena, cek, danger, target, targetKena, kurang, text, note: !kena && cek ? `Datanya tidak cukup untuk memastikan. ${note}` : note }
}
