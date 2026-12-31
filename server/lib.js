// Fungsi murni (tanpa jaringan) supaya mudah diuji.
import { ringkas } from './ringkas.js'

function tingkat(score) {
  if (score === null) return 'Belum dinilai'
  if (score >= 9) return 'Kritis'
  if (score >= 7) return 'Tinggi'
  if (score >= 4) return 'Sedang'
  return 'Rendah'
}

export function cleanTerm(raw) {
  const term = String(raw ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
  return /^[a-z0-9][a-z0-9 .+#_-]{1,39}$/.test(term) ? term : null
}

export function parseCve(item) {
  const cve = item.cve
  const metrics = cve.metrics ?? {}
  const metric = (metrics.cvssMetricV40 ?? metrics.cvssMetricV31 ?? metrics.cvssMetricV30 ?? metrics.cvssMetricV2)?.[0]
  const score = metric?.cvssData?.baseScore ?? null
  return {
    id: cve.id,
    published: cve.published,
    score,
    severity: tingkat(score),
    ...ringkas(cve, metric?.cvssData?.vectorString)
  }
}

// Prioritas: yang sudah dieksploitasi dulu, lalu peluang eksploitasi (EPSS), lalu skor CVSS.
export function enrich(cves, kev, epss) {
  return cves
    .map((c) => {
      const exploited = kev.get(c.id) ?? null
      const item = { ...c, exploited, epss: epss.get(c.id) ?? null }
      item.advice = advice(item)
      return item
    })
    .sort((a, b) =>
      Boolean(b.exploited) - Boolean(a.exploited) ||
      (b.epss ?? 0) - (a.epss ?? 0) ||
      (b.score ?? 0) - (a.score ?? 0) ||
      b.published.localeCompare(a.published))
}

export function advice({ exploited, score }) {
  if (exploited) return 'Sudah dipakai menyerang. Cek versi Anda sekarang, pasang patch, atau tutup akses dari internet.'
  if (score === null) return 'Belum dinilai. Cek halaman detail dan pantau lagi.'
  if (score >= 9) return 'Kritis. Jadwalkan patch secepatnya dan batasi akses ke layanan ini.'
  if (score >= 7) return 'Tinggi. Pasang patch pada jadwal perawatan terdekat.'
  return 'Perbarui saat perawatan rutin.'
}

const words = (s) => ` ${String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `

// Celah di CISA KEV milik satu teknologi, dicocokkan per kata supaya "vue" tidak mengenai "revue".
export const attackedIn = (list, term) => list.filter((v) => words(v.nama).includes(words(term)))

// Teknologi di katalog yang paling baru dipakai menyerang, masing-masing sekali.
export function latestAttacked(list, catalog, max) {
  return catalog
    .map(({ term }) => ({ term, date: attackedIn(list, term).map((v) => v.dateAdded).sort().at(-1) }))
    .filter((t) => t.date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, max)
}

const plain = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')

// Pencarian NVD berbasis kata kunci, jadi sebagian CVE hanya menyebut nama teknologinya.
// about: produk yang terdampak memang teknologi itu. attack: sekaligus sudah dipakai menyerang.
export function markRelevance(items, { term, label }) {
  const keys = [term, label, term.split(' ')[0]].map(plain).filter((k, i) => i === 0 || k.length > 3)
  const hits = items.map((c) => c.produk.some((p) => keys.some((k) => plain(p.nama).includes(k))))
  // Kalau tidak satu pun cocok, namanya mungkin ditulis lain di NVD: jangan menyaring apa pun.
  const unknown = !hits.includes(true)
  return items.map((c, i) => ({ ...c, about: unknown || hits[i], attack: Boolean(c.exploited) && (unknown || hits[i]) }))
}
