import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bacaFile, batasBawah, CONTOH, perintah } from '../src/paket.js'
import { gabungCelah, perbaikan, skorCvss3, susunLibrary } from './osv.js'
import { bersihkan } from './proyek.js'

test('batasBawah: versi pasti dan rentang dibedakan', () => {
  const uji = { '1.2.3': ['1.2.3', true], '==2.19.0': ['2.19.0', true], '^1.2.3': ['1.2.3', false], '~=2.0': ['2.0', false], '>=1.0 <2.0': ['1.0', false], '4.x': ['4', false], '^10.0|^11.0': ['10.0', false], 'v3.1.0': ['3.1.0', true], '1.0.0-beta.2': ['1.0.0-beta.2', true] }
  for (const [tulisan, [versi, pasti]] of Object.entries(uji)) assert.deepEqual(batasBawah(tulisan), { versi, pasti }, tulisan)
  for (const x of ['*', 'latest', 'git+https://x.y/z.git', 'workspace:*', 'file:../a', '<2.0', 'dev-main', undefined]) assert.equal(batasBawah(x), null, String(x))
})

test('bacaFile mengenali lima jenis file', () => {
  assert.deepEqual([bacaFile(CONTOH).file, bacaFile(CONTOH).paket.length], ['package.json', 4])
  const lock = bacaFile(JSON.stringify({ lockfileVersion: 3, packages: { '': { dependencies: { a: '^1.0.0' } }, 'node_modules/a': { version: '1.4.0' }, 'node_modules/a/node_modules/@b/c': { version: '2.0.0', dev: true }, 'packages/lokal': { version: '0.0.1' }, 'node_modules/lokal': { link: true } } }))
  assert.deepEqual(lock.paket.map((p) => [p.nama, p.versi, p.langsung, p.dev]), [['a', '1.4.0', true, false], ['@b/c', '2.0.0', false, true]])
  const lama = bacaFile(JSON.stringify({ lockfileVersion: 1, dependencies: { a: { version: '1.0.0', dependencies: { b: { version: '2.0.0' } } } } }))
  assert.deepEqual(lama.paket.map((p) => p.nama), ['a', 'b'])
  const composer = bacaFile(JSON.stringify({ require: { php: '^8.2', 'ext-json': '*', 'laravel/framework': '^10.0' } }))
  assert.deepEqual([composer.eko, composer.paket.map((p) => p.nama)], ['Packagist', ['laravel/framework']])
  assert.equal(bacaFile(JSON.stringify({ packages: [{ name: 'x/y', version: 'v1.2.0' }, { name: 'x/z', version: 'dev-main' }] })).lewati, 1)
  const pip = bacaFile('# catatan\nDjango==3.2.0\nrequests[socks]>=2.19,<3 ; python_version > "3"\nflask\n-r lain.txt\n')
  assert.deepEqual([pip.file, pip.paket.map((p) => `${p.nama} ${p.versi} ${p.pasti}`), pip.lewati], ['requirements.txt', ['Django 3.2.0 true', 'requests 2.19 false'], 1])
})

test('bacaFile menolak yang bukan file proyek', () => {
  for (const x of ['', '{"a": 1', '{"a": 1}', 'halo ini bukan file proyek', '<html></html>']) assert.throws(() => bacaFile(x), Error, x)
})

test('skor CVSS 3 sesuai contoh resmi', () => {
  const uji = { 'AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H': 9.8, 'AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H': 10, 'AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N': 6.1, 'AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H': 7.5, 'AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H': 7.8, 'AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N': 0 }
  for (const [v, skor] of Object.entries(uji)) assert.equal(skorCvss3(`CVSS:3.1/${v}`), skor, v)
  assert.equal(skorCvss3('CVSS:4.0/AV:N/AC:L'), null)
})

const django = { id: 'PYSEC-1', aliases: ['CVE-1', 'GHSA-1'], published: '2021-06-08', affected: [{ package: { name: 'django', ecosystem: 'PyPI' }, ranges: [{ type: 'ECOSYSTEM', events: [{ introduced: '0' }, { fixed: '2.2.24' }, { introduced: '3.0' }, { fixed: '3.1.12' }, { introduced: '3.2' }, { fixed: '3.2.4' }] }] }] }

test('perbaikan dipilih dari seri yang sama', () => {
  assert.equal(perbaikan(django, 'Django', '3.2.0', 'PyPI'), '3.2.4')
  assert.equal(perbaikan(django, 'Django', '3.1.1', 'PyPI'), '3.1.12')
  assert.equal(perbaikan(django, 'Django', '2.0', 'PyPI'), '2.2.24')
  assert.equal(perbaikan(django, 'lain', '2.0', 'PyPI'), null)
})

test('celah dengan beberapa nomor digabung, dan target memakai perbaikan tertinggi', () => {
  const ghsa = { ...django, id: 'GHSA-1', aliases: ['CVE-1'], database_specific: { severity: 'MODERATE', cwe_ids: ['CWE-22'] } }
  const lain = { id: 'GHSA-2', published: '2022-01-01', database_specific: { severity: 'CRITICAL' }, affected: [{ package: { name: 'django', ecosystem: 'PyPI' }, ranges: [{ type: 'ECOSYSTEM', events: [{ introduced: '0' }, { fixed: '3.2.15' }] }] }] }
  const celah = gabungCelah([django, ghsa, lain, { ...lain, id: 'GHSA-3', withdrawn: '2022' }], { nama: 'Django', versi: '3.2.0' }, 'PyPI')
  assert.deepEqual(celah.map((c) => [c.id, c.severity]), [['CVE-1', 'Sedang'], ['GHSA-2', 'Kritis']])
  const lib = susunLibrary({ nama: 'Django', versi: '3.2.0' }, celah.map((c) => ({ ...c, attack: false, epss: null })))
  assert.deepEqual([lib.target, lib.severity, lib.celah[0].id], ['3.2.15', 'Kritis', 'GHSA-2'])
})

test('perintah pembaruan sesuai jenis proyek', () => {
  const p = { nama: 'axios', target: '1.8.2', langsung: true }
  assert.equal(perintah(p, 'npm'), 'npm install axios@1.8.2')
  assert.equal(perintah({ ...p, langsung: false }, 'npm'), 'npm update axios')
  assert.equal(perintah({ ...p, target: null }, 'npm'), null)
})

test('server hanya meneruskan nama dan versi yang wajar', () => {
  assert.equal(bersihkan({ eko: 'lain', paket: [['a', '1.0']] }), null)
  assert.deepEqual(bersihkan({ eko: 'npm', paket: [['@vue/core', '3.0.0'], ['a b', '1.0'], ['x', 'latest'], null].filter(Boolean) }).paket, [{ nama: '@vue/core', versi: '3.0.0' }])
})
