import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attackedIn, cleanTerm, enrich, latestAttacked, markRelevance, parseCve } from './lib.js'
import { rentang, skorTertinggi } from '../src/cve.js'
import { bacaProduk, bacaVektor, bacaVersi, ringkas } from './ringkas.js'

test('cleanTerm menerima nama stack dan menolak input aneh', () => {
  assert.equal(cleanTerm('  Windows   Server '), 'windows server')
  assert.equal(cleanTerm('c#'), 'c#')
  assert.equal(cleanTerm('<script>'), null)
  assert.equal(cleanTerm('a'), null)
  assert.equal(cleanTerm('x'.repeat(41)), null)
})

test('parseCve tahan data tanpa skor', () => {
  const c = parseCve({ cve: { id: 'CVE-1', published: '2026-12-01', descriptions: [] } })
  assert.equal(c.score, null)
  assert.equal(c.severity, 'Belum dinilai')
})

test('enrich menaruh yang sudah dieksploitasi paling atas', () => {
  const base = { published: '2026-12-01', description: '', severity: 'HIGH' }
  const out = enrich(
    [{ ...base, id: 'A', score: 9.8 }, { ...base, id: 'B', score: 5 }],
    new Map([['B', { dateAdded: '2026-12-02' }]]),
    new Map()
  )
  assert.deepEqual(out.map((c) => c.id), ['B', 'A'])
})

test('bacaVersi mengenali bentuk rentang yang dipakai NVD', () => {
  assert.equal(bacaVersi({ version: '0', lessThan: '1.2.3' }).teks, 'sebelum 1.2.3')
  assert.equal(bacaVersi({ version: '7.6.0', lessThanOrEqual: '7.6.4' }).teks, '7.6.0 sampai 7.6.4')
  assert.equal(bacaVersi({ version: '>= 13.0.0, < 13.41.0' }).teks, '13.0.0 sampai sebelum 13.41.0')
  assert.equal(bacaVersi({ version: '<= 3.1' }).teks, 'sampai 3.1')
  assert.equal(bacaVersi({ version: '*' }).teks, 'semua versi')
  assert.equal(bacaVersi({ version: 'n/a' }), null)
})

test('versi perbaikan hanya disebut kalau batasnya jelas', () => {
  assert.equal(bacaVersi({ version: '0', lessThan: '1.2.3' }).perbaikan, '1.2.3')
  assert.equal(bacaVersi({ version: '0', lessThanOrEqual: '1.2.3' }).perbaikan, undefined)
  assert.deepEqual(bacaVersi({ version: '7.4.0', lessThan: '7.4.*' }), { teks: '7.4.0 sampai seluruh 7.4.x' })
})

test('bacaProduk melewati produk yang tidak terdampak', () => {
  const data = (product, status) => ({ vendor: 'Acme', product, versions: [{ version: '1', status }] })
  const out = bacaProduk([{ affectedData: [data('Router', 'affected'), data('Switch', 'unaffected')] }])
  assert.deepEqual(out.map((p) => p.nama), ['Acme Router'])
})

test('bacaVektor membaca CVSS 2, 3, dan 4', () => {
  assert.match(bacaVektor('CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:U/C:H/I:N/A:N').cara, /jarak jauh.*tanpa perlu login.*dipancing/)
  assert.equal(bacaVektor('CVSS:4.0/AV:L/AC:L/AT:N/PR:L/UI:N/VC:N/VI:N/VA:H/SC:N/SI:N/SA:N').akibat, 'Penyerang bisa membuat layanan mati.')
  assert.match(bacaVektor('AV:N/AC:L/Au:N/C:P/I:P/A:N').akibat, /sebagian data/)
  assert.deepEqual(bacaVektor(undefined), { cara: null, akibat: null })
})

test('ringkas memilih CWE khusus, lalu petunjuk teks, lalu mengaku tidak tahu', () => {
  const cve = (cwe, value) => ({ descriptions: [{ lang: 'en', value }], weaknesses: [{ description: cwe.map((value) => ({ value })) }] })
  assert.equal(ringkas(cve(['CWE-20', 'CWE-89'], '')).istilah, 'SQL injection, CWE-89')
  assert.equal(ringkas(cve(['CWE-20'], 'allows path traversal')).istilah, 'Path traversal')
  assert.equal(ringkas(cve(['CWE-703'], '')).istilah, null)
})

test('markRelevance membedakan produk terdampak dari yang hanya menyebut nama', () => {
  const cve = (nama, exploited = null) => ({ produk: [{ nama }], exploited })
  const out = markRelevance([cve('MikroTik RouterOS', {}), cve('Linux', {})], { term: 'mikrotik', label: 'MikroTik' })
  assert.deepEqual(out.map((c) => [c.about, c.attack]), [[true, true], [false, false]])
  assert.equal(markRelevance([cve('nodejs/node')], { term: 'node.js', label: 'Node.js' })[0].about, true)
  assert.equal(markRelevance([cve('stdlib', {})], { term: 'golang', label: 'Go' })[0].attack, true)
})

test('teks untuk AI: urut, terbatas, dan tidak menyuruh menebak', async () => {
  const { buildPrompt } = await import('../src/prompt.js')
  const cve = (n, extra) => ({ id: `CVE-${n}`, published: '2026-12-01', severity: 'Tinggi', score: 8, epss: 0.01, judul: 'Judul', arti: 'Arti.', cara: null, produk: [{ nama: 'X', versi: 'sebelum 2', perbaikan: ['2'] }], produkLain: 0, ...extra })
  const items = [...Array.from({ length: 12 }, (_, i) => cve(i)), cve('SERANG', { attack: true, exploited: {} })]
  const chat = buildPrompt({ label: 'nginx', items, version: '1.0' })
  assert.match(chat, /1\. CVE-SERANG \[SUDAH DIPAKAI MENYERANG/)
  assert.match(chat, /10 paling mendesak dari 13/)
  assert.match(chat, /Versi yang saya pakai: 1\.0/)
  assert.match(chat, /Diperbaiki mulai: X 2/)
  assert.match(chat, /Jangan mengubah file .* sebelum saya setujui/)
  const tanpaVersi = buildPrompt({ label: 'nginx', items })
  assert.match(tanpaVersi, /cari sendiri dan sebutkan dari mana/)
  assert.match(tanpaVersi, /cara mengecek versi nginx/)
})

test('latestAttacked: terbaru dulu, satu per teknologi, cocok per kata utuh', () => {
  const list = [
    { id: 'A', nama: 'Broadcom VMware vCenter', dateAdded: '2026-12-15' }, { id: 'B', nama: 'Broadcom VMware ESX', dateAdded: '2026-12-30' },
    { id: 'C', nama: 'Vercel Next.js', dateAdded: '2026-12-16' }, { id: 'D', nama: 'Revue Editor', dateAdded: '2026-12-31' }
  ]
  const catalog = ['vue', 'next.js', 'vmware', 'laravel'].map((term) => ({ term }))
  assert.deepEqual(latestAttacked(list, catalog, 4), [{ term: 'vmware', date: '2026-12-30' }, { term: 'next.js', date: '2026-12-16' }])
  assert.equal(latestAttacked(list, catalog, 1).length, 1)
  assert.deepEqual(attackedIn(list, 'vmware').map((v) => v.id), ['A', 'B'])
})

test('rentang: satu baris per rentang, versi satuan digabung', () => {
  assert.deepEqual(rentang('8.0.0, 7.6.0 sampai 7.6.5, dan 7.4.0 sampai 7.4.7'), ['7.6.0 sampai 7.6.5', '7.4.0 sampai 7.4.7', '8.0.0'])
  assert.deepEqual(rentang('3.0, 4.x, 5.0.x, dan 5.2'), ['3.0, 4.x, 5.0.x, 5.2'])
  assert.deepEqual(rentang('sampai 7.23.6 dan 7.24.0 sampai 7.24.5'), ['sampai 7.23.6', '7.24.0 sampai 7.24.5'])
  assert.deepEqual(rentang('60 versi, antara lain 7.1, 7.2, dan 7.3'), ['60 versi, antara lain 7.1, 7.2, dan 7.3'])
})

test('laporan cetak: skor tertinggi dulu, seri didahulukan yang sudah diserang', () => {
  const c = (id, score, severity, attack = false) => ({ id, score, severity, attack, epss: null })
  const urut = [c('A', 2.7, 'Rendah', true), c('B', 9.8, 'Kritis'), c('C', null, 'Kritis'), c('D', 9.8, 'Kritis', true), c('E', null, 'Belum dinilai'), c('F', 8.8, 'Tinggi')].sort(skorTertinggi)
  assert.equal(urut.map((x) => x.id).join(''), 'DBCFAE')
})
