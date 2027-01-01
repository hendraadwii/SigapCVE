// Daftar "Yang saya pakai". Disimpan di browser ini saja, tidak dikirim ke server.
import { ref } from 'vue'
import { baca } from './versi.js'

const KEY = 'sigapcve.saya'
export const MAKS = 30
const teks = (x, n) => typeof x === 'string' && x.trim().length > 0 && x.length <= n

// tahu: nomor celah yang sudah pernah dilihat. null berarti belum pernah diperiksa.
export function bersihkan(list) {
  const ada = new Set()
  return (Array.isArray(list) ? list : []).filter((x) => x && teks(x.term, 40) && teks(x.produk, 120) && teks(x.versi, 30) && baca(x.versi))
    .map(({ term, produk, versi, tahu }) => ({ term, produk, versi, tahu: Array.isArray(tahu) ? tahu.filter((t) => typeof t === 'string') : null }))
    .filter((x) => !ada.has(kunci(x)) && ada.add(kunci(x))).slice(0, MAKS)
}
export const kunci = (x) => [x.term, x.produk, x.versi].join('|')

function muat() {
  try { return bersihkan(JSON.parse(localStorage.getItem(KEY))) } catch { return [] }
}
export const saya = ref(typeof localStorage === 'undefined' ? [] : muat())
globalThis.addEventListener?.('storage', (e) => { if (e.key === KEY) saya.value = muat() }) // berubah di tab lain

function ganti(list) {
  saya.value = bersihkan(list)
  try { localStorage.setItem(KEY, JSON.stringify(saya.value)) } catch { /* penyimpanan browser dimatikan atau penuh */ }
}
export const cari = (x) => saya.value.find((y) => kunci(y) === kunci(x))
export const simpan = (...x) => ganti([...saya.value, ...x])
export const kosongkan = () => ganti([])

// Daftar di dalam tautan ditaruh setelah tanda #, bagian yang tidak pernah dikirim browser ke server.
export const keTautan = (list) => `#${new URLSearchParams(list.map((x) => ['x', [x.term, x.versi, x.produk].join('|')]))}`
export const dariTautan = (hash) => bersihkan(new URLSearchParams(hash.replace(/^#/, '')).getAll('x').map((x) => {
  const [term, versi, ...produk] = x.split('|')
  return { term, versi, produk: produk.join('|') }
}))

export const CONTOH = [['nginx', 'nginx', '1.18.0'], ['php', 'PHP', '8.1.0'], ['mikrotik', 'MikroTik RouterOS', '7.20.0'], ['laravel', 'Laravel', '12.74.0']]
  .map(([term, produk, versi]) => ({ term, produk, versi, tahu: null }))
export const hapus = (x) => ganti(saya.value.filter((y) => kunci(y) !== kunci(x)))
export const gantiVersi = (x, versi) => ganti(saya.value.map((y) => kunci(y) === kunci(x) ? { ...y, versi, tahu: null } : y))
// Celah yang sudah dilihat tidak lagi ditandai baru.
export function tandai(x, ids) {
  const lama = cari(x)
  if (lama && (!lama.tahu || lama.tahu.length !== ids.length || ids.some((id) => !lama.tahu.includes(id)))) ganti(saya.value.map((y) => y === lama ? { ...y, tahu: ids } : y))
}
export const baru = (x, celah) => x.tahu ? celah.filter((c) => !x.tahu.includes(c.id)).length : 0
