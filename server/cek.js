// Mengecek daftar "nama@versi" untuk terminal dan AI agent. Library ke OSV.dev, teknologi umum ke OSV.dev dan NVD seperti di web, sisanya ke NVD (90 hari).
import { existsSync, readFileSync } from 'node:fs'
import { bacaFile, perintah } from '../src/paket.js'
import { nilaiVersi } from '../src/nilai.js'
import { batasVersi, riwayat, RIWAYAT } from '../src/riwayat.js'
import { tech } from '../src/tech.js'
import { baca, daftarProduk, periksa } from '../src/versi.js'
import { cleanTerm } from './lib.js'
import { dikenal, periksaProyek } from './proyek.js'
import { riwayatVersi } from './riwayat.js'
import { search } from './sources.js'

const EKO = { npm: 'npm', composer: 'Packagist', pip: 'PyPI', go: 'Go', maven: 'Maven', gem: 'RubyGems', cargo: 'crates.io', nuget: 'NuGet', pub: 'Pub', hex: 'Hex' }
const ALIAS = { 'node.js': 'node', nodejs: 'node', postgres: 'postgresql', mongo: 'mongodb', httpd: 'apache', 'apache http server': 'apache', go: 'golang', python3: 'python', openjdk: 'java', jdk: 'java', 'apache tomcat': 'tomcat', 'apache kafka': 'kafka' }

// Nama di OSV.dev menjadi kata kunci yang dipakai web: "node" menjadi "node.js".
const KATA = new Map(Object.entries(RIWAYAT).filter(([, [eko]]) => eko === 'Bitnami').map(([term, [, nama]]) => [nama, term]))

// "npm:jquery@3.3.1" atau "nginx@1.18.0". null kalau tulisannya tidak bisa dipakai.
export function bacaBaris(tulisan) {
  const s = String(tulisan).trim()
  const titik = s.indexOf(':')
  const eko = titik > 0 ? EKO[s.slice(0, titik).toLowerCase()] : undefined
  const isi = eko ? s.slice(titik + 1) : s
  const at = isi.lastIndexOf('@')
  if (at < 1) return null
  const nama = isi.slice(0, at).trim(), versi = isi.slice(at + 1).trim().replace(/^v(?=\d)/, '')
  if (!/^\d[\w.+-]{0,63}$/.test(versi)) return null
  if (eko) return /^@?[a-z0-9][\w.:/+-]{0,213}$/i.test(nama) ? { eko, nama, versi, pasti: true, langsung: true } : null
  const term = cleanTerm(nama)
  const [jenis, paket] = riwayat(term) ?? []
  if (jenis && jenis !== 'Bitnami') return { eko: jenis, nama: paket, term, versi, pasti: versi.split('.').length > 2, langsung: true }
  return term && { eko: null, nama: ALIAS[term] ?? term, versi, pasti: versi.split('.').length > 2 || /^postgres/.test(term) }
}

// Argumen berupa file proyek atau "nama@versi". Yang tidak terbaca dilaporkan, bukan dilewati diam-diam.
export function susun(argumen) {
  const daftar = [], gagal = [], catatan = []
  for (const a of argumen) {
    const satu = bacaBaris(a)
    if (satu) { daftar.push(satu); continue }
    if (!existsSync(a)) { gagal.push(`${a}: bukan file, dan bukan bentuk nama@versi`); continue }
    try {
      const f = bacaFile(readFileSync(a, 'utf8'))
      daftar.push(...f.paket.map((p) => ({ ...p, eko: f.eko })))
      if (f.lewati) catatan.push(`${a}: ${f.lewati} library dilewati karena tidak punya nomor versi`)
      if (f.terpotong) catatan.push(`${a}: terlalu banyak library, sebagian tidak diperiksa`)
    } catch (err) { gagal.push(`${a}: ${err.message}`) }
  }
  return { daftar, gagal, catatan }
}

// Teknologi yang riwayatnya lengkap dinilai dengan cara yang sama seperti di web, supaya angkanya tidak berbeda.
async function sepertiWeb(t, term) {
  const { label } = tech(term)
  const [data, lama] = await Promise.all([search(term).catch((err) => ({ error: err.message })), riwayatVersi(term, t.versi, label)])
  const r = nilaiVersi({ term, produk: label, versi: t.versi, data, lama })
  const inti = r.kena ? r.celah.filter((c) => c.hasil === 'kena') : r.celah
  const skor = inti.map((c) => c.score).filter((s) => s != null)
  // Versi pendek seperti "8.1" sudah dinilai sebagai rentang, jadi yang "kena" mengenai semua versi di rentang itu.
  const pasti = t.pasti || batasVersi(t.versi).length > 1
  return {
    ...t, status: r.kena ? (pasti ? 'kena' : 'mungkin') : r.cek ? 'mungkin' : pasti ? 'bersih' : 'bersih?',
    attack: inti.some((c) => c.attack), severity: TINGKAT.find((s) => inti.some((c) => c.severity === s)) ?? 'Belum dinilai',
    score: skor.length ? Math.max(...skor) : null, epss: Math.max(0, ...inti.map((c) => c.epss ?? 0)),
    target: r.target, sisa: r.targetKena, perintah: t.eko && r.target ? perintah({ ...t, target: r.target }, t.eko) : null,
    celah: r.celah.map((c) => ({ ...c, ragu: c.hasil === 'cek', sumber: c.sumber ?? `https://nvd.nist.gov/vuln/detail/${c.id}` })),
    warnings: r.kurang.map((k) => `${label} ${t.versi}: ${k}`)
  }
}

// Teknologi yang tidak ada di OSV: 90 hari terakhir dari NVD. Tidak menemukan apa pun di sini belum berarti aman.
async function lewatNvd(t) {
  const data = await search(t.nama)
  const items = data.items.filter((c) => c.about)
  const produk = daftarProduk(items, tech(t.nama)).utama[0]
  const celah = produk && baca(t.versi) ? periksa(items, produk, t.versi).filter((c) => c.hasil !== 'aman') : []
  return {
    ...t, riset: true, attack: celah.some((c) => c.attack), target: null,
    status: celah.some((c) => c.hasil === 'kena') ? 'kena' : 'riset',
    celah: celah.map((c) => ({ id: c.id, severity: c.severity, score: c.score, judul: c.judul, attack: c.attack, ragu: c.hasil === 'cek', sumber: `https://nvd.nist.gov/vuln/detail/${c.id}` })),
    warnings: data.warnings
  }
}

export async function cek(semuanya) {
  const kata = (d) => batasVersi(d.versi) && (d.term ?? (d.eko ? null : KATA.get(d.nama)))
  const penuh = semuanya.filter(kata), daftar = semuanya.filter((d) => !kata(d))
  const umum = [...new Set(daftar.filter((d) => !d.eko).map((d) => d.nama))]
  const ada = umum.length ? await dikenal(umum, 'Bitnami') : new Set()
  const kelompok = Map.groupBy(daftar, (d) => d.eko ?? (ada.has(d.nama) ? 'Bitnami' : 'nvd'))
  const warnings = []
  const hasil = await Promise.all([...penuh.map((t) => sepertiWeb(t, kata(t))), ...[...kelompok].map(async ([eko, isi]) => {
    if (eko === 'nvd') return Promise.all(isi.map((t) => lewatNvd(t).catch((err) => { warnings.push(err.message); return { ...t, status: 'riset', riset: true, belum: true, celah: [] } })))
    const r = await periksaProyek({ eko, paket: isi })
    warnings.push(...r.warnings)
    const kena = new Map(r.library.map((l) => [l.id, l]))
    return isi.map((p) => {
      const l = kena.get(`${p.nama}@${p.versi}`)
      if (!l) return { ...p, status: p.pasti ? 'bersih' : 'bersih?', celah: [] }
      return { ...p, status: p.pasti ? 'kena' : 'mungkin', attack: l.attack, berbahaya: l.berbahaya, severity: l.severity, score: l.score, epss: l.epss, target: l.target, sisa: l.sisa, celah: l.celah, perintah: p.salinan ? 'ganti file atau alamat CDN-nya' : p.eko ? perintah({ ...p, target: l.target }, eko) : null }
    })
  })])
  const semua = hasil.flat()
  return { semua, warnings: [...new Set([...warnings, ...semua.flatMap((x) => x.warnings ?? [])])] }
}

const koma = (n) => n.toFixed(1).replace('.', ',')
const nilai = (c) => `${c.severity ?? 'Belum dinilai'}${c.score == null ? '' : ` ${koma(c.score)}`}`
const TINGKAT = ['Kritis', 'Tinggi', 'Sedang', 'Rendah']
const letak = (x) => (TINGKAT.indexOf(x.severity) + 5) % 5 // yang belum dinilai paling akhir
export const urut = (a, b) => Number(Boolean(b.attack || b.berbahaya)) - Number(Boolean(a.attack || a.berbahaya)) || letak(a) - letak(b) || (b.score ?? 0) - (a.score ?? 0) || (b.epss ?? 0) - (a.epss ?? 0)
const MAKS_CELAH = 5
// Yang belum pasti mengenai versi ini dihitung terpisah, seperti di web.
export const jumlah = (x) => { const ragu = x.status === 'kena' ? x.celah.filter((c) => c.ragu).length : 0; return { pasti: x.celah.length - ragu, ragu } }

// Laporan teks yang mudah dibaca agent maupun orang.
export function tulis({ semua, warnings }, { gagal = [], catatan = [], tanpaVersi = [], tanggal = new Date() } = {}) {
  const nama = (x) => `${x.nama} ${x.versi}`
  const rinci = (x) => [
    `- ${nama(x)}${x.dev ? ' (dev)' : ''}: ${jumlah(x).pasti} celah${x.status === 'riset' ? ' perlu dicocokkan' : ''}${jumlah(x).ragu ? `, ${jumlah(x).ragu} lagi perlu dicek manual` : ''}${x.attack ? ', SUDAH DIPAKAI MENYERANG' : ''}${x.berbahaya ? ', PAKET BERBAHAYA' : ''}`,
    x.dari?.length && `    Ditemukan di: ${x.dari.slice(0, 3).join(', ')}${x.dari.length > 3 ? `, dan ${x.dari.length - 3} file lain` : ''}`,
    ...[...x.celah].sort(urut).slice(0, MAKS_CELAH).map((c) => `    ${c.id} [${nilai(c)}${c.attack ? ', dipakai menyerang' : ''}${c.ragu ? ', belum pasti mengenai versi ini' : ''}] ${c.judul}. ${c.sumber}`),
    x.celah.length > MAKS_CELAH && `    ... dan ${x.celah.length - MAKS_CELAH} celah lagi`,
    x.target ? `    Perbarui ke: ${x.target}${x.sisa ? ' (versi ini pun masih punya celah)' : ''}${x.perintah ? `   ${x.perintah}` : ''}` : x.celah.length > 0 && '    Versi perbaikan: tidak tercatat, riset ke pengumuman vendor'
  ].filter(Boolean).join('\n')
  const bagian = (judul, status, isi = rinci) => {
    const x = semua.filter((s) => status.includes(s.status)).sort(urut)
    return x.length ? `${judul} (${x.length})\n${x.map(isi).join('\n')}` : null
  }
  const bersih = semua.filter((s) => s.status.startsWith('bersih'))
  return [
    `SigapCVE, ${tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}. ${semua.length} diperiksa.`,
    bagian('KENA', ['kena']),
    bagian('MUNGKIN KENA, versi pastinya belum diketahui', ['mungkin']),
    bagian('PERLU RISET, data di sini hanya 90 hari terakhir', ['riset'], (x) => x.celah.length ? rinci(x) : `- ${nama(x)}: ${x.belum ? 'BELUM DIPERIKSA karena sumber datanya tidak bisa diakses, coba lagi nanti' : 'tidak ada yang cocok, tapi belum bisa disebut aman'}`),
    bersih.length > 0 && `TIDAK ADA CELAH TERCATAT (${bersih.length})\n${bersih.slice(0, 60).map(nama).join(', ')}${bersih.length > 60 ? `, dan ${bersih.length - 60} lagi` : ''}`,
    tanpaVersi.length > 0 && `DIPAKAI, TAPI VERSINYA TIDAK KETEMU (${tanpaVersi.length})\n${tanpaVersi.join(', ')}`,
    gagal.length > 0 && `TIDAK TERBACA (${gagal.length})\n${gagal.map((g) => `- ${g}`).join('\n')}`,
    [...catatan, ...warnings].length > 0 && `CATATAN\n${[...catatan, ...warnings].map((c) => `- ${c}`).join('\n')}`,
    'Sumber: OSV.dev, NVD, CISA KEV, FIRST EPSS.'
  ].filter(Boolean).join('\n\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, '')
}
