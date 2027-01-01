import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { bacaJson, jawab, MAX_BODY } from './api.js'
import { latest } from './sources.js'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.pdf': 'application/pdf' }
const PORT = Number(process.env.PORT) || 3000
const HOST = process.env.HOST || '127.0.0.1'

function json(res, status, body) {
  const zip = /\bgzip\b/.test(res.req.headers['accept-encoding'] ?? '')
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...(zip && { 'Content-Encoding': 'gzip' }) })
  res.end(zip ? gzipSync(JSON.stringify(body)) : JSON.stringify(body))
}

async function readJson(req) {
  let text = ''
  for await (const part of req) {
    text += part
    if (text.length > MAX_BODY) return null
  }
  return bacaJson(text)
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')

  if (url.pathname.startsWith('/api/')) {
    const { status, isi } = await jawab(url.pathname.slice(5), url.searchParams, req.method === 'POST' ? () => readJson(req) : undefined)
    return json(res, status, isi)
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
})
