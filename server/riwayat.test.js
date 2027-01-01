import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CATALOG } from '../src/tech.js'
import { batasVersi, gabungRiwayat, produkSama, RIWAYAT } from '../src/riwayat.js'
import { susunRiwayat } from './riwayat.js'

test('batasVersi: versi pendek menjadi rentang, versi lengkap tetap', () => {
  const uji = { '1.18.0': ['1.18.0'], 'v8.1': ['8.1.0', '8.1.99999'], 8: ['8.0.0', '8.99999.99999'], '8.1.x': ['8.1.0', '8.1.99999'], '3.0.0-beta.1': ['3.0.0-beta.1'] }
  for (const [v, hasil] of Object.entries(uji)) assert.deepEqual(batasVersi(v), hasil, v)
  for (const v of ['', 'terbaru', '1.0;x']) assert.equal(batasVersi(v), null, v)
})

test('peta riwayat memakai kata kunci yang ada di katalog', () => {
  const ada = new Set(CATALOG.map((t) => t.term))
  assert.deepEqual(Object.keys(RIWAYAT).filter((t) => !ada.has(t)), [])
})

test('produkSama: plugin tidak dianggap teknologi utamanya', () => {
  const wp = produkSama('wordpress', 'WordPress')
  assert.deepEqual([wp('WordPress'), wp('WordPress Popular Posts')], [true, false])
  assert.ok(produkSama('nginx', 'nginx')('F5 NGINX Open Source'))
  assert.ok(!produkSama('nginx', 'nginx')('F5 NGINX Plus'))
})

test('susunRiwayat: yang hanya mengenai sebagian seri perlu dicek manual', () => {
  const c = (id, perbaikan = null) => ({ id, attack: false, perbaikan, published: '2024-03-06' })
  const r = susunRiwayat([{ celah: [c('CVE-2021-1', '8.1.5'), c('CVE-2022-2', '8.2.0')] }, { celah: [c('CVE-2022-2', '8.2.0')] }], 'PHP', 'Bitnami')
  assert.deepEqual(r.map((x) => [x.id, x.hasil, x.tahun, x.produk[0].perbaikan]), [['CVE-2021-1', 'cek', '2021', ['8.1.5']], ['CVE-2022-2', 'kena', '2022', ['8.2.0']]])
  assert.equal(susunRiwayat([{ celah: [c('CVE-1')] }], 'x', 'npm')[0].hasil, 'kena')
})

test('gabungRiwayat: yang sudah dinilai tidak jadi meragukan lagi, yang baru tetap ikut', () => {
  const r = gabungRiwayat({ items: [{ id: 'A' }], diketahui: ['A', 'B'] }, [{ id: 'A', hasil: 'kena' }, { id: 'B', hasil: 'cek' }, { id: 'C', hasil: 'cek' }, { id: 'D', hasil: 'kena' }, { id: 'E', hasil: 'aman' }])
  assert.deepEqual(r.map((x) => x.id), ['A', 'C', 'D'])
})
