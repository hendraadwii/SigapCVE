// Pengambilan data dari NVD, CISA KEV, dan EPSS, dengan cache di memori.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { attackedIn, enrich, latestAttacked, markRelevance, parseCve } from './lib.js'
import { CATALOG, tech } from '../src/tech.js'

const NVD = 'https://services.nvd.nist.gov/rest/json/cves/2.0'
const KEV = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
// Salinan resmi dari CISA (CC0), untuk jaringan yang ditolak cisa.gov.
const KEV_MIRROR = 'https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json'
const EPSS = 'https://api.first.org/data/v1/epss'
const DAYS = 90
const PAGE = 500
const FORMAT = 4 // naikkan kalau bentuk data berubah, supaya simpanan lama diabaikan
const MAX_ABOUT = 300
const MAX_MENTION = 50
const HOUR = 3600_000
const WINDOW = 31_000

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

// Nama yang dikenal orang, untuk pesan kesalahan. Terminal mengganti kabar() supaya pesannya tidak merusak tampilan.
const SUMBER = { 'services.nvd.nist.gov': 'NVD', 'api.osv.dev': 'OSV.dev', 'api.first.org': 'FIRST EPSS', 'www.cisa.gov': 'CISA KEV', 'raw.githubusercontent.com': 'CISA KEV' }
export const catat = { kabar: (teks) => console.warn(teks) }

// Sumber data kadang memutus koneksi atau membatasi permintaan, jadi coba lagi dua kali sebelum menyerah.
export async function getJson(url, { headers = {}, body, tries = 3 } = {}) {
  const { host } = new URL(url)
  const sumber = SUMBER[host] ?? host
  for (let attempt = 0; ; attempt++) {
    let problem
    let wait = 2000 * 3 ** attempt
    try {
      const res = await fetch(url, { ...(body && { method: 'POST', body: JSON.stringify(body) }), headers, signal: AbortSignal.timeout(30_000) })
      if (res.ok) return await res.json()
      problem = `HTTP ${res.status}`
      if (res.status === 429 || res.status === 403) wait = WINDOW // tunggu sampai jatahnya pulih
      else if (res.status < 500) attempt = tries - 1
    } catch (err) {
      problem = err.cause?.code ?? err.message
    }
    if (attempt >= tries - 1) throw new Error(`${sumber} sedang tidak bisa diakses (${problem})`)
    catat.kabar(`${sumber} sedang tidak bisa diakses (${problem}), dicoba lagi dalam ${wait / 1000} detik`)
    await pause(wait)
  }
}

// NVD membatasi 5 request per 30 detik tanpa API key (50 dengan key).
// Lima yang pertama langsung jalan, sisanya menunggu giliran.
const sent = []
let queue = Promise.resolve()
function nvd(params) {
  const key = process.env.NVD_API_KEY
  const limit = key ? 50 : 5
  const turn = queue.then(async () => {
    if (sent.length >= limit) {
      const wait = sent.shift() + WINDOW - Date.now()
      if (wait > 0) await pause(wait)
    }
    sent.push(Date.now())
  })
  queue = turn
  return turn.then(() => getJson(`${NVD}?${params}`, { headers: key ? { apiKey: key } : {} }))
}

let kevCache = { at: 0, map: new Map() }
let kevJob = null
export async function kevMap() {
  if (Date.now() - kevCache.at < 6 * HOUR) return kevCache.map
  kevJob ??= getJson(KEV, { tries: 1 }).catch(() => getJson(KEV_MIRROR)).then((data) => {
    kevCache = {
      at: Date.now(),
      map: new Map(data.vulnerabilities.map((v) => [v.cveID, { dateAdded: v.dateAdded, action: v.requiredAction, nama: `${v.vendorProject} ${v.product}` }]))
    }
  }).finally(() => { kevJob = null })
  try {
    await kevJob
  } catch (err) {
    if (!kevCache.map.size) throw err // data lama masih lebih baik daripada tidak ada
  }
  return kevCache.map
}

// Celah yang mulai dipakai menyerang dalam 90 hari terakhir, termasuk celah lama.
async function recentAttacks() {
  const since = new Date(Date.now() - DAYS * 24 * HOUR).toISOString()
  return [...await kevMap()].map(([id, v]) => ({ id, ...v })).filter((v) => v.dateAdded >= since.slice(0, 10))
}
export const latest = async () => latestAttacked(await recentAttacks(), CATALOG, 4)

export async function epssMap(ids) {
  const parts = []
  for (let i = 0; i < ids.length; i += 100) parts.push(ids.slice(i, i + 100))
  const pages = await Promise.all(parts.map((p) => getJson(`${EPSS}?cve=${p.join(',')}`)))
  return new Map(pages.flatMap((page) => page.data).map((d) => [d.cve, Number(d.epss)]))
}

async function load(term, lastTotal = 0) {
  const end = new Date()
  const params = new URLSearchParams({
    keywordSearch: term,
    pubStartDate: new Date(end - DAYS * 24 * HOUR).toISOString(),
    pubEndDate: end.toISOString(),
    resultsPerPage: String(PAGE)
  })
  if (term.includes(' ')) params.append('keywordExactMatch', '')

  // NVD mengurutkan dari yang terlama, jadi yang dibutuhkan adalah halaman terakhir.
  // Jumlah dari pengambilan sebelumnya dipakai untuk langsung menuju ke sana dan menghemat satu permintaan.
  let start = Math.max(0, lastTotal - PAGE + 100)
  if (start) params.set('startIndex', String(start))
  let data = await nvd(params)
  if (data.totalResults > start + PAGE || (start && !data.vulnerabilities.length)) {
    start = Math.max(0, data.totalResults - PAGE)
    params.set('startIndex', String(start))
    data = await nvd(params)
  }
  const scanned = data.vulnerabilities.map(parseCve).sort((a, b) => b.published.localeCompare(a.published))
  // Yang tentang teknologinya sendiri didahulukan; yang hanya menyebut namanya cukup beberapa.
  const marked = markRelevance(scanned.map((c) => ({ ...c, exploited: null })), tech(term))
  const about = marked.filter((c) => c.about)
  const cves = [...about.slice(0, MAX_ABOUT), ...marked.filter((c) => !c.about).slice(0, MAX_MENTION)]

  // Celah yang terbit sebelum 90 hari terakhir tapi baru sekarang dipakai menyerang tetap harus terlihat.
  const attacks = new Set(attackedIn(await recentAttacks().catch(() => []), term).map((v) => v.id))
  const missing = () => [...attacks].filter((id) => !cves.some((c) => c.id === id))
  const add = async (query) => {
    const more = await nvd(new URLSearchParams(query)).catch((err) => { catat.kabar(err.message); return { vulnerabilities: [] } })
    const wanted = missing()
    cves.push(...more.vulnerabilities.map(parseCve).filter((c) => wanted.includes(c.id)))
  }
  if (missing().length) await add({ keywordSearch: term, hasKev: '', ...(term.includes(' ') && { keywordExactMatch: '' }) })
  // Sebagian keterangan NVD tidak menyebut nama vendornya, jadi sisanya diambil lewat nomor CVE.
  await Promise.all(missing().slice(0, 2).map((cveId) => add({ cveId })))
  for (const c of cves) if (attacks.has(c.id)) c.about = true

  // Sejak kapan datanya lengkap, kalau tidak mencakup 90 hari penuh.
  const oldest = about.length > MAX_ABOUT ? about[MAX_ABOUT - 1] : scanned.length < data.totalResults ? scanned.at(-1) : null

  const warnings = []
  const optional = (promise, name) => promise.catch(() => { warnings.push(`${name} sedang tidak bisa diakses`); return new Map() })
  const [kev, epss] = await Promise.all([
    optional(kevMap(), 'Data eksploitasi (CISA KEV)'),
    optional(epssMap(cves.map((c) => c.id)), 'Data EPSS')
  ])

  return {
    term,
    days: DAYS,
    total: data.totalResults,
    scanned: scanned.length,
    about: about.length,
    since: oldest?.published ?? null,
    updatedAt: new Date().toISOString(),
    warnings,
    items: enrich(cves, kev, epss).map((c) => ({ ...c, attack: Boolean(c.exploited) && c.about }))
  }
}

// Hasil disimpan di memori dan di disk, supaya pengecekan ulang tidak menghabiskan jatah NVD.
const FRESH = 2 * HOUR
const FRESH_PARTIAL = HOUR / 12 // ada sumber yang gagal, jadi segera dicoba lagi
const MAX_CACHE = 200
// Di Vercel hanya folder sementara yang bisa ditulis, dan pekerjaan setelah jawaban dikirim tidak dijamin selesai.
const VERCEL = Boolean(process.env.VERCEL)
const DIR = VERCEL ? pathToFileURL(`${tmpdir()}/sigapcve/`) : new URL('../data/cache/', import.meta.url)
const file = (term) => new URL(`${encodeURIComponent(term)}.json`, DIR)
const cache = new Map()
const running = new Map()

async function stored(term) {
  if (cache.has(term)) return cache.get(term)
  try {
    const data = JSON.parse(await readFile(file(term), 'utf8'))
    return data.format === FORMAT ? data : null
  } catch {
    return null
  }
}

function refresh(term, old) {
  if (running.has(term)) return running.get(term)
  const job = load(term, old?.total).then(async (result) => {
    const data = { ...result, format: FORMAT }
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value)
    cache.set(term, data)
    await mkdir(DIR, { recursive: true }).then(() => writeFile(file(term), JSON.stringify(data))).catch((err) => console.warn(`Hasil tidak tersimpan di disk: ${err.message}`))
    return data
  }).finally(() => running.delete(term))
  running.set(term, job)
  return job
}

export async function search(term) {
  const old = await stored(term)
  if (!old) return refresh(term)
  const age = Date.now() - Date.parse(old.updatedAt)
  // Ada serangan yang tercatat setelah data ini disimpan: ambil ulang, jangan kirim yang lama.
  if (kevCache.at > Date.parse(old.updatedAt)) {
    const attacks = attackedIn(await recentAttacks().catch(() => []), term)
    if (attacks.some((v) => !old.items.some((c) => c.id === v.id && c.attack))) return refresh(term, old).catch(() => old)
  }
  if (age < (old.warnings.length ? FRESH_PARTIAL : FRESH)) return old
  // Data yang belum terlalu lama langsung dikirim sambil diperbarui di belakang layar.
  const update = refresh(term, old)
  if (age < 24 * HOUR && !VERCEL) {
    update.catch((err) => console.error(`Penyegaran "${term}" gagal: ${err.message}`))
    return old
  }
  return update.catch((err) => {
    console.error(err.message)
    return { ...old, warnings: [...old.warnings, 'NVD sedang tidak bisa diakses, ini data terakhir yang tersimpan'] }
  })
}
