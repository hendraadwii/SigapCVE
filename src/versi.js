// Menilai apakah satu versi terdampak sebuah CVE. Kalau datanya meragukan, jawabannya "cek", bukan tebakan.

const PRA = new Set(['alpha', 'beta', 'rc', 'dev', 'pre', 'preview', 'canary', 'next', 'nightly', 'snapshot', 'a', 'b'])
const KATA = new Set([...PRA, 'patch', 'hotfix', 'update', 'sp', 'cu', 'build', 'final', 'release', 'lts', 'post'])

// "v7.24.x" menjadi { bagian: [7, 24], seri: true }. null kalau bukan nomor versi yang bisa dibandingkan.
export function baca(teks) {
  let s = String(teks ?? '').toLowerCase().trim().replace(/^versi(on)?\s+/, '').replace(/^[a-z](?=\d)/, '').replace(/\+.*$/, '')
  const seri = /(\.[x*])+$/.test(s)
  if (seri) s = s.replace(/(\.[x*])+$/, '')
  if (!/^\d[\w.\-: ]*$/.test(s) || /^[0-9a-f]{12,}$/.test(s)) return null
  const bagian = s.match(/\d+|[a-z]+/g).map((x) => /\d/.test(x) ? Number(x) : x)
  if (bagian.some((x) => typeof x === 'string' && x.length > 1 && !KATA.has(x))) return null
  return { bagian, seri }
}

// Urutan: 1.0-beta < 1.0 < 1.0 patch 1. Bagian yang tidak ditulis dianggap 0.
const bobot = (x) => typeof x === 'number' ? [2, x] : PRA.has(x) ? [0, x] : [1, x]
function bandingBagian(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i], y = b[i]
    if (x === undefined || y === undefined) {
      const sisa = x ?? y
      const arah = typeof sisa === 'number' ? Math.sign(sisa) : PRA.has(sisa) ? -1 : 1
      if (arah) return y === undefined ? arah : -arah
      continue
    }
    const [p, m] = bobot(x), [q, n] = bobot(y)
    if (p !== q) return p < q ? -1 : 1
    if (m !== n) return m < n ? -1 : 1
  }
  return 0
}
// Untuk mengurutkan dua nomor versi. Yang tidak terbaca dianggap paling rendah.
export const banding = (a, b) => bandingBagian(baca(a)?.bagian ?? [], baca(b)?.bagian ?? [])

const awalan = (v, seri) => seri.length <= v.length && seri.every((x, i) => x === v[i])

// Satu baris data NVD menjadi [status, dari, operator, sampai]. null untuk commit git, yang bukan nomor versi.
export function baris(v) {
  if (v.versionType === 'git') return null
  const status = v.status === 'affected' ? 'a' : v.status === 'unaffected' ? 'u' : '?'
  const rapi = (s) => String(s).replace(/\s*\(.*?\)/g, '').replace(/\s+or (later|newer|above)$/i, '').trim()
  const dari = /^(0(\.0)*|\*|n\/a|unspecified|)$/i.test(rapi(v.version ?? '')) ? '' : rapi(v.version)
  for (const [op, batas] of [['<', v.lessThan], ['<=', v.lessThanOrEqual]]) {
    if (batas) return batas === '*' ? [status, dari, '*', ''] : [status, dari, op, rapi(batas)]
  }
  const teks = rapi(v.version ?? '')
  if (/^(\*|all( versions)?)$/i.test(teks)) return [status, '', '*', '']
  const lama = /^(.+?) and (older|earlier|prior|below)( versions?)?$/i.exec(teks)
  if (lama) return [status, '', '<=', lama[1]]
  const syarat = Object.fromEntries([...teks.matchAll(/(<=|>=|<|>|=)\s*([^\s,<>=]+)/g)].map((m) => [m[1], m[2]]))
  if (!Object.keys(syarat).length) return [status, teks, '=', '']
  if (syarat['=']) return [status, syarat['='], '=', '']
  if ('>' in syarat) return ['?', teks, '=', ''] // batas bawah tidak termasuk: jarang, biar dicek manual
  const op = '<' in syarat ? '<' : '<=' in syarat ? '<=' : '*'
  return [status, syarat['>='] ?? '', op, syarat[op] ?? '']
}

// true, false, atau null kalau tidak bisa dipastikan.
function termasuk(v, [, dari, op, sampai]) {
  const a = dari ? baca(dari) : { bagian: [] }
  const b = sampai ? baca(sampai) : { bagian: [] }
  if (!a || !b) return null
  if (op === '=') {
    if (!dari) return null
    if (a.seri) return awalan(v, a.bagian)
    if (bandingBagian(v, a.bagian) === 0) return true
    return a.bagian.length < 3 && awalan(v, a.bagian) ? null : false
  }
  if (dari && bandingBagian(v, a.bagian) < 0) return false
  if (op === '*') return true
  const c = bandingBagian(v, b.bagian)
  if (b.seri) return c < 0 || awalan(v, b.bagian)
  if (op === '<') return c < 0
  if (c <= 0) return true
  return b.bagian.length < 3 && awalan(v, b.bagian) ? null : false
}

// F5 menulis "1.9.5 sampai seterusnya" di samping "1.30.0 sampai sebelum 1.30.7". Versi yang sudah melewati
// perbaikan di serinya, atau perbaikan yang tertinggi, tidak lagi ikut rentang yang terbuka itu.
function sudahDiperbaiki(v, dari, isi) {
  const awal = dari ? baca(dari)?.bagian : []
  const batas = awal ? isi.filter((x) => x[0] === 'a' && x[2] === '<').map((x) => baca(x[3])?.bagian).filter((b) => b && bandingBagian(b, awal) > 0) : []
  if (!batas.length) return false
  const lewat = (b) => bandingBagian(v, b) >= 0
  return batas.every(lewat) || batas.some((b) => b.length > 2 && lewat(b) && awalan(v, b.slice(0, -1)))
}

function nilai(v, { d, isi }) {
  const kena = { a: [], u: [], '?': [] }
  for (const x of isi) kena[x[0]].push(termasuk(v, x) && !(x[0] === 'a' && x[2] === '*' && sudahDiperbaiki(v, x[1], isi)))
  const a = kena.a.includes(true), u = kena.u.includes(true)
  if (a && u) return 'cek'
  if (u) return 'aman'
  if (a) return 'kena'
  if (d === 'a') {
    // Bawaannya terdampak, tapi ada rentang berbatas yang tidak memuat versi ini: datanya bertentangan.
    const berbatas = isi.some((x) => x[0] === 'a' && (x[2] === '<' || x[2] === '<='))
    return berbatas || kena.u.includes(null) || kena['?'].length ? 'cek' : 'kena'
  }
  if (!isi.length || kena.a.includes(null) || kena['?'].length) return 'cek'
  if (d === 'u') return 'aman'
  // Status bawaannya tidak diketahui: daftar versi satuan belum tentu lengkap, rentang dianggap lengkap.
  return isi.some((x) => x[0] === 'a' && x[2] !== '=') ? 'aman' : 'cek'
}

// data: kumpulan { d: status bawaan, isi: baris[] } untuk satu produk.
export function cekVersi(data, teks) {
  const versi = baca(teks)
  if (!versi || !data.length) return 'cek'
  const satu = (v) => {
    const hasil = data.map((x) => nilai(v, x))
    return ['kena', 'cek', 'aman'].find((h) => hasil.includes(h))
  }
  const hasil = satu(versi.bagian)
  // Versi yang ditulis pendek, misalnya "7.24", bisa berarti 7.24.0 sampai 7.24.9.
  const pendek = versi.seri || (versi.bagian.length < 3 && data.some((x) => x.isi.some((y) => [y[1], y[3]].some((s) => {
    const b = s && baca(s)
    return b && b.bagian.length > versi.bagian.length && awalan(b.bagian, versi.bagian)
  }))))
  return pendek && satu([...versi.bagian, 99999]) !== hasil ? 'cek' : hasil
}

// "VMware vCenter" dan "VMware vCenter Server" adalah produk yang sama dengan penulisan berbeda.
const kunci = (nama) => nama.toLowerCase().replace(/\s*\(.*?\)/g, '').trim()
export function samaProduk(a, b) {
  const [x, y] = [kunci(a), kunci(b)]
  return x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `)
}

const polos = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')
// Kata yang menandai sebuah produk memang tentang teknologi yang dicari.
export const kataKunci = ({ term, label }) => [term, label, term.split(' ')[0]].map(polos).filter((k, i) => i === 0 || k.length > 3)
export const memuat = (nama, kata) => kata.some((k) => polos(nama).includes(k))

// Pilihan produk untuk cek versi, yang paling sering muncul lebih dulu.
// utama: produk teknologi itu sendiri. lain: buatan pihak lain yang berhubungan, misalnya plugin.
export function daftarProduk(items, teknologi, maks = 40) {
  const jumlah = new Map()
  for (const nama of items.flatMap((c) => c.rentang.map(([n]) => n)).sort((a, b) => a.length - b.length)) {
    const induk = [...jumlah.keys()].find((n) => samaProduk(n, nama)) ?? nama
    jumlah.set(induk, (jumlah.get(induk) ?? 0) + 1)
  }
  const kata = kataKunci(teknologi)
  const urut = [...jumlah].sort((a, b) => b[1] - a[1])
  const cocok = urut.filter(([n]) => memuat(n, kata))
  if (!cocok.length) return { utama: urut.slice(0, maks).map(([n]) => n), lain: [] }

  const depan = cocok.filter(([n]) => kata.some((k) => polos(n).startsWith(k)))
  // Nama vendor kadang ditulis di depan ("F5 NGINX Plus"). Produk yang jauh lebih sering muncul dianggap yang utama.
  const [teratas, banyak] = cocok[0]
  const vendor = banyak >= 3 * (depan[0]?.[1] ?? 0) ? kunci(teratas).split(/[\s/]/)[0] : null
  const utama = cocok.filter((x) => depan.includes(x) || (vendor && kunci(x[0]).split(/[\s/]/)[0] === vendor))
  return { utama: utama.slice(0, maks).map(([n]) => n), lain: cocok.filter((x) => !utama.includes(x)).slice(0, maks).map(([n]) => n) }
}

// Celah untuk satu produk beserta hasil penilaiannya.
export function periksa(items, produk, teks) {
  return items.flatMap((c) => {
    const punya = c.rentang.filter(([n]) => samaProduk(n, produk))
    if (!punya.length) return []
    return [{ ...c, hasil: cekVersi(punya.flatMap(([, data]) => data), teks) }]
  })
}
