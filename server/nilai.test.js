import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pilihVektor } from './osv.js'
import { nilaiVersi } from '../src/nilai.js'
import { baru, bersihkan } from '../src/saya.js'

const celah = (id, nama, sampai, x = {}) => ({ id, about: true, attack: false, score: 7, epss: 0, published: '2026-12-01', rentang: [[nama, [{ d: 'u', isi: [['a', '', '<', sampai]] }]]], ...x })
const data = (...items) => ({ items, warnings: [] })
const lama = (x = {}) => ({ items: [], diketahui: [], target: null, sisa: false, warnings: [], ...x })

test('nilaiVersi: riwayat lengkap digabung dengan celah terbaru', () => {
  const r = nilaiVersi({ term: 'nginx', produk: 'nginx', versi: '1.18.0', data: data(celah('CVE-2026-2', 'F5 NGINX Open Source', '1.31.0')), lama: lama({ items: [{ ...celah('CVE-2021-1', 'nginx', '1.20.1', { attack: true }), hasil: 'kena' }], target: '1.30.9' }) })
  assert.deepEqual([r.kena, r.cek, r.danger, r.target, r.targetKena], [2, 0, true, '1.30.9', true])
  assert.equal(r.celah[0].id, 'CVE-2021-1')
  assert.match(r.note, /walau versi itu pun masih punya celah/)
})

test('nilaiVersi: produk lain dari vendor yang sama tidak ikut dihitung', () => {
  const nilai = (term, label, ...nama) => nilaiVersi({ term, produk: label, versi: '2.0.0', data: data(...nama.map((n, i) => celah(`CVE-${i}`, n, '9.0.0'))), lama: lama() }).kena
  assert.equal(nilai('postgresql', 'PostgreSQL', 'PostgreSQL', 'PostgreSQL psqlODBC'), 1)
  assert.equal(nilai('jenkins', 'Jenkins', 'Jenkins', 'Jenkins Git Plugin', 'Jenkins Project Jenkins'), 2)
})

test('nilaiVersi: gagal tidak pernah terbaca aman', () => {
  const r = nilaiVersi({ term: 'nginx', produk: 'nginx', versi: '1.18.0', data: data(), lama: { error: 'x' } })
  assert.deepEqual([r.text, r.error], ['Belum bisa diperiksa', 'x'])
  assert.equal(nilaiVersi({ term: 'mikrotik', produk: 'MikroTik RouterOS', versi: '7.1', data: { error: 'y' } }).error, 'y')
  const sebagian = nilaiVersi({ term: 'nginx', produk: 'nginx', versi: '1.18.0', data: { error: 'NVD mati' }, lama: lama() })
  assert.match(sebagian.note, /Celah terbaru dari NVD belum ikut diperiksa/)
})

test('nilaiVersi: tanpa riwayat lengkap, batasannya disebutkan', () => {
  const r = nilaiVersi({ term: 'mikrotik', produk: 'MikroTik RouterOS', versi: '7.30.0', data: data(celah('CVE-1', 'MikroTik RouterOS', '7.24.5')) })
  assert.equal(r.text, 'Tidak ada celah baru untuk versi Anda')
  assert.match(r.note, /Yang lebih lama belum diperiksa/)
})

test('daftar simpanan: isi yang rusak dan kembar dibuang, celah baru dihitung', () => {
  const x = { term: 'nginx', produk: 'nginx', versi: '1.18.0', tahu: ['A'] }
  assert.deepEqual(bersihkan([x, { ...x }, null, { term: 'php' }, { ...x, versi: 'terbaru' }]), [x])
  assert.deepEqual(bersihkan('rusak'), [])
  assert.equal(baru(x, [{ id: 'A' }, { id: 'B' }]), 1)
  assert.equal(baru({ ...x, tahu: null }, [{ id: 'A' }]), 0)
})

test('pilihVektor: vektor tanpa dampak tidak menjadi skor 0', () => {
  const v3 = (isi) => ({ type: 'CVSS_V3', score: `CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/${isi}` })
  const v4 = { type: 'CVSS_V4', score: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:H/VA:N/SC:N/SI:N/SA:N' }
  assert.equal(pilihVektor([v3('C:N/I:N/A:N'), v4]), v4.score)
  assert.equal(pilihVektor([v4, v3('C:N/I:H/A:N')]), v3('C:N/I:H/A:N').score)
  assert.equal(pilihVektor([v3('C:N/I:N/A:N')]), undefined)
  assert.equal(pilihVektor(), undefined)
})
