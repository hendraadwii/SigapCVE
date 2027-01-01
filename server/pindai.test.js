import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bacaCdn, bacaDump, bacaImage, bacaProyek, bacaSpanduk, pindai } from './pindai.js'
import { barisTunggu, rangkum, untukAi } from './tampil.js'

const ringkas = (list) => list.map((p) => `${p.nama}@${p.versi}`)

test('file lock berbagai bahasa', () => {
  const uji = {
    'yarn.lock': ['"@a/b@^1.0.0", "@a/b@^1.1.0":\n  version "1.2.3"\n  resolved "x"\n\nleft-pad@^1.0.0:\n  version "1.3.0"\n', ['@a/b@1.2.3', 'left-pad@1.3.0']],
    'pnpm-lock.yaml': ["packages:\n\n  '@a/b@1.2.3':\n    resolution: {}\n\n  lodash@4.17.15(x@1.0.0):\n    resolution: {}\n", ['@a/b@1.2.3', 'lodash@4.17.15']],
    'Cargo.lock': ['[[package]]\nname = "time"\nversion = "0.1.42"\n', ['time@0.1.42']],
    'go.mod': ['module x.y/z\n\ngo 1.18\n\nrequire (\n\tgolang.org/x/crypto v0.1.0 // indirect\n)\nreplace a.b/c => d.e/f v1.0.0\n', ['golang.org/x/crypto@0.1.0', 'golang@1.18']],
    'Gemfile.lock': ['GEM\n  specs:\n    rails (5.2.0)\n      rack (>= 1)\n', ['rails@5.2.0']],
    'pom.xml': ['<properties><log4j.version>2.14.0</log4j.version></properties><dependency><groupId>o.a</groupId><artifactId>log4j-core</artifactId><version>${log4j.version}</version></dependency>', ['o.a:log4j-core@2.14.0']],
    'app.csproj': ['<PackageReference Include="Newtonsoft.Json" Version="12.0.1" />', ['Newtonsoft.Json@12.0.1']],
    'Pipfile.lock': ['{"default":{"django":{"version":"==3.2.0"}}}', ['django@3.2.0']]
  }
  for (const [nama, [teks, hasil]] of Object.entries(uji)) assert.deepEqual(ringkas(bacaProyek(nama, teks)), hasil, nama)
  assert.equal(bacaProyek('tsconfig.json', '{}'), null)
})

test('image Docker: tag pendek tidak pasti, image buatan sendiri dilewati', () => {
  const r = bacaImage('FROM --platform=linux/amd64 php:8.1-fpm AS a\nFROM node:latest\n  image: postgres:13.4\n  image: "perusahaan/app:1.0.0"\n')
  assert.deepEqual(r.map((p) => [p.nama, p.versi, p.pasti]), [['php', '8.1', false], ['postgresql', '13.4', true]])
})

test('library yang disalin atau lewat CDN', () => {
  assert.deepEqual(ringkas(bacaSpanduk('/*! jQuery v3.3.1 | (c) JS Foundation')), ['jquery@3.3.1'])
  assert.deepEqual(ringkas(bacaCdn('<script src="https://cdn.jsdelivr.net/npm/vue@2.6.0/dist/vue.js"></script><link href="//cdnjs.cloudflare.com/ajax/libs/twitter-bootstrap/3.3.7/css/x.css">')), ['vue@2.6.0', 'bootstrap@3.3.7'])
})

test('dump database dibaca, tapi tidak dianggap pasti', () => {
  assert.deepEqual(bacaDump('-- Server version:    10.4.11-MariaDB - x').map((p) => [p.nama, p.versi, p.pasti]), [['mariadb', '10.4.11', false]])
  assert.deepEqual(ringkas(bacaDump('-- Server version: 5.7.33 - MySQL Community\n-- PHP Version: 7.4.1')), ['mysql@5.7.33', 'php@7.4.1'])
})

test('pindai: file lock didahulukan, node_modules dan .env tidak dibaca', async () => {
  const akar = mkdtempSync(join(tmpdir(), 'sigap-'))
  try {
    const tulis = (f, isi) => writeFileSync(join(akar, f), isi)
    mkdirSync(join(akar, 'node_modules')); mkdirSync(join(akar, 'paket'))
    tulis('package.json', '{"dependencies":{"a":"^1.0.0"}}')
    tulis('paket/package.json', '{"dependencies":{"a":"^1.0.0"}}')
    tulis('package-lock.json', JSON.stringify({ lockfileVersion: 3, packages: { '': { dependencies: { a: '^1.0.0' } }, 'node_modules/a': { version: '1.4.0' } } }))
    tulis('node_modules/jquery.js', '/*! jQuery v1.0.0 */')
    tulis('.env', 'image: nginx:1.0.0')
    tulis('index.php', '<?php')
    const r = await pindai(akar)
    assert.deepEqual(ringkas(r.daftar.filter((p) => p.eko)), ['a@1.4.0'])
    assert.ok(!r.daftar.some((p) => p.nama === 'nginx'))
    assert.ok(r.tanpaVersi.includes('php') || r.daftar.some((p) => p.nama === 'php'))
  } finally { rmSync(akar, { recursive: true }) }
})

test('rangkum: yang belum pasti tidak dihitung aman', () => {
  const teks = rangkum({ warnings: [], semua: [{ nama: 'a', versi: '1.0.0', status: 'kena', attack: true, celah: [{}], target: '1.0.1', dari: ['x.lock'] }, { nama: 'mysql', versi: '8.0.20', status: 'riset', celah: [] }, { nama: 'b', versi: '1.0.0', status: 'bersih', celah: [] }] }, { judul: 'uji', tanpaVersi: ['php'], warna: false })
  for (const pola of [/1 sudah dipakai menyerang/, /Masih ada celah: 1\n {2}a 1\.0\.0 {2}sudah dipakai menyerang/, /→ 1\.0\.1/, /Belum bisa dipastikan: 2\n {2}mysql 8\.0\.20\n {2}php/, /Tidak ada celah tercatat: 1/]) assert.match(teks, pola)
})

test('untukAi: berisi temuan yang sama, dibatasi, dan kosong kalau tidak ada temuan', () => {
  const c = (id, severity) => ({ id, severity, score: null })
  const teks = untukAi({ semua: [
    { nama: 'b', versi: '2.0.0', status: 'kena', severity: 'Tinggi', celah: [c('CVE-9', 'Tinggi')], target: null },
    { nama: 'a\u001b[31m', versi: '1.0.0', status: 'kena', severity: 'Kritis', attack: true, celah: [c('CVE-4', 'Rendah'), c('CVE-1', 'Kritis'), c('CVE-2', 'Kritis'), c('CVE-3', 'Tinggi')], target: '1.0.1', dari: ['x.lock', 'y.lock'] },
    { nama: 'mysql', versi: '8.0.20', status: 'riset', celah: [] }
  ] }, { tanpaVersi: ['php'] })
  assert.match(teks, /- a\[31m 1\.0\.0 \(x\.lock dan 1 file lain\): kritis, 4 celah, SUDAH DIPAKAI MENYERANG, perbarui ke 1\.0\.1, contoh: CVE-1, CVE-2, CVE-3\n- b 2\.0\.0: tinggi, 1 celah, versi perbaikan tidak tercatat, contoh: CVE-9/)
  assert.match(teks, /Belum bisa dipastikan: mysql 8\.0\.20, php \(versinya tidak ketemu\)/)
  assert.doesNotMatch(teks, /\u001b/)
  const banyak = Array.from({ length: 35 }, (_, i) => ({ nama: `p${i}`, versi: '1.0.0', status: 'kena', severity: 'Sedang', celah: [c('CVE-1', 'Sedang')], target: '2.0.0' }))
  assert.match(untukAi({ semua: banyak }), /dan 5 lagi, lihat dengan --detail/)
  assert.equal(untukAi({ semua: [{ nama: 'z', versi: '1.0.0', status: 'bersih', celah: [] }] }), null)
})

test('barisTunggu: bergerak dan tidak pernah selebar terminal', () => {
  assert.equal(barisTunggu('Sedang memeriksa', 12.3), '- Sedang memeriksa (12 detik)')
  assert.notEqual(barisTunggu('a', 1)[0], barisTunggu('a', 1.13)[0])
  for (const kolom of [5, 20, 40, 80]) assert.ok(barisTunggu('x'.repeat(200), 125, kolom).length < kolom)
  assert.match(barisTunggu('x'.repeat(200), 125, 40), / \(125 detik\)$/)
})
