import { test } from 'node:test'
import assert from 'node:assert/strict'
import { baris, cekVersi, daftarProduk, periksa, samaProduk } from '../src/versi.js'
import { buildShare } from '../src/share.js'

const data = (d, ...versions) => [{ d, isi: versions.map((v) => baris({ status: 'affected', ...v })).filter(Boolean) }]
const uji = (d, pasangan) => { for (const [v, hasil] of Object.entries(pasangan)) assert.equal(cekVersi(d, v), hasil, `versi ${v}`) }

test('rentang biasa: batas "sebelum" tidak ikut, batas "sampai" ikut', () => {
  uji(data('u', { version: '7.0.0', lessThan: '7.24.5' }), { '6.49.10': 'aman', '7.0.0': 'kena', '7.9.2': 'kena', 'v7.24.4': 'kena', '7.24.5': 'aman', '7.100.0': 'aman' })
  uji(data('u', { version: '0', lessThanOrEqual: '7.23.6' }), { '7.23.6': 'kena', '7.23.7': 'aman' })
})

test('dua seri: versi yang sudah diperbaiki di seri lama tidak dianggap kena', () => {
  uji(data('?', { version: '0', lessThan: '12.68.0' }, { version: '13.0.0', lessThan: '13.29.0' }), { '12.70.0': 'aman', '12.10.0': 'kena', '13.5.0': 'kena', '13.29.0': 'aman' })
})

test('seri penuh dan bentuk GitHub', () => {
  uji(data('u', { version: '7.4.0', lessThan: '7.4.*' }), { '7.4.99': 'kena', '7.5.0': 'aman' })
  uji(data('u', { version: '9.0.x.x' }), { '9.0.2.0300': 'kena', '9.1.0.0': 'aman' })
  uji(data('?', { version: '>= 2.0.0, < 2.5.1' }), { '2.5.0': 'kena', '2.5.1': 'aman', '1.9.0': 'aman' })
})

test('kernel Linux: terdampak kecuali yang disebut aman', () => {
  uji(data('a', { version: '4.20' }, { status: 'unaffected', version: '0', lessThan: '4.20' },
    { status: 'unaffected', version: '6.6.165', lessThanOrEqual: '6.6.*' }, { status: 'unaffected', version: '7.4', lessThanOrEqual: '*' }),
  { '4.19.1': 'aman', '5.10.3': 'kena', '6.6.100': 'kena', '6.6.170': 'aman', '7.4.1': 'aman' })
})

test('yang meragukan dijawab "cek", bukan ditebak', () => {
  uji(data('a', { version: '7.0.0', lessThan: '7.24.5' }, { status: 'unaffected', version: '7.25rc1' }), { '7.23.1': 'kena', '7.25.0': 'cek' }) // CVE-2026-103903
  assert.equal(cekVersi([], '1.0.0'), 'cek')
  assert.equal(cekVersi(data('u', { version: '1.0', lessThan: '2.0' }), 'terbaru'), 'cek')
  assert.equal(cekVersi(data('?', { version: '9.18.1' }, { version: '9.18.2' }), '9.20.1'), 'cek') // daftar satuan belum tentu lengkap
  assert.equal(cekVersi(data('u', { version: '7.24.0', lessThan: '7.24.5' }), '7.24'), 'cek') // versinya kurang lengkap
  assert.equal(cekVersi(data('u', { version: 'before the March update' }), '3.1.0'), 'cek')
})

test('urutan versi: angka dibaca utuh, beta sebelum rilis, huruf tambahan sesudahnya', () => {
  uji(data('u', { version: '0', lessThan: '8.0 U3m' }), { '8.0 U3k': 'kena', '8.0 U3m': 'aman', '8.0 U2': 'kena' })
  uji(data('u', { version: '0', lessThan: '2.0.0' }), { '2.0.0-beta.1': 'kena', '1.10.0': 'kena', '2.0.0': 'aman' })
  uji(data('u', { version: '7.3.3-7015 and older versions' }), { '7.3.3-7013': 'kena', '7.3.3-7016': 'aman' })
})

test('produk: nama yang mirip digabung, yang berbeda tidak', () => {
  assert.ok(samaProduk('VMware vCenter', 'VMware vCenter Server'))
  assert.ok(!samaProduk('Fortinet FortiOS', 'Fortinet FortiWeb'))
  const r = data('u', { version: '1.0.0', lessThan: '2.0.0' })
  const items = [{ id: 'A', rentang: [['X Web', r]] }, { id: 'B', rentang: [['X OS', r]] }, { id: 'C', rentang: [['X OS Cloud', r], ['Lain', r]] }]
  assert.deepEqual(daftarProduk(items, { term: 'x', label: 'X' }), { utama: ['X OS', 'X Web'], lain: [] })
  assert.deepEqual(periksa(items, 'X OS', '1.5.0').map((c) => [c.id, c.hasil]), [['B', 'kena'], ['C', 'kena']])
})

test('pesan WhatsApp: tautan lokal tidak ikut dikirim', () => {
  const c = { id: 'CVE-1', judul: 'Celah', severity: 'Kritis', score: 9.8, attack: true, epss: null, published: '2026-12-01' }
  const pesan = (url) => buildShare({ label: 'MikroTik', verdict: '1 celah kritis', items: [c], url })
  assert.match(pesan('https://contoh.id/?cek=mikrotik'), /9,8, sudah dipakai menyerang\) CVE-1\n\nSelengkapnya: https:\/\/contoh\.id/)
  assert.doesNotMatch(pesan('http://192.168.1.5:3000/?cek=mikrotik'), /Selengkapnya/)
})

test('pilihan produk: buatan pihak lain dipisah, yang tidak terkait dihilangkan', () => {
  const items = (jumlah) => Object.entries(jumlah).flatMap(([nama, n]) => Array.from({ length: n }, () => ({ rentang: [[nama, []]] })))
  assert.deepEqual(daftarProduk(items({ GitLab: 9, 'Jenkins GitLab Branch Source Plugin': 1, 'zereight/gitlab-mcp': 2, backstage: 1 }), { term: 'gitlab', label: 'GitLab' }),
    { utama: ['GitLab'], lain: ['zereight/gitlab-mcp', 'Jenkins GitLab Branch Source Plugin'] })
  assert.deepEqual(daftarProduk(items({ 'F5 NGINX Open Source': 9, 'F5 NGINX Plus': 7, 'nginx-ui': 2 }), { term: 'nginx', label: 'nginx' }),
    { utama: ['F5 NGINX Open Source', 'F5 NGINX Plus', 'nginx-ui'], lain: [] })
  assert.deepEqual(daftarProduk(items({ stdlib: 3 }), { term: 'golang', label: 'Go' }), { utama: ['stdlib'], lain: [] })
})

test('rentang terbuka di samping versi perbaikan: yang sudah diperbarui tidak disebut kena', () => {
  const f5 = data('?', { version: '1.31.0', lessThan: '1.31.9' }, { version: '1.30.0', lessThan: '1.30.7' }, { version: '1.9.5', lessThan: '*' })
  uji(f5, { '1.18.0': 'kena', '1.30.6': 'kena', '1.30.7': 'aman', '1.30.9': 'aman', '1.31.8': 'kena', '1.31.9': 'aman', '1.32.0': 'aman', '1.9.4': 'aman', '1.30': 'cek' })
  uji(data('?', { version: '1.0.0', lessThan: '1.5.0' }, { version: '2.0.0', lessThan: '*' }), { '1.6.0': 'aman', '2.1.0': 'kena' })
})
