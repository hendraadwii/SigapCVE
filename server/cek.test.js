import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bacaBaris, jumlah, susun, tulis } from './cek.js'
import { catat, getJson } from './sources.js'
import { rangkum } from './tampil.js'

test('bacaBaris: jenis library, nama berlingkup, dan nama lain teknologi', () => {
  const uji = {
    'npm:@vue/core@3.0.0': ['npm', '@vue/core', '3.0.0'], 'maven:org.apache.logging.log4j:log4j-core@2.14.0': ['Maven', 'org.apache.logging.log4j:log4j-core', '2.14.0'],
    'go:golang.org/x/crypto@v0.1.0': ['Go', 'golang.org/x/crypto', '0.1.0'], 'Node.js@18.0.0': [null, 'node', '18.0.0'], 'windows server@2019': [null, 'windows server', '2019']
  }
  for (const [tulisan, hasil] of Object.entries(uji)) { const b = bacaBaris(tulisan); assert.deepEqual([b.eko, b.nama, b.versi], hasil, tulisan) }
  for (const x of ['nginx', 'nginx@', 'nginx@latest', '@vue/core', 'npm:a b@1.0', 'x@1.0;rm']) assert.equal(bacaBaris(x), null, x)
})

test('versi yang kurang lengkap tidak dianggap pasti', () => {
  assert.deepEqual(['php@8.1', 'php@8.1.2', 'postgres@13.4'].map((x) => bacaBaris(x).pasti), [false, true, true])
})

test('susun: yang tidak terbaca dilaporkan', () => {
  const { daftar, gagal } = susun(['nginx@1.18.0', 'tidak-ada.json'])
  assert.deepEqual([daftar.length, gagal.length], [1, 1])
})

test('jumlah: yang belum pasti dipisah hanya kalau ada yang pasti kena', () => {
  const celah = [{ id: 'A' }, { id: 'B', ragu: true }]
  assert.deepEqual(jumlah({ status: 'kena', celah }), { pasti: 1, ragu: 1 })
  assert.deepEqual(jumlah({ status: 'mungkin', celah }), { pasti: 2, ragu: 0 })
  assert.match(tulis({ warnings: [], semua: [{ nama: 'php', versi: '8.1', status: 'kena', celah: celah.map((c) => ({ ...c, judul: 'J', sumber: 'x' })) }] }), /php 8\.1: 1 celah, 1 lagi perlu dicek manual/)
})

test('tulis: yang diserang lebih dulu, dan yang tidak pasti tidak disebut aman', () => {
  const c = (id, extra) => ({ id, severity: 'Sedang', score: 5, judul: 'Judul', sumber: 'https://x', ...extra })
  const teks = tulis({ warnings: ['CISA KEV sedang tidak bisa diakses'], semua: [
    { nama: 'a', versi: '1.0.0', status: 'kena', celah: [c('CVE-1')], target: '1.0.1' },
    { nama: 'b', versi: '1.0.0', status: 'kena', attack: true, celah: [c('CVE-2', { severity: 'Sedang', score: null }), c('CVE-3', { severity: 'Kritis', score: null }), c('CVE-4', { attack: true })], target: null },
    { nama: 'mysql', versi: '8.0.20', status: 'riset', celah: [] }, { nama: 'd\u001b[31m', versi: '2.0.0', status: 'bersih', celah: [] }
  ] })
  assert.ok(teks.indexOf('- b 1.0.0') < teks.indexOf('- a 1.0.0'))
  assert.ok(teks.indexOf('CVE-4') < teks.indexOf('CVE-3') && teks.indexOf('CVE-3') < teks.indexOf('CVE-2'))
  assert.match(teks, /mysql 8\.0\.20: tidak ada yang cocok, tapi belum bisa disebut aman/)
  assert.match(teks, /CATATAN\n- CISA KEV/)
  assert.doesNotMatch(teks, /\u001b/)
})

test('sumber yang gangguan: ditulis belum diperiksa, bukan tidak ada yang cocok', () => {
  const hasil = { warnings: ['NVD sedang tidak bisa diakses (HTTP 500)'], semua: [{ nama: 'mikrotik', versi: '7.1', status: 'riset', belum: true, celah: [] }] }
  assert.match(tulis(hasil), /mikrotik 7\.1: BELUM DIPERIKSA/)
  assert.doesNotMatch(tulis(hasil), /tidak ada yang cocok/)
  assert.match(rangkum(hasil, { judul: 'x', warna: false }), /mikrotik 7\.1 \(belum diperiksa, coba lagi nanti\)/)
})

test('getJson: kesalahan menyebut nama sumbernya dan lewat catat.kabar', async (t) => {
  const pesan = [], asli = catat.kabar
  t.after(() => { catat.kabar = asli })
  catat.kabar = (s) => pesan.push(s)
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }))
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const janji = assert.rejects(getJson('https://services.nvd.nist.gov/x', { tries: 2 }), /^Error: NVD sedang tidak bisa diakses \(HTTP 500\)$/)
  await new Promise((r) => setImmediate(r)); t.mock.timers.tick(2000)
  await janji
  assert.deepEqual(pesan, ['NVD sedang tidak bisa diakses (HTTP 500), dicoba lagi dalam 2 detik'])
})
