// Membaca daftar library dari file proyek. Dijalankan di browser, jadi isi filenya tidak ikut dikirim.
export const MAX_PAKET = 2000
export const CONTOH = `{
  "dependencies": {
    "axios": "0.21.1",
    "express": "4.17.1",
    "lodash": "4.17.15",
    "vue": "3.5.48"
  }
}`

// "^1.2.3" menjadi { versi: "1.2.3", pasti: false }. null kalau tidak ada batas bawah yang bisa dipakai.
export function batasBawah(tulisan) {
  const s = String(tulisan ?? '').trim().replace(/^npm:.+@/, '')
  if (/^(git|https?|file|link|workspace|github|dev-)|\//i.test(s)) return null
  const m = /^(\^|~=|~>|~|>=|===?|=)?\s*v?(\d+(?:\.\d+)*(?:[-.]?[a-z][\w.-]*)?)/i.exec(s)
  if (!m) return null
  const seri = /\.[x*]/i.test(s)
  const versi = m[2].replace(/(\.[x*])+$/i, '')
  return { versi, pasti: !seri && /^(={1,3})?$/.test(m[1] ?? '') && /^[=\s]*v?[\w.+-]+$/.test(s) && versi.includes('.') }
}

function dariDaftar(bagian, dev) {
  return Object.entries(bagian ?? {}).map(([nama, tulisan]) => ({ nama, ...batasBawah(tulisan), langsung: true, dev }))
}

function packageLock(data) {
  if (data.packages) {
    const akar = data.packages[''] ?? {}
    const langsung = new Set(Object.keys({ ...akar.dependencies, ...akar.devDependencies, ...akar.optionalDependencies }))
    return Object.entries(data.packages).filter(([jalur, p]) => jalur.includes('node_modules/') && !p.link).map(([jalur, p]) => {
      const nama = p.name ?? jalur.split('node_modules/').at(-1)
      return { nama, versi: p.version, pasti: true, langsung: langsung.has(nama) && jalur === `node_modules/${nama}`, dev: Boolean(p.dev) }
    })
  }
  // Format lama (npm 6): library di dalam library. Yang dipasang langsung tidak ditandai di file ini.
  const telusuri = (isi) => Object.entries(isi ?? {}).flatMap(([nama, p]) =>
    [{ nama, versi: p.version, pasti: true, langsung: false, dev: Boolean(p.dev) }, ...telusuri(p.dependencies)])
  return telusuri(data.dependencies)
}

function requirements(teks) {
  return teks.split(/\r?\n/).map((b) => b.replace(/(^|\s)#.*$/, '').split(';')[0].trim()).filter((b) => b && !b.startsWith('-')).map((baris) => {
    const m = /^([a-z0-9][\w.-]*)\s*(?:\[[^\]]*\])?\s*(.*)$/i.exec(baris)
    if (!m || /^[^=<>~!]/.test(m[2])) return null
    const syarat = m[2].split(',').map((x) => x.trim()).find((x) => /^(={2,3}|~=|>=)/.test(x))
    return { nama: m[1], ...batasBawah(syarat), langsung: true, dev: false }
  })
}

// Mengembalikan { file, eko, paket, lewati, terpotong }. Melempar kesalahan yang bisa langsung ditampilkan.
export function bacaFile(isi) {
  const teks = String(isi ?? '').replace(/^\uFEFF/, '').trim()
  if (!teks) throw new Error('Isi filenya masih kosong.')
  let file, eko, semua
  if (teks.startsWith('{')) {
    let data
    try { data = JSON.parse(teks) } catch { throw new Error('Isi filenya terpotong atau bukan JSON yang benar. Salin lagi seluruhnya.') }
    if (Array.isArray(data.packages)) {
      [file, eko] = ['composer.lock', 'Packagist']
      const ambil = (list, dev) => (list ?? []).map((p) => ({ nama: p.name, ...(/^v?\d/.test(p.version) && { versi: p.version.replace(/^v/, ''), pasti: true }), langsung: false, dev }))
      semua = [...ambil(data.packages, false), ...ambil(data['packages-dev'], true)]
    } else if (data.lockfileVersion) {
      [file, eko, semua] = ['package-lock.json', 'npm', packageLock(data)]
    } else if (data.require || data['require-dev']) {
      const luar = ({ nama }) => nama.includes('/') // "php" dan "ext-*" bukan library
      ;[file, eko, semua] = ['composer.json', 'Packagist', [...dariDaftar(data.require, false), ...dariDaftar(data['require-dev'], true)].filter(luar)]
    } else if (data.dependencies || data.devDependencies) {
      [file, eko, semua] = ['package.json', 'npm', [...dariDaftar(data.dependencies, false), ...dariDaftar(data.devDependencies, true)]]
    }
  } else {
    const baris = requirements(teks)
    if (baris.length && baris.every(Boolean)) [file, eko, semua] = ['requirements.txt', 'PyPI', baris]
  }
  if (!semua) throw new Error('File ini tidak dikenali. Yang bisa diperiksa: package.json, package-lock.json, composer.json, composer.lock, dan requirements.txt.')

  const unik = new Map()
  for (const p of semua) {
    if (!p.versi) continue
    const kunci = `${p.nama}@${p.versi}`
    const lama = unik.get(kunci)
    unik.set(kunci, lama ? { ...lama, langsung: lama.langsung || p.langsung, dev: lama.dev && p.dev } : p)
  }
  const paket = [...unik.values()]
  if (!paket.length) throw new Error('Tidak ada library dengan nomor versi di file ini.')
  return { file, eko, paket: paket.slice(0, MAX_PAKET), lewati: semua.filter((p) => !p.versi).length, terpotong: paket.length > MAX_PAKET }
}

// Perintah untuk memperbarui satu library ke versi yang aman.
export function perintah({ nama, target, langsung, dev }, eko) {
  if (!target) return null
  if (eko === 'PyPI') return `pip install "${nama}>=${target}"`
  if (eko === 'Packagist') return langsung ? `composer require ${dev ? '--dev ' : ''}${nama}:^${target} -W` : `composer update ${nama} -W`
  if (eko !== 'npm') return null
  return langsung ? `npm install ${dev ? '-D ' : ''}${nama}@${target}` : `npm update ${nama}`
}
