// Mengolah data OSV.dev menjadi celah per library. Fungsi murni, tanpa jaringan.
import { banding } from '../src/versi.js'
import { jelaskan } from './ringkas.js'

// CVSS 3 didahulukan. Kadang isinya "tanpa dampak sama sekali" (skor 0) padahal vektor lainnya menyebut dampak, jadi dilewati.
export function pilihVektor(severity = []) {
  const isi = severity.filter((s) => skorCvss3(s.score) !== 0)
  return (isi.find((s) => s.type === 'CVSS_V3') ?? isi[0])?.score
}

// Skor dasar CVSS 3.x dihitung dari vektornya, sesuai rumus di spesifikasi FIRST.
export function skorCvss3(vektor) {
  if (!/^CVSS:3\.[01]\//.test(vektor ?? '')) return null
  const v = Object.fromEntries(vektor.split('/').slice(1).map((x) => x.split(':')))
  const luas = v.S === 'C'
  const av = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }[v.AV], ac = { L: 0.77, H: 0.44 }[v.AC], ui = { N: 0.85, R: 0.62 }[v.UI]
  const pr = { N: 0.85, L: luas ? 0.68 : 0.62, H: luas ? 0.5 : 0.27 }[v.PR]
  const [c, i, a] = [v.C, v.I, v.A].map((x) => ({ H: 0.56, L: 0.22, N: 0 })[x])
  const iss = 1 - (1 - c) * (1 - i) * (1 - a)
  const dampak = luas ? 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02) ** 15 : 6.42 * iss
  const skor = dampak <= 0 ? 0 : Math.min(10, (luas ? 1.08 : 1) * (dampak + 8.22 * av * ac * pr * ui))
  if (Number.isNaN(skor)) return null
  const bulat = Math.round(skor * 100_000)
  return bulat % 10_000 === 0 ? bulat / 100_000 : (Math.floor(bulat / 10_000) + 1) / 10
}

const rapi = (nama, eko) => eko === 'PyPI' ? nama.toLowerCase().replace(/[-_.]+/g, '-') : nama.toLowerCase()

// Versi pertama yang aman, di seri yang sama dengan versi terpasang. null kalau belum ada perbaikan.
export function perbaikan(vuln, nama, versi, eko) {
  for (const a of vuln.affected ?? []) {
    if (a.package?.ecosystem !== eko || rapi(a.package.name, eko) !== rapi(nama, eko)) continue
    for (const { type, events } of a.ranges ?? []) {
      if (type === 'GIT') continue
      let masuk = false
      for (const e of events) {
        if (e.introduced !== undefined) masuk = e.introduced === '0' || banding(versi, e.introduced) >= 0
        else if (e.fixed && masuk && banding(versi, e.fixed) < 0) return e.fixed
        else if (e.fixed) masuk = false
      }
    }
  }
  return null
}

const nomor = (v) => {
  const semua = [v.id, ...(v.aliases ?? [])]
  return semua.find((x) => x.startsWith('CVE-')) ?? semua.find((x) => x.startsWith('GHSA-')) ?? v.id
}
const TINGKAT = { CRITICAL: 'Kritis', HIGH: 'Tinggi', MODERATE: 'Sedang', MEDIUM: 'Sedang', LOW: 'Rendah' }
const dariSkor = (s) => s >= 9 ? 'Kritis' : s >= 7 ? 'Tinggi' : s >= 4 ? 'Sedang' : 'Rendah'

// Satu celah bisa tercatat dengan beberapa nomor (GHSA, PYSEC, CVE), jadi digabung. GHSA paling lengkap datanya.
export function gabungCelah(vulns, { nama, versi }, eko) {
  const unik = new Map()
  for (const v of vulns) {
    if (v.withdrawn) continue
    const id = nomor(v)
    if (!unik.has(id) || v.id.startsWith('GHSA-')) unik.set(id, v)
  }
  return [...unik].map(([id, v]) => {
    const vektor = pilihVektor(v.severity)
    const score = skorCvss3(vektor)
    const berbahaya = v.id.startsWith('MAL-')
    const cwes = (v.database_specific?.cwe_ids ?? []).map((x) => Number(x.replace('CWE-', '')))
    return {
      id,
      published: v.published ?? v.modified,
      score,
      severity: berbahaya ? 'Kritis' : TINGKAT[String(v.database_specific?.severity).toUpperCase()] ?? (score === null ? 'Belum dinilai' : dariSkor(score)),
      ...jelaskan(berbahaya ? [506] : cwes, `${v.summary ?? ''} ${v.details ?? ''}`, vektor),
      berbahaya,
      perbaikan: perbaikan(v, nama, versi, eko),
      sumber: `https://osv.dev/vulnerability/${v.id}`
    }
  })
}

const URUT = ['Kritis', 'Tinggi', 'Sedang', 'Rendah', 'Belum dinilai']
export const tertinggi = (versi) => versi.filter(Boolean).sort(banding).at(-1) ?? null

// Ringkasan satu library, dengan bentuk yang sama seperti CVE supaya bisa memakai daftar yang sama.
export function susunLibrary(paket, celah) {
  const skor = celah.map((c) => c.score).filter((s) => s !== null)
  return {
    id: `${paket.nama}@${paket.versi}`,
    nama: paket.nama,
    versi: paket.versi,
    judul: `${paket.nama} ${paket.versi}`,
    about: true,
    attack: celah.some((c) => c.attack),
    berbahaya: celah.some((c) => c.berbahaya),
    score: skor.length ? Math.max(...skor) : null,
    severity: URUT.find((t) => celah.some((c) => c.severity === t)),
    epss: Math.max(0, ...celah.map((c) => c.epss ?? 0)),
    published: celah.map((c) => c.published).sort().at(-1),
    tanpaPerbaikan: celah.filter((c) => !c.perbaikan).length,
    target: tertinggi(celah.map((c) => c.perbaikan)),
    celah: celah.sort((a, b) => b.attack - a.attack || URUT.indexOf(a.severity) - URUT.indexOf(b.severity) || (b.score ?? 0) - (a.score ?? 0))
  }
}
