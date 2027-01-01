// Memeriksa library proyek ke OSV.dev, lalu melengkapinya dengan CISA KEV dan EPSS.
import { gabungCelah, perbaikan, susunLibrary, tertinggi } from './osv.js'
import { epssMap, getJson, kevMap } from './sources.js'

const OSV = 'https://api.osv.dev/v1'
const EKO = new Set(['npm', 'Packagist', 'PyPI'])
const MAX = 2000
const detail = new Map() // isi satu celah jarang berubah, jadi disimpan selama server hidup

// Hanya nama dan versi yang wajar yang diteruskan. null kalau permintaannya tidak benar.
export function bersihkan(body) {
  if (!EKO.has(body?.eko) || !Array.isArray(body.paket)) return null
  const paket = body.paket.slice(0, MAX).map(([nama, versi] = []) => ({ nama: String(nama), versi: String(versi) }))
    .filter((p) => /^@?[a-z0-9][\w./-]{0,213}$/i.test(p.nama) && /^\d[\w.+-]{0,63}$/.test(p.versi))
  return paket.length ? { eko: body.eko, paket } : null
}

// Nomor celah untuk tiap library, dengan urutan yang sama.
export async function cari(paket, eko) {
  const hasil = paket.map(() => [])
  let tanya = paket.map((p, i) => ({ i, query: { package: { name: p.nama, ecosystem: eko }, version: p.versi } }))
  for (let putaran = 0; tanya.length && putaran < 5; putaran++) {
    const lanjut = []
    for (let awal = 0; awal < tanya.length; awal += 1000) {
      const bagian = tanya.slice(awal, awal + 1000)
      const { results } = await getJson(`${OSV}/querybatch`, { body: { queries: bagian.map((t) => t.query) } })
      results.forEach((r, n) => {
        const { i, query } = bagian[n]
        hasil[i].push(...(r.vulns ?? []).map((v) => v.id))
        if (r.next_page_token) lanjut.push({ i, query: { ...query, page_token: r.next_page_token } })
      })
    }
    tanya = lanjut
  }
  return hasil
}

// Nama yang punya catatan celah di OSV, versi berapa pun. Nama yang tidak ada di sini tidak boleh dianggap aman.
export async function dikenal(nama, eko) {
  const { results } = await getJson(`${OSV}/querybatch`, { body: { queries: nama.map((name) => ({ package: { name, ecosystem: eko } })) } })
  return new Set(nama.filter((_, i) => results[i].vulns?.length))
}

async function ambil(ids) {
  const antre = [...new Set(ids)].filter((id) => !detail.has(id))
  if (detail.size > 5000) detail.clear()
  const pekerja = async () => {
    for (let id = antre.pop(); id; id = antre.pop()) detail.set(id, await getJson(`${OSV}/vulns/${encodeURIComponent(id)}`))
  }
  await Promise.all(Array.from({ length: 12 }, pekerja))
  return (daftar) => daftar.map((id) => detail.get(id)).filter(Boolean)
}

// Versi tujuan bisa punya celah lain, jadi diperiksa juga dan dinaikkan sampai bersih, paling banyak tiga kali.
async function pastikanAman(library, eko) {
  let cek = library.filter((l) => l.target)
  for (let kali = 0; cek.length && kali < 3; kali++) {
    const ids = await cari(cek.map((l) => ({ nama: l.nama, versi: l.target })), eko)
    const isi = await ambil(ids.flat())
    const lagi = []
    cek.forEach((l, n) => {
      const vulns = isi(ids[n]).filter((v) => !v.withdrawn)
      l.sisa = vulns.length > 0
      const naik = tertinggi(vulns.map((v) => perbaikan(v, l.nama, l.target, eko)))
      if (naik) { l.target = naik; lagi.push(l) }
    })
    cek = lagi
  }
}

export async function periksaProyek({ eko, paket }) {
  const ids = await cari(paket, eko)
  const isi = await ambil(ids.flat())
  const kena = paket.map((p, i) => ({ p, celah: gabungCelah(isi(ids[i]), p, eko) })).filter((x) => x.celah.length)

  const warnings = []
  const cadangan = (janji, nama) => janji.catch(() => { warnings.push(`${nama} sedang tidak bisa diakses`); return new Map() })
  const cve = [...new Set(kena.flatMap((x) => x.celah.map((c) => c.id)).filter((id) => id.startsWith('CVE-')))]
  const [kev, epss] = await Promise.all([cadangan(kevMap(), 'CISA KEV'), cadangan(epssMap(cve), 'EPSS')])
  const library = kena.map(({ p, celah }) =>
    susunLibrary(p, celah.map((c) => ({ ...c, attack: kev.has(c.id), epss: epss.get(c.id) ?? null }))))
  await pastikanAman(library, eko).catch((err) => { console.warn(err.message); warnings.push('Versi tujuannya belum sempat diperiksa ulang') })
  return { total: paket.length, updatedAt: new Date().toISOString(), warnings, library }
}
