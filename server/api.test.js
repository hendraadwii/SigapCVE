import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GET, POST } from '../api/index.js'
import { bacaJson, jawab, MAX_BODY } from './api.js'

const cari = (q) => new URLSearchParams(q)

test('permintaan yang salah ditolak dengan pesan yang jelas', async () => {
  assert.equal((await jawab('cves', cari('q=x'))).status, 400)
  assert.equal((await jawab('versi', cari('q=nginx&versi=abc'))).status, 400)
  assert.equal((await jawab('proyek', cari(''))).status, 400) // tanpa POST
  // Kiriman yang bentuknya aneh tidak boleh mematikan server.
  for (const isi of [null, 1, [], {}, { eko: 'npm' }, { eko: 'npm', paket: [{ nama: 'a' }] }, { eko: 'npm', paket: [null, 1] }, { eko: 'npm', paket: [[{ toString: 1 }, '1']] }]) {
    assert.equal((await jawab('proyek', cari(''), async () => isi)).status, 400, JSON.stringify(isi))
  }
  for (const nama of ['kunjungan', 'constructor', '', null]) assert.equal((await jawab(nama, cari(''))).status, 404)
})

test('isi yang rusak atau terlalu besar tidak dibaca', () => {
  assert.deepEqual(bacaJson('{"a":1}'), { a: 1 })
  assert.equal(bacaJson('{'), null)
  assert.equal(bacaJson(`"${'a'.repeat(MAX_BODY)}"`), null)
})

test('pintu Vercel memakai jawaban yang sama, dan kesalahan tidak ikut disimpan', async () => {
  const a = await GET(new Request('https://contoh.test/api?alamat=cves&q=x'))
  assert.equal(a.status, 400)
  assert.equal(a.headers.get('cache-control'), 'no-store')
  assert.match((await a.json()).error, /2-40 karakter/)
  const b = await POST(new Request('https://contoh.test/api?alamat=proyek', { method: 'POST', body: '{' }))
  assert.equal(b.status, 400)
})
