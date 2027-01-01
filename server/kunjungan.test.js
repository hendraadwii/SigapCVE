import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { dariTautan, keTautan } from '../src/saya.js'
import { hariWib, layak, penghitung } from './kunjungan.js'

const HP = 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile Safari/537.36'

test('layak: komputer sendiri, bot, dan situs lain tidak dihitung', () => {
  assert.ok(layak({ host: 'sigapcve.contoh.id', 'user-agent': HP, 'sec-fetch-site': 'same-origin' }))
  assert.ok(layak({ host: 'sigapcve.contoh.id', 'user-agent': HP }))
  for (const h of [{ host: 'localhost:3000' }, { host: '127.0.0.1:5173' }, { host: '192.168.1.5:3000' }, { 'user-agent': 'Googlebot/2.1' }, { 'user-agent': '' }, { 'sec-fetch-site': 'cross-site' }]) {
    assert.ok(!layak({ host: 'sigapcve.contoh.id', 'user-agent': HP, ...h }), JSON.stringify(h))
  }
})

test('penghitung: tersimpan, bersamaan tetap tepat, dibatasi per menit, file rusak tidak ditimpa', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sigapcve-'))
  try {
    const file = pathToFileURL(join(dir, 'data', 'kunjungan.json'))
    const p = penghitung(file), t = Date.parse('2027-01-01T18:00:00Z')
    assert.equal(await p.total(), 0)
    await Promise.all(Array.from({ length: 20 }, () => p.tambah(t)))
    assert.equal(hariWib(t), '2027-01-02')
    assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { hari: { '2027-01-02': 20 } })
    assert.equal(await penghitung(file).total(), 20)
    await Promise.all(Array.from({ length: 80 }, () => p.tambah(t)))
    assert.equal(await p.total(), 60)
    assert.equal(await p.tambah(t + 60_000), 61)
    await writeFile(file, 'rusak')
    await assert.rejects(penghitung(file).tambah(t))
    assert.equal(await readFile(file, 'utf8'), 'rusak')
  } finally { await rm(dir, { recursive: true }) }
})

test('tautan daftar: bolak-balik sama, isi yang aneh dibuang', () => {
  const list = [{ term: 'apache http server', produk: 'Apache HTTP Server', versi: '2.4.10' }, { term: 'cisco', produk: 'Cisco A|B (X) & Y', versi: '7.1' }]
  assert.deepEqual(dariTautan(keTautan(list)), list.map((x) => ({ ...x, tahu: null })))
  assert.deepEqual(dariTautan('#x=nginx|terbaru|nginx&x=rusak&y=1'), [])
  assert.deepEqual(dariTautan(''), [])
})
