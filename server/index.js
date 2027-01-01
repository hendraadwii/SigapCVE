import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { layak, penghitung } from './kunjungan.js'
import { cleanTerm } from './lib.js'
import { bersihkan, periksaProyek } from './proyek.js'
import { latest, search } from './sources.js'
import { riwayatVersi } from './riwayat.js'
import { startAlerts } from './telegram.js'
import { tech } from '../src/tech.js'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.pdf': 'application/pdf' }
const PORT = Number(process.env.PORT) || 3000
const HOST = process.env.HOST || '127.0.0.1'

function json(res, status, body) {
  const zip = /\bgzip\b/.test(res.req.headers['accept-encoding'] ?? '')
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...(zip && { 'Content-Encoding': 'gzip' }) })
  res.end(zip ? gzipSync(JSON.stringify(body)) : JSON.stringify(body))
}

const kunjungan = penghitung(new URL('../data/kunjungan.json', import.meta.url))

const MAX_BODY = 512 * 1024
async function readJson(req) {
  let text = ''
  for await (const part of req) {
    text += part
    if (text.length > MAX_BODY) return null
  }
  try { return JSON.parse(text) } catch { return null }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')

  if (url.pathname === '/api/cves') {
    const term = cleanTerm(url.searchParams.get('q'))
    if (!term) return json(res, 400, { error: 'Nama stack harus 2-40 karakter (huruf, angka, spasi, . + # _ -)' })
    try {
      return json(res, 200, await search(term))
    } catch (err) {
      console.error(err.message)
      return json(res, 502, { error: err.message.includes('429') ? 'NVD sedang membatasi permintaan. Tunggu sekitar 30 detik, lalu coba lagi.' : 'NVD tidak bisa dihubungi. Coba lagi sebentar.' })
    }
  }

  if (url.pathname === '/api/versi') {
    const term = cleanTerm(url.searchParams.get('q'))
    try {
      const hasil = term && await riwayatVersi(term, url.searchParams.get('versi'), tech(term).label)
      return hasil ? json(res, 200, hasil) : json(res, 400, { error: 'Teknologi atau nomor versinya tidak bisa diperiksa.' })
    } catch (err) {
      console.error(err.message)
      return json(res, 502, { error: 'OSV.dev tidak bisa dihubungi. Coba lagi sebentar.' })
    }
  }

  if (url.pathname === '/api/kunjungan') {
    try {
      return json(res, 200, { total: await (req.method === 'POST' && layak(req.headers) ? kunjungan.tambah() : kunjungan.total()) })
    } catch (err) {
      console.error(`Penghitung kunjungan: ${err.message}`)
      return json(res, 503, { error: 'Jumlah kunjungan sedang tidak tersedia.' })
    }
  }

  if (url.pathname === '/api/diserang') {
    return json(res, 200, await latest().catch((err) => { console.error(err.message); return [] }))
  }

  if (url.pathname === '/api/proyek') {
    const proyek = req.method === 'POST' ? bersihkan(await readJson(req)) : null
    if (!proyek) return json(res, 400, { error: 'Daftar library tidak bisa dibaca.' })
    try {
      return json(res, 200, await periksaProyek(proyek))
    } catch (err) {
      console.error(err.message)
      return json(res, 502, { error: 'OSV.dev tidak bisa dihubungi. Coba lagi sebentar.' })
    }
  }

  // File statis hasil build Vue
  const file = resolve(DIST, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
  if (!file.startsWith(DIST + sep)) return json(res, 404, { error: 'Tidak ditemukan' })
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    json(res, 404, { error: 'Tidak ditemukan' })
  }
}).listen(PORT, HOST, () => {
  latest().catch(() => {}) // disiapkan lebih dulu supaya halaman awal langsung terisi
  console.log(`SigapCVE jalan di http://${HOST}:${PORT}`)
  console.log(startAlerts() ? 'Peringatan Telegram aktif' : 'Peringatan Telegram mati (.env belum diisi)')
})
