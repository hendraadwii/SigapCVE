// Menyusun ringkasan CVE berbahasa Indonesia dari data terstruktur NVD
// (jenis celah CWE, vektor CVSS, dan daftar produk). Tidak ada terjemahan mesin,
// jadi isinya tidak pernah lebih dari yang memang tercatat.

import { baris } from '../src/versi.js'

// judul: tampil di daftar. istilah: nama teknisnya. arti: penjelasan awam.
const JENIS = [
  { cwe: [89, 564, 943], cari: /sql injection/i, judul: 'Penyisipan perintah database', istilah: 'SQL injection',
    arti: 'Penyerang bisa menyelipkan perintah ke database aplikasi, lalu membaca atau mengubah isinya.' },
  { cwe: [79, 80, 83, 87], cari: /cross.site scripting|\bXSS\b/i, judul: 'Penyisipan skrip ke halaman web', istilah: 'cross-site scripting (XSS)',
    arti: 'Penyerang bisa menanam skrip yang berjalan di browser pengguna lain, misalnya untuk mengambil alih sesi login mereka.' },
  { cwe: [77, 78, 88], cari: /command injection|arbitrary (os |shell )?commands?/i, judul: 'Penyisipan perintah sistem', istilah: 'command injection',
    arti: 'Penyerang bisa menyelipkan perintah yang ikut dijalankan oleh sistem operasi.' },
  { cwe: [22, 23, 24, 35, 36, 73], cari: /(path|directory) traversal/i, judul: 'Akses file di luar folder yang diizinkan', istilah: 'path traversal',
    arti: 'Penyerang bisa mengakali alamat file untuk menjangkau file yang seharusnya tertutup.' },
  { cwe: [434], cari: /(arbitrary|unrestricted) (file )?upload/i, judul: 'File berbahaya bisa diunggah', istilah: 'unrestricted file upload',
    arti: 'Jenis file yang diunggah tidak diperiksa dengan benar, sehingga file berisi program bisa ikut masuk ke server.' },
  { cwe: [502], cari: /deserializ|object injection/i, judul: 'Data kiriman diproses tanpa diperiksa', istilah: 'insecure deserialization',
    arti: 'Aplikasi membongkar data kiriman tanpa memeriksanya, sehingga data buatan penyerang bisa memicu aksi berbahaya.' },
  { cwe: [94, 95, 96, 470, 917, 1336], cari: /code injection|(arbitrary|remote) code|code execution/i, judul: 'Penyerang bisa menjalankan kode', istilah: 'code injection',
    arti: 'Masukan dari penyerang bisa ikut dijalankan sebagai kode program.' },
  { cwe: [918, 441], cari: /server.side request forgery|\bSSRF\b/i, judul: 'Server bisa disuruh membuka alamat lain', istilah: 'server-side request forgery (SSRF)',
    arti: 'Penyerang bisa memakai server Anda sebagai perantara untuk menjangkau alamat lain, termasuk yang ada di jaringan internal.' },
  { cwe: [352], cari: /cross.site request forgery|\bCSRF\b/i, judul: 'Pengguna bisa dijebak menjalankan aksi', istilah: 'cross-site request forgery (CSRF)',
    arti: 'Pengguna yang sedang login bisa dijebak membuka tautan yang diam-diam menjalankan aksi atas namanya.' },
  { cwe: [639], cari: /insecure direct object|\bIDOR\b/i, judul: 'Data milik pengguna lain bisa diakses', istilah: 'insecure direct object reference (IDOR)',
    arti: 'Dengan mengganti nomor atau ID pada permintaan, penyerang bisa menjangkau data milik orang lain.' },
  { cwe: [640], judul: 'Reset password tidak aman', istilah: 'weak password recovery',
    arti: 'Proses lupa password bisa disalahgunakan untuk mengambil alih akun.' },
  { cwe: [613, 384], judul: 'Sesi login tidak dikelola dengan aman', istilah: 'session management flaw',
    arti: 'Sesi login bisa tetap berlaku atau dipakai ulang padahal seharusnya sudah berakhir.' },
  { cwe: [287, 288, 290, 294, 302, 303, 304, 305, 306, 307, 1390], cari: /authentication bypass|bypass authentication|missing authentication/i, judul: 'Pemeriksaan login bisa dilewati', istilah: 'authentication bypass',
    arti: 'Penyerang bisa masuk atau memakai fitur tertentu tanpa melewati pemeriksaan identitas yang benar.' },
  { cwe: [250, 266, 268, 269, 276, 732], cari: /privilege escalation|escalate (their )?privileges|elevat\w+ (of )?privilege/i, judul: 'Hak akses bisa dinaikkan', istilah: 'privilege escalation',
    arti: 'Pengguna dengan hak terbatas bisa memperoleh hak yang lebih tinggi, misalnya menjadi admin.' },
  { cwe: [862, 863, 425, 424, 647, 749], cari: /authorization|capability check|access control|permission check/i, judul: 'Pemeriksaan hak akses kurang', istilah: 'broken access control',
    arti: 'Aplikasi tidak memeriksa izin dengan benar, sehingga orang yang tidak berhak bisa memakai fitur atau data tertentu.' },
  { cwe: [798, 259, 321, 522, 256, 257, 312, 313, 523, 1188, 1392], cari: /hard.?coded|default (credential|password)/i, judul: 'Password atau kunci tidak disimpan aman', istilah: 'insecure credentials',
    arti: 'Password, token, atau kunci rahasia bisa ditemukan atau ditebak oleh penyerang.' },
  { cwe: [200, 201, 203, 204, 209, 359, 497, 532, 538, 552], cari: /information (disclosure|exposure)|sensitive (information|data)|disclos/i, judul: 'Kebocoran informasi', istilah: 'information disclosure',
    arti: 'Informasi yang seharusnya tertutup bisa terlihat oleh orang yang tidak berhak.' },
  { cwe: [295, 296, 297], judul: 'Sertifikat keamanan tidak diperiksa', istilah: 'improper certificate validation',
    arti: 'Koneksi terenkripsi bisa disadap atau dipalsukan karena sertifikat lawan bicaranya tidak diperiksa dengan benar.' },
  { cwe: [345, 346, 347, 348, 354, 494], judul: 'Keaslian data tidak diperiksa', istilah: 'insufficient verification of authenticity',
    arti: 'Aplikasi memercayai data atau pengirim tanpa memastikan keasliannya.' },
  { cwe: [310, 311, 319, 320, 326, 327, 328, 330, 331, 335, 338, 916], judul: 'Enkripsi atau pengacakan lemah', istilah: 'weak cryptography',
    arti: 'Pengamanan datanya lemah, sehingga isinya bisa dibaca atau ditebak.' },
  { cwe: [506, 912], judul: 'Kode berbahaya disusupkan', istilah: 'embedded malicious code',
    arti: 'Paket atau program yang beredar sudah disusupi kode berbahaya.' },
  { cwe: [134], judul: 'Penyisipan pola teks berbahaya', istilah: 'format string',
    arti: 'Teks khusus dari penyerang bisa membuat program membaca atau menulis memori yang salah.' },
  { cwe: [119, 120, 121, 122, 123, 124, 131, 190, 191, 680, 787, 805], cari: /buffer overflow|out.of.bounds write|memory corruption/i, judul: 'Kerusakan memori', istilah: 'memory corruption',
    arti: 'Data yang tidak wajar bisa merusak memori program, sehingga program macet atau dikendalikan penyerang.' },
  { cwe: [125, 126, 127, 457, 824, 908], cari: /out.of.bounds read/i, judul: 'Isi memori bisa terbaca', istilah: 'out-of-bounds read',
    arti: 'Program membaca memori di luar batasnya, sehingga isi memori bocor atau program macet.' },
  { cwe: [415, 416, 590, 672, 825], cari: /use.after.free|double free/i, judul: 'Memori dipakai setelah dilepas', istilah: 'use after free',
    arti: 'Program memakai memori yang sudah dilepas, sehingga bisa macet atau dikendalikan penyerang.' },
  { cwe: [704, 843], judul: 'Jenis data tertukar', istilah: 'type confusion',
    arti: 'Program salah mengenali jenis data, sehingga bisa macet atau dikendalikan penyerang.' },
  { cwe: [91, 611, 776], cari: /\bXXE\b|xml (external|injection)/i, judul: 'Penyisipan lewat data XML', istilah: 'XML injection',
    arti: 'Berkas XML buatan penyerang bisa membuat aplikasi membuka data atau menjalankan aksi yang tidak semestinya.' },
  { cwe: [601], cari: /open redirect/i, judul: 'Pengguna bisa dialihkan ke situs palsu', istilah: 'open redirect',
    arti: 'Tautan dari situs asli bisa diarahkan ke situs milik penyerang.' },
  { cwe: [362, 366, 367], cari: /race condition/i, judul: 'Celah karena urutan proses', istilah: 'race condition',
    arti: 'Penyerang bisa memanfaatkan jeda singkat antara pemeriksaan dan pemakaian data.' },
  { cwe: [59, 61, 377, 379], judul: 'Pintasan file bisa disalahgunakan', istilah: 'link following',
    arti: 'Penyerang bisa mengalihkan program ke file lain lewat pintasan atau file sementara.' },
  { cwe: [915, 1321], judul: 'Kolom terlarang bisa ikut diubah', istilah: 'mass assignment',
    arti: 'Permintaan dari penyerang bisa mengubah pengaturan atau kolom yang seharusnya tidak boleh diubah.' },
  { cwe: [1236], judul: 'Rumus berbahaya di file ekspor', istilah: 'CSV injection',
    arti: 'Data yang diekspor bisa berisi rumus yang berjalan saat dibuka di aplikasi spreadsheet.' },
  { cwe: [248, 369, 400, 401, 404, 405, 407, 409, 476, 617, 667, 674, 690, 755, 770, 772, 789, 833, 834, 835, 1333], cari: /denial.of.service|\bcrash|resource exhaustion|infinite loop/i, judul: 'Layanan bisa dibuat macet', istilah: 'denial of service (DoS)',
    arti: 'Penyerang bisa membuat layanan berhenti merespons atau mati.' }
]

// CWE yang terlalu umum: dipakai hanya kalau tidak ada petunjuk lain.
const UMUM = [
  { cwe: [264, 284, 285], judul: 'Pembatasan akses lemah', istilah: 'improper access control',
    arti: 'Pembatasan akses tidak bekerja semestinya, sehingga orang yang tidak berhak bisa menjangkau fitur atau data tertentu.' },
  { cwe: [20, 74, 93, 113, 115, 116, 129, 138, 186, 235, 444, 602, 625, 697, 707, 1284, 1286, 1287], judul: 'Masukan tidak diperiksa dengan benar', istilah: 'improper input validation',
    arti: 'Aplikasi menerima data yang tidak wajar tanpa memeriksanya, sehingga perilakunya bisa diubah penyerang.' }
]
const TIDAK_JELAS = { judul: 'Celah keamanan', istilah: null, arti: 'Jenis celahnya belum dijelaskan rinci di NVD.' }

const peta = (daftar) => new Map(daftar.flatMap((j) => j.cwe.map((n) => [n, j])))
const KHUSUS = peta(JENIS)
const CADANGAN = peta(UMUM)

function jenis(cwes, teks) {
  for (const n of cwes) if (KHUSUS.has(n)) return { ...KHUSUS.get(n), nomor: n }
  const cocok = JENIS.find((j) => j.cari?.test(teks))
  if (cocok) return { ...cocok, nomor: null }
  for (const n of cwes) if (CADANGAN.has(n)) return { ...CADANGAN.get(n), nomor: n }
  return { ...TIDAK_JELAS, nomor: null }
}

export function gabung(list, kata = 'dan') {
  if (list.length < 2) return list.join('')
  if (list.length === 2) return list.join(` ${kata} `)
  return `${list.slice(0, -1).join(', ')}, ${kata} ${list.at(-1)}`
}

const kapital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export function bacaVektor(vector) {
  const v = Object.fromEntries((vector ?? '').split('/').map((p) => p.split(':')))
  const versi4 = 'VC' in v
  const dari = {
    N: 'dari jarak jauh lewat jaringan', A: 'dari jaringan yang sama',
    L: 'oleh orang atau program yang sudah ada di perangkat', P: 'dengan memegang perangkatnya langsung'
  }[v.AV]
  if (!dari) return { cara: null, akibat: null }

  const izin = { N: 'tanpa perlu login', L: 'dengan akun biasa', H: 'dengan akun berhak tinggi seperti admin', S: 'dengan akun biasa', M: 'dengan beberapa kali login' }[v.PR ?? v.Au]
  const jebakan = v.UI && v.UI !== 'N' ? 'Korban harus dipancing dulu, misalnya membuka tautan atau file.' : ''
  const cara = `Bisa diserang ${dari}${izin ? `, ${izin}` : ''}.${jebakan ? ` ${jebakan}` : ''}`

  const [c, i, a] = versi4 ? [v.VC, v.VI, v.VA] : [v.C, v.I, v.A]
  const penuh = (x) => x === 'H' || x === 'C'
  const ada = (x) => x && x !== 'N'
  const akibat = [
    ada(c) && (penuh(c) ? 'membaca data rahasia' : 'membaca sebagian data'),
    ada(i) && (penuh(i) ? 'mengubah atau merusak data' : 'mengubah sebagian data'),
    ada(a) && (penuh(a) ? 'membuat layanan mati' : 'mengganggu layanan')
  ].filter(Boolean)
  return { cara, akibat: akibat.length ? `Penyerang bisa ${gabung(akibat)}.` : null }
}

const AWAL = new Set(['', '0', '0.0', '0.0.0', '*', 'n/a', 'unspecified'])
const kosong = (s) => AWAL.has(String(s ?? '').trim().toLowerCase())
const rapi = (s) => String(s).trim().replace(/^v(?=\d)/i, '').replace(/\.\*$/, '.x').replace(/\s+or (later|newer|above)$/i, '')

// Mengembalikan { teks, perbaikan }: teks rentang versi, dan versi pertama yang tidak terdampak bila diketahui.
export function bacaVersi(v) {
  if (v.versionType === 'git') return null
  const mulai = kosong(v.version) ? null : rapi(v.version)
  if (v.lessThan) {
    if (v.lessThan === '*') return { teks: mulai ? `${mulai} ke atas` : 'semua versi' }
    const batas = rapi(v.lessThan)
    // "sebelum 7.4.*" berarti seluruh seri 7.4 terdampak, bukan sudah diperbaiki di 7.4.
    if (batas.endsWith('.x')) return { teks: mulai ? `${mulai} sampai seluruh ${batas}` : `sampai seluruh ${batas}` }
    return { teks: mulai ? `${mulai} sampai sebelum ${batas}` : `sebelum ${batas}`, perbaikan: batas }
  }
  if (v.lessThanOrEqual) {
    if (v.lessThanOrEqual === '*') return { teks: mulai ? `${mulai} ke atas` : 'semua versi' }
    const batas = rapi(v.lessThanOrEqual)
    return { teks: mulai && mulai !== batas ? `${mulai} sampai ${batas}` : mulai ? batas : `sampai ${batas}` }
  }

  const mentah = String(v.version ?? '').trim()
  if (/^(\*|all( versions)?)$/i.test(mentah)) return { teks: 'semua versi' }
  if (!mulai) return null
  const lama = /^(.+?) and (older|earlier|prior|below)( versions?)?$/i.exec(mentah)
  if (lama) return { teks: `sampai ${rapi(lama[1])}` }
  // Bentuk dari GitHub: "< 1.2", ">= 2.0, < 2.5", "<= 3.1", "= 4.0"
  const syarat = [...mentah.matchAll(/(<=|>=|<|>|=)\s*v?([^\s,<>=]+)/g)].map((m) => [m[1], rapi(m[2])])
  if (syarat.length) {
    const cari = (op) => syarat.find((s) => s[0] === op)?.[1]
    const bawah = cari('>=')
    const setelah = cari('>')
    const awal = bawah ?? (setelah && `setelah ${setelah}`)
    if (cari('<')) return { teks: `${awal ? `${awal} sampai ` : ''}sebelum ${cari('<')}`, perbaikan: cari('<') }
    if (cari('<=')) return { teks: `${awal ? `${awal} ` : ''}sampai ${cari('<=')}` }
    if (awal) return { teks: bawah ? `${bawah} ke atas` : awal }
    return { teks: cari('=') }
  }
  return { teks: mulai, satuan: true }
}

function namaProduk({ vendor, product }, teks) {
  const v = /^(unknown|n\/a|\[?unknown\]?)$/i.test(vendor ?? '') ? '' : (vendor ?? '').trim()
  const p = kosong(product) ? '' : (product ?? '').trim()
  if (!p) return v || null
  // Nama plugin WordPress jarang dikenal, jadi beri keterangan.
  if (/wordpress/i.test(teks) && /plugin/i.test(teks) && !/wordpress/i.test(p)) return `plugin WordPress ${p}`
  if (!v || p.toLowerCase().includes(v.toLowerCase().split(/[\s,.]/)[0])) return p
  // Gaya GitHub: pemilik/repo
  if (v === v.toLowerCase() && p === p.toLowerCase()) return p.includes('/') ? p : `${v}/${p}`
  return `${v} ${p}`
}

const MAKS_VERSI = 5
const MAKS_PRODUK = 5

export function bacaProduk(affected, teks = '') {
  const hasil = new Map()
  for (const data of (affected ?? []).flatMap((a) => a.affectedData ?? [])) {
    const nama = namaProduk(data, teks)
    if (!nama) continue
    const versi = (data.versions ?? []).filter((x) => x.status === 'affected').map(bacaVersi).filter(Boolean)
    if (data.versions?.length && !data.versions.some((x) => x.status === 'affected') && data.defaultStatus !== 'affected') continue
    const lama = hasil.get(nama) ?? []
    hasil.set(nama, [...lama, ...versi])
  }
  return [...hasil].map(([nama, semua]) => {
    const versi = [...new Map(semua.map((x) => [x.teks, x])).values()]
    const teksVersi = versi.map((x) => x.teks)
    return {
      nama,
      versi: teksVersi.length > MAKS_VERSI
        ? `${teksVersi.length} versi, antara lain ${gabung(teksVersi.slice(-3))}`
        : gabung(teksVersi) || null,
      perbaikan: [...new Set(versi.map((x) => x.perbaikan).filter(Boolean))]
    }
  })
}

// Data versi yang bisa dihitung, per produk: [nama, [{ d: status bawaan, isi }]]. Dipakai untuk "cek versi saya".
function bacaRentang(affected, teks) {
  const hasil = new Map()
  for (const data of (affected ?? []).flatMap((a) => a.affectedData ?? [])) {
    const nama = namaProduk(data, teks)
    if (!nama) continue
    const semua = data.versions ?? []
    const isi = semua.map(baris).filter(Boolean)
    if (!hasil.has(nama)) hasil.set(nama, [])
    if (semua.length && !isi.length) continue // hanya berisi commit git
    hasil.get(nama).push({ d: { affected: 'a', unaffected: 'u' }[data.defaultStatus] ?? '?', isi })
  }
  return [...hasil]
}

// Penjelasan awam dari jenis celah dan vektor CVSS.
export function jelaskan(cwes, teks, vector) {
  const { judul, arti, istilah, nomor } = jenis(cwes, teks)
  return { judul, arti, ...bacaVektor(vector), istilah: istilah && kapital(istilah) + (nomor ? `, CWE-${nomor}` : '') }
}

export function ringkas(cve, vector) {
  const teks = cve.descriptions?.find((d) => d.lang === 'en')?.value ?? ''
  const cwes = (cve.weaknesses ?? []).flatMap((w) => w.description)
    .map((d) => Number(/^CWE-(\d+)$/.exec(d.value)?.[1])).filter(Boolean)
  const j = jelaskan(cwes, teks, vector)
  const produk = bacaProduk(cve.affected, teks)
  const lain = produk.length - 1
  return {
    judul: produk.length
      ? `${j.judul} di ${produk[0].nama}${lain ? ` dan ${lain} produk lain` : ''}`
      : j.judul,
    arti: j.arti,
    cara: j.cara,
    akibat: j.akibat,
    produk: produk.slice(0, MAKS_PRODUK),
    rentang: bacaRentang(cve.affected, teks),
    produkLain: Math.max(0, produk.length - MAKS_PRODUK),
    istilah: j.istilah
  }
}
