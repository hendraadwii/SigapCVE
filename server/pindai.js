// Membaca satu folder proyek: library dari file lock, teknologi dari kode, lalu versi yang terpasang di komputer ini.
import { execFile } from 'node:child_process'
import { existsSync, openSync, readSync, closeSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, delimiter, dirname, extname, isAbsolute, join, relative } from 'node:path'
import { bacaFile, batasBawah } from '../src/paket.js'

const LEWATI = new Set(['node_modules', 'bower_components', 'dist', 'build', 'out', 'target', 'coverage', 'venv', 'env', '__pycache__', 'site-packages', 'Pods', 'bin', 'obj'])
const DALAM = 8, MAKS_FILE = 30_000, MAKS_BACA = 3000, MAKS_UKURAN = 20 * 1024 * 1024

export function jelajah(akar) {
  const hasil = []
  const masuk = (dir, dalam) => {
    let isi
    try { isi = readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const x of isi) {
      if (hasil.length >= MAKS_FILE) return
      const jalur = join(dir, x.name)
      if (x.isFile()) hasil.push(jalur)
      else if (x.isDirectory() && dalam < DALAM && !x.name.startsWith('.') && !LEWATI.has(x.name) && !(x.name === 'vendor' && existsSync(join(jalur, 'autoload.php')))) masuk(jalur, dalam + 1)
    }
  }
  masuk(akar, 0)
  return hasil
}

function awal(jalur, panjang) {
  const f = openSync(jalur, 'r')
  try { const b = Buffer.alloc(panjang); return b.toString('utf8', 0, readSync(f, b, 0, panjang, 0)) } finally { closeSync(f) }
}

const semua = (teks, pola, eko, lebih = {}) => [...teks.matchAll(pola)].map((m) => ({ eko, nama: m[1], versi: m[2], pasti: true, ...lebih }))
const toml = (eko) => (t) => semua(t, /\[\[package\]\]\r?\nname = "([^"]+)"\r?\nversion = "(\d[^"]*)"/g, eko)

function pom(teks) {
  const sifat = Object.fromEntries([...teks.matchAll(/<([\w.-]+)>\s*(\d[^<\s]*)\s*<\/\1>/g)].map((m) => [m[1], m[2]]))
  return [...teks.matchAll(/<(dependency|parent|plugin)>([\s\S]*?)<\/\1>/g)].flatMap(([, , blok]) => {
    const ambil = (n) => new RegExp(`<${n}>\\s*([^<\\s]+)\\s*</${n}>`).exec(blok)?.[1]
    const versi = ambil('version')?.replace(/^\$\{(.+)\}$/, (_, k) => sifat[k] ?? '')
    return ambil('groupId') && /^\d/.test(versi ?? '') ? [{ eko: 'Maven', nama: `${ambil('groupId')}:${ambil('artifactId')}`, versi, pasti: true }] : []
  })
}

// File selain yang sudah bisa dibaca bacaFile().
const PEMBACA = {
  'yarn.lock': (t) => semua(t, /^"?((?:@[^/"\s]+\/)?[^@"\s]+)@[^\n]*:\r?\n(?:  [^\n]*\n)*?  version:? "?(\d[^"\s]*)/gm, 'npm'),
  'pnpm-lock.yaml': (t) => [...semua(t, /^  '?\/?((?:@[^/'\s]+\/)?[^@/'\s]+)@(\d[^'():\s]*)/gm, 'npm'), ...semua(t, /^  \/((?:@[^/\s]+\/)?[^/@\s]+)\/(\d[^_:\s]*)/gm, 'npm')],
  'bun.lock': (t) => semua(t, /\["((?:@[^/"]+\/)?[^@"]+)@(\d[^"]*)"/g, 'npm'),
  'Cargo.lock': toml('crates.io'), 'poetry.lock': toml('PyPI'), 'uv.lock': toml('PyPI'),
  'Pipfile.lock': (t) => { const d = JSON.parse(t); return ['default', 'develop'].flatMap((k) => Object.entries(d[k] ?? {}).map(([nama, p]) => ({ eko: 'PyPI', nama, versi: p.version?.replace(/^==/, ''), pasti: true, dev: k === 'develop' }))) },
  'go.mod': (t) => [
    ...semua(t.replace(/^\s*(replace|exclude|retract)\s*(\([\s\S]*?\)|.*)/gm, ''), /^\s*(?:require\s+)?([\w.-]+\.[\w-]+(?:\/\S+)?)\s+v(\d\S*)/gm, 'Go'),
    ...semua(t, /^(go) (\d+\.\d+(?:\.\d+)?)/gm, null, { nama: 'golang', pasti: false })],
  'Gemfile.lock': (t) => semua(t, /^ {4}([\w.-]+) \((\d[^)]*)\)/gm, 'RubyGems'),
  'pubspec.lock': (t) => semua(t, /^  (\w+):\r?\n(?:    [^\n]*\n)*?    version: "(\d[^"]*)"/gm, 'Pub'),
  'mix.lock': (t) => semua(t, /"(\w+)": \{:hex, :\w+, "(\d[^"]*)"/g, 'Hex'),
  'pom.xml': pom,
  'gradle.lockfile': (t) => semua(t, /^([\w.-]+:[\w.-]+):(\d[^=\s]*)=/gm, 'Maven'),
  'packages.config': (t) => semua(t, /<package\s+id="([^"]+)"\s+version="(\d[^"]*)"/g, 'NuGet')
}
const gradle = (t) => semua(t, /['"]([\w.-]+:[\w.-]+):(\d[\w.-]*)['"]/g, 'Maven')
const csproj = (t) => semua(t, /<PackageReference\s+Include="([^"]+)"\s+Version="(\d[^"]*)"/g, 'NuGet')

export function bacaProyek(nama, teks) {
  if (Object.hasOwn(PEMBACA, nama)) return PEMBACA[nama](teks)
  if (/^build\.gradle(\.kts)?$/.test(nama)) return gradle(teks)
  if (/\.(cs|fs|vb)proj$/.test(nama)) return csproj(teks)
  if (/^(package-lock\.json|composer\.lock|package\.json|composer\.json|requirements[\w.-]*\.txt)$/.test(nama)) {
    const f = bacaFile(teks)
    return f.paket.map((p) => ({ ...p, eko: f.eko }))
  }
  return null
}

// Library JavaScript yang disalin ke proyek menuliskan nama dan versinya di awal file.
const SPANDUK = [
  ['jquery', /jQuery (?:JavaScript Library )?v(\d+\.\d+\.\d+)/], ['jquery-ui', /jQuery UI (?:- )?v(\d+\.\d+\.\d+)/], ['bootstrap', /Bootstrap v(\d+\.\d+\.\d+)/], ['vue', /Vue\.js v(\d+\.\d+\.\d+)/],
  ['angular', /AngularJS v(\d+\.\d+\.\d+)/], ['moment', /moment\.js[\s\S]{0,40}version : (\d+\.\d+\.\d+)/], ['chart.js', /Chart\.js(?: v|[\s\S]{0,40}Version: )(\d+\.\d+\.\d+)/], ['datatables.net', /DataTables (\d+\.\d+\.\d+)/],
  ['select2', /Select2 (\d+\.\d+\.\d+)/], ['underscore', /Underscore\.js (\d+\.\d+\.\d+)/], ['lodash', /[Ll]odash (\d+\.\d+\.\d+)/], ['handlebars', /handlebars v(\d+\.\d+\.\d+)/i], ['dompurify', /DOMPurify (\d+\.\d+\.\d+)/],
  ['axios', /axios v(\d+\.\d+\.\d+)/i], ['highcharts', /Highcharts (?:JS )?v(\d+\.\d+\.\d+)/], ['tinymce', /TinyMCE version (\d+\.\d+\.\d+)/], ['three', /three\.js[\s\S]{0,20}r(\d+)/], ['sweetalert2', /sweetalert2 v(\d+\.\d+\.\d+)/i]
]
export const bacaSpanduk = (teks) => SPANDUK.flatMap(([nama, pola]) => { const m = pola.exec(teks); return m ? [{ eko: 'npm', nama, versi: m[1], pasti: true, salinan: true }] : [] })

const ALAMAT = { 'twitter-bootstrap': 'bootstrap', 'angular.js': 'angular', 'moment.js': 'moment', 'lodash.js': 'lodash', 'underscore.js': 'underscore', 'handlebars.js': 'handlebars', jqueryui: 'jquery-ui', datatables: 'datatables.net' }
export function bacaCdn(teks) {
  return [
    ...teks.matchAll(/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com)\/((?:@[\w.-]+\/)?[\w.-]+)@(\d+\.\d+\.\d+[\w.-]*)/g),
    ...teks.matchAll(/cdnjs\.cloudflare\.com\/ajax\/libs\/([\w.-]+)\/(\d+\.\d+\.\d+[\w.-]*)\//g),
    ...teks.matchAll(/ajax\.googleapis\.com\/ajax\/libs\/([\w.-]+)\/(\d+\.\d+\.\d+)\//g),
    ...teks.matchAll(/code\.jquery\.com\/(jquery)-(\d+\.\d+\.\d+)/g)
  ].map(([, nama, versi]) => ({ eko: 'npm', nama: ALAMAT[nama] ?? nama, versi, pasti: true, salinan: true }))
}

const IMAGE = { postgres: 'postgresql', mongo: 'mongodb', httpd: 'apache', openjdk: 'java', 'eclipse-temurin': 'java' }
export function bacaImage(teks) {
  return [...teks.matchAll(/^\s*(?:FROM\s+(?:--\S+\s+)?|(?:-\s*)?image:\s*)["']?([\w./-]+):v?(\d+(?:\.\d+)*)/gim)].flatMap(([, image, versi]) => {
    const bagian = image.split('/')
    if (bagian.length > 1 && !['library', 'bitnami'].includes(bagian.at(-2))) return [] // image buatan sendiri atau pihak lain
    const nama = IMAGE[bagian.at(-1)] ?? bagian.at(-1)
    return [{ eko: null, nama, versi, pasti: versi.split('.').length > 2 || (nama === 'postgresql' && versi.includes('.')) }]
  })
}

// Baris awal file dump menyebut versi database saat dump dibuat. Servernya bisa sudah diperbarui, jadi tidak dianggap pasti.
export function bacaDump(teks) {
  const db = /Server version:?\s+(\d+\.\d+\.\d+)(.*)/i.exec(teks), php = /PHP Version: (\d+\.\d+\.\d+)/i.exec(teks)
  return [db && { eko: null, nama: /mariadb/i.test(db[2]) ? 'mariadb' : 'mysql', versi: db[1], pasti: false }, php && { eko: null, nama: 'php', versi: php[1], pasti: false }].filter(Boolean)
}

const KODE = { 'CodeIgniter.php': ['codeigniter', /CI_VERSION\s*=\s*'(\d[\w.]*)'/], 'version.php': ['wordpress', /\$wp_version\s*=\s*'(\d[\w.]*)'/], 'Drupal.php': ['drupal', /const VERSION = '(\d[\w.]*)'/] }
const PENANDA = { '.nvmrc': 'node', '.node-version': 'node', '.python-version': 'python', '.ruby-version': 'ruby' }

// Dicari lewat PATH saja. Windows juga mencari di folder kerja, dan php.exe di folder proyek tidak boleh ikut dijalankan.
function cariProgram(nama) {
  const akhiran = process.platform === 'win32' ? ['.exe'] : ['']
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    if (!isAbsolute(dir)) continue
    for (const a of akhiran) { const p = join(dir, nama + a); if (existsSync(p)) return p }
  }
  return null
}
const PROGRAM = {
  php: [['php', '-v'], /PHP (\d+\.\d+\.\d+)/], node: [['node', '-v'], /v(\d+\.\d+\.\d+)/], python: [['python3', '--version'], /Python (\d+\.\d+\.\d+)/], golang: [['go', 'version'], /go(\d+\.\d+(?:\.\d+)?)/],
  ruby: [['ruby', '-v'], /ruby (\d+\.\d+\.\d+)/], java: [['java', '-version'], /version "(\d+\.\d+\.\d+)/], nginx: [['nginx', '-v'], /nginx\/(\d+\.\d+\.\d+)/], apache: [['httpd', '-v'], /Apache\/(\d+\.\d+\.\d+)/],
  mysql: [['mysql', '--version'], /(?:Distrib |Ver |from )(\d+\.\d+\.\d+)(-MariaDB)?/], postgresql: [['psql', '--version'], /(\d+\.\d+(?:\.\d+)?)/], redis: [['redis-server', '--version'], /v=(\d+\.\d+\.\d+)/]
}
const GANTI = { python3: 'python', httpd: 'apache2' }

export async function terpasang(dipakai) {
  const hasil = await Promise.all([...dipakai].filter((t) => PROGRAM[t]).map(async (t) => {
    const [[nama, arg], pola] = PROGRAM[t]
    const program = cariProgram(nama) ?? (GANTI[nama] && cariProgram(GANTI[nama]))
    if (!program) return null
    const teks = await new Promise((r) => execFile(program, [arg], { timeout: 5000, cwd: homedir(), windowsHide: true }, (_, out, err) => r(`${out}\n${err}`)))
    const m = pola.exec(teks)
    return m && { eko: null, nama: m[2] === '-MariaDB' ? 'mariadb' : t, versi: m[1], pasti: true, dari: ['terpasang di komputer ini'] }
  }))
  return hasil.filter(Boolean)
}

// Teknologi yang dipakai proyek, walau versinya tidak tertulis di kode.
function tandaPakai(files, paket) {
  const ada = (f) => files.some(f), lib = (...n) => paket.some((p) => n.includes(p.nama.toLowerCase())), eko = (e) => paket.some((p) => p.eko === e && !p.salinan)
  const tanda = {
    php: eko('Packagist') || ada((f) => f.endsWith('.php')), node: eko('npm'), python: eko('PyPI') || ada((f) => f.endsWith('.py')), golang: eko('Go'), ruby: eko('RubyGems'), java: eko('Maven'),
    nginx: ada((f) => basename(f) === 'nginx.conf'), apache: ada((f) => basename(f) === '.htaccess'),
    mysql: lib('mysql', 'mysql2', 'pymysql', 'mysqlclient', 'mysql-connector-python', 'github.com/go-sql-driver/mysql') || paket.some((p) => ['mysql', 'mariadb'].includes(p.nama)),
    postgresql: lib('pg', 'psycopg2', 'psycopg2-binary', 'psycopg', 'github.com/lib/pq'), redis: lib('redis', 'ioredis', 'predis/predis')
  }
  return new Set(Object.keys(tanda).filter((t) => tanda[t]))
}

export async function pindai(akar) {
  const files = jelajah(akar)
  const temuan = [], catatan = []
  const dari = (f) => relative(akar, f).replaceAll('\\', '/')
  const tambah = (list, f) => { for (const p of list) if (/^\d[\w.+-]{0,63}$/.test(p.versi ?? '')) temuan.push({ ...p, dari: [dari(f)] }) }
  const perFolder = new Map()
  for (const f of files) { const d = dirname(f); perFolder.set(d, (perFolder.get(d) ?? new Set()).add(basename(f))) }
  const KUNCI = { 'package.json': ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock'], 'composer.json': ['composer.lock'] }
  // package.json di dalam workspace sudah tercakup file lock di folder atasnya.
  const terkunci = (f) => { for (let d = dirname(f); ; d = dirname(d)) { if (KUNCI[basename(f)].some((k) => perFolder.get(d)?.has(k))) return true; if (d === akar || d === dirname(d)) return false } }

  let dibaca = 0
  for (const f of files) {
    const nama = basename(f), teman = perFolder.get(dirname(f))
    try {
      if (KUNCI[nama] && nama === 'composer.json' && teman.has('VERSION')) {
        const p = JSON.parse(readFileSync(f, 'utf8')) // library PHP yang disalin utuh, misalnya dompdf
        if (p.name?.includes('/')) tambah([{ eko: 'Packagist', nama: p.name, versi: awal(join(dirname(f), 'VERSION'), 40).trim(), pasti: true, salinan: true }], f)
      }
      if (KUNCI[nama] && terkunci(f)) continue
      if (nama !== 'package-lock.json' && KUNCI['package.json'].includes(nama) && teman.has('package-lock.json')) { catatan.push(`${dari(f)} dilewati karena ada package-lock.json di folder yang sama`); continue }
      if (/^(Dockerfile|Containerfile)|^(docker-)?compose[\w.-]*\.ya?ml$/i.test(nama)) tambah(bacaImage(awal(f, 65536)), f)
      else if (PENANDA[nama]) { const v = batasBawah(awal(f, 40).trim()); if (v) tambah([{ eko: null, nama: PENANDA[nama], ...v }], f) }
      else if (KODE[nama]) { const m = KODE[nama][1].exec(awal(f, 8192)); if (m) tambah([{ eko: null, nama: KODE[nama][0], versi: m[1], pasti: true }], f) }
      else if (extname(f) === '.js' && dibaca < MAKS_BACA) { dibaca++; tambah(bacaSpanduk(awal(f, 700)), f) }
      else if (/\.(html?|php|vue|twig|ejs|hbs|jsp|aspx|cshtml|erb)$/.test(f) && dibaca < MAKS_BACA) { dibaca++; tambah(bacaCdn(awal(f, 131072)), f) }
      else if (/\.(json|lock|lockfile|txt|toml|yaml|mod|xml|config|gradle|kts|csproj|fsproj|vbproj)$/.test(f) && statSync(f).size <= MAKS_UKURAN) { const p = bacaProyek(nama, readFileSync(f, 'utf8')); if (p) tambah(p, f) }
    } catch (err) { if (!KUNCI[nama]) catatan.push(`${dari(f)}: ${err.message}`) }
  }
  const dump = files.filter((f) => f.endsWith('.sql')).map((f) => [statSync(f).mtimeMs, f]).sort((a, b) => b[0] - a[0])
  for (const [, f] of dump.slice(0, 200)) { const d = bacaDump(awal(f, 2048)); if (d.length) { tambah(d, f); break } }
  if (files.length >= MAKS_FILE) catatan.push(`Proyeknya sangat besar, hanya ${MAKS_FILE} file pertama yang dibaca`)
  if (dibaca >= MAKS_BACA) catatan.push(`Hanya ${MAKS_BACA} file tampilan dan JavaScript pertama yang dibaca`)
  const dipakai = tandaPakai(files, temuan)
  temuan.push(...await terpasang(dipakai))
  // mysql dan mariadb saling menggantikan, jadi cukup salah satunya yang diketahui.
  const tahu = new Set(temuan.filter((p) => !p.eko).map((p) => p.nama === 'mariadb' ? 'mysql' : p.nama))
  const tanpaVersi = [...dipakai].filter((t) => !tahu.has(t))

  const unik = new Map()
  for (const p of temuan) {
    const kunci = `${p.eko}|${p.nama}@${p.versi}`, lama = unik.get(kunci)
    if (lama) { lama.dari = [...new Set([...lama.dari, ...p.dari])]; lama.pasti ||= p.pasti; lama.langsung ||= p.langsung; lama.dev &&= p.dev } else unik.set(kunci, p)
  }
  return { daftar: [...unik.values()], catatan, tanpaVersi }
}
