// Peringatan Telegram untuk CVE baru pada stack di WATCHLIST. Aktif hanya kalau .env diisi.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { cleanTerm } from './lib.js'
import { search } from './sources.js'

const SEEN = new URL('../data/seen.json', import.meta.url)
const MAX_PER_RUN = 10

async function send(text) {
  const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text }),
    signal: AbortSignal.timeout(15_000)
  })
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`)
}

async function check(terms) {
  let seen = {}
  try { seen = JSON.parse(await readFile(SEEN, 'utf8')) } catch {}
  for (const term of terms) {
    try {
      const items = (await search(term)).items.filter((c) => c.about)
      const known = seen[term]
      // Pemeriksaan pertama hanya mencatat, supaya tidak membanjiri chat dengan CVE lama.
      const fresh = known ? items.filter((c) => !known.includes(c.id)).slice(0, MAX_PER_RUN) : []
      for (const c of fresh) {
        await send(`[${term}] ${c.judul}\n${c.id}, ${c.severity.toLowerCase()}${c.score === null ? '' : ` ${c.score}`}\n${c.arti}\n${c.advice}\nhttps://nvd.nist.gov/vuln/detail/${c.id}`)
      }
      const sent = known ? fresh.map((c) => c.id) : items.map((c) => c.id)
      seen[term] = [...(known ?? []), ...sent].slice(-1000)
    } catch (err) {
      console.error(`Peringatan "${term}" gagal: ${err.message}`)
    }
  }
  await mkdir(new URL('../data/', import.meta.url), { recursive: true })
  await writeFile(SEEN, JSON.stringify(seen))
}

export function startAlerts() {
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, WATCHLIST } = process.env
  const terms = (WATCHLIST ?? '').split(',').map(cleanTerm).filter(Boolean)
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID || !terms.length) return false
  let running = false
  const run = async () => {
    if (running) return
    running = true
    try { await check(terms) } catch (err) { console.error(err.message) } finally { running = false }
  }
  run()
  setInterval(run, 3600_000)
  return true
}
