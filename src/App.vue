<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import Act from './Act.vue'
import AskAi from './AskAi.vue'
import Cara from './Cara.vue'
import Icon, { loadMoreIcons } from './Icon.vue'
import List from './List.vue'
import Logo from './Logo.vue'
import Picker from './Picker.vue'
import Project from './Project.vue'
import Report from './Report.vue'
import Saya from './Saya.vue'
import Versi from './Versi.vue'
import PANDUAN from '../docs/Panduan-SigapCVE.pdf?url'
import { ago, fix, grade, skorTertinggi } from './cve.js'
import { nilaiVersi, pakaiRiwayat, pilihan, tentang } from './nilai.js'
import { cari, hapus, MAKS, saya, simpan, tandai } from './saya.js'
import { buildShare, whatsapp } from './share.js'
import { tech } from './tech.js'
import { baca } from './versi.js'

const KEY = 'sigapcve.terakhir'
const OFTEN = ['mikrotik', 'wordpress', 'laravel', 'windows server', 'nginx']
const MAX_RECENT = 5

const clean = (raw) => String(raw ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
const valid = (t) => t.length >= 2 && t.length <= 40

function stored() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list.map(clean).filter(valid) : []
  } catch {
    return []
  }
}
// Alamat seperti ?cek=mikrotik bisa dibagikan, dan tombol kembali di browser ikut berfungsi.
function fromUrl() {
  const term = clean(new URLSearchParams(location.search).get('cek'))
  return valid(term) ? term : null
}
const PAGES = ['proyek', 'saya']
const pageFromUrl = () => fromUrl() ? null : PAGES.find((p) => new URLSearchParams(location.search).has(p)) ?? null

history.scrollRestoration = 'manual' // setiap halaman dibuka dari paling atas
// Refresh selalu kembali ke halaman awal. Link yang dibagikan tetap langsung membuka hasilnya.
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') history.replaceState(null, '', location.pathname)

const recent = ref(stored())
const term = ref(fromUrl()) // null: halaman awal
const page = ref(pageFromUrl()) // 'proyek', 'saya', atau null
const data = ref(null)
const attacked = ref([]) // teknologi yang paling baru dipakai menyerang, untuk halaman awal
const ask = ref(null) // CVE yang akan disalin untuk AI
const quick = computed(() => [...new Set([...recent.value, ...OFTEN])].slice(0, MAX_RECENT))
const label = computed(() => term.value ? tech(term.value).label : '')

// quiet: penyegaran berkala, data lama tetap tampil sampai yang baru datang.
async function load(quiet = false) {
  const asked = term.value
  if (!asked) return
  if (!quiet) data.value = null
  let next
  try {
    const res = await fetch(`/api/cves?q=${encodeURIComponent(asked)}`)
    next = await res.json().catch(() => null)
    if (!next) throw new Error('Backend tidak menjawab. Pastikan "npm run api" sedang jalan.')
  } catch (err) {
    next = { error: err instanceof TypeError ? 'Server tidak bisa dihubungi.' : err.message }
  }
  // Pengguna bisa sudah pindah ke teknologi lain selama menunggu.
  if (asked !== term.value || (quiet && next.error)) return
  data.value = next
}

async function loadAttacked() {
  try {
    attacked.value = await (await fetch('/api/diserang')).json()
    if (attacked.value.some((t) => !tech(t.term).popular)) loadMoreIcons()
  } catch { /* bagian ini pelengkap, halaman tetap bisa dipakai tanpanya */ }
}

// Satu browser dihitung sekali sehari. Angkanya baru ditampilkan setelah cukup banyak.
const MIN_KUNJUNGAN = 50
const kunjungan = ref(0)
async function hitungKunjungan() {
  const KUNCI = 'sigapcve.hadir', hari = new Date().toLocaleDateString('sv-SE')
  try {
    const baru = localStorage.getItem(KUNCI) !== hari
    const res = await fetch('/api/kunjungan', { method: baru ? 'POST' : 'GET' })
    if (!res.ok) return
    kunjungan.value = (await res.json()).total
    if (baru) localStorage.setItem(KUNCI, hari)
  } catch { /* pelengkap saja */ }
}

// Versi dan produk ikut di alamat, supaya hasilnya bisa dibagikan.
function readVersion() {
  const url = new URLSearchParams(location.search)
  versi.value = (url.get('versi') ?? '').slice(0, 30)
  chosen.value = url.get('produk') ?? ''
}

function show(next) {
  if (next && !tech(next).popular) loadMoreIcons()
  const change = () => {
    term.value = next
    page.value = pageFromUrl()
    readVersion()
    scrollTo(0, 0)
    load()
    return nextTick()
  }
  // Bidang hitam membesar atau menyusut antar halaman. Browser lama langsung berpindah.
  if (document.startViewTransition && (!term.value && !page.value) !== (!next && !pageFromUrl())) document.startViewTransition(change)
  else change()
}
function pick(raw) {
  const next = clean(raw)
  if (!valid(next)) return
  recent.value = [next, ...recent.value.filter((t) => t !== next)].slice(0, MAX_RECENT)
  localStorage.setItem(KEY, JSON.stringify(recent.value))
  if (next === term.value) return
  history.pushState(null, '', `?cek=${encodeURIComponent(next)}`)
  show(next)
}
function home() {
  if (!term.value && !page.value) return
  history.pushState(null, '', location.pathname)
  show(null)
}
function openPage(name) {
  if (page.value === name) return
  history.pushState(null, '', `?${name}`)
  show(null)
}
function openSaved({ term: cek, versi: v, produk: p }) {
  history.pushState(null, '', `?${new URLSearchParams({ cek, versi: v, produk: p })}`)
  show(cek)
}

const found = computed(() => tentang(data.value))

// Cek versi: chosen kosong berarti produk yang paling sering muncul.
const versi = ref('')
const chosen = ref('')
const choices = computed(() => {
  if (!term.value || !data.value) return { utama: [], lain: [] }
  const c = pilihan(term.value, data.value)
  // Produk yang disimpan tetap bisa dibuka walau sedang tidak punya celah baru.
  const disimpan = chosen.value && ![...c.utama, ...c.lain].includes(chosen.value) && saya.value.some((x) => x.term === term.value && x.produk === chosen.value)
  return disimpan ? { ...c, utama: [chosen.value, ...c.utama] } : c
})
const options = computed(() => [...choices.value.utama, ...choices.value.lain])
const produk = computed({
  get: () => options.value.includes(chosen.value) ? chosen.value : options.value[0] ?? '',
  set: (name) => { chosen.value = name }
})
const penuh = computed(() => pakaiRiwayat(term.value, produk.value, versi.value))
const lama = ref(null) // jawaban /api/versi, atau { error }
let tunda, permintaan = 0
async function muatRiwayat() {
  const ini = ++permintaan
  lama.value = null
  let isi
  try {
    const res = await fetch(`/api/versi?${new URLSearchParams({ q: term.value, versi: versi.value.trim() })}`)
    isi = await res.json()
  } catch { isi = { error: 'Server tidak bisa dihubungi.' } }
  if (ini === permintaan) lama.value = isi
}
watch([penuh, versi, term], () => {
  clearTimeout(tunda)
  permintaan++
  lama.value = null
  if (penuh.value) tunda = setTimeout(muatRiwayat, 450) // menunggu sampai selesai mengetik
})
const menunggu = computed(() => !data.value || (penuh.value && !lama.value))
// null: tidak sedang mengecek versi.
const checked = computed(() => {
  if (!data.value || !baca(versi.value) || !produk.value) return null
  return menunggu.value ? { celah: [] } : nilaiVersi({ term: term.value, produk: produk.value, versi: versi.value, data: data.value, lama: lama.value })
})
const mine = computed(() => checked.value ? `${produk.value} ${versi.value.trim()}` : '')
const items = computed(() => checked.value ? checked.value.celah : data.value?.items ?? [])
const shown = computed(() => items.value.filter((c) => c.about))
// Yang disimpan masuk ke halaman "Yang saya pakai".
const entri = computed(() => checked.value && !menunggu.value && !checked.value.error ? { term: term.value, produk: produk.value, versi: versi.value.trim(), tahu: checked.value.celah.map((c) => c.id) } : null)
const tersimpan = computed(() => Boolean(entri.value && cari(entri.value)))
const ubahSimpanan = () => tersimpan.value ? hapus(entri.value) : simpan(entri.value)
watch(entri, (e) => { if (e) tandai(e, e.tahu) })
watch([versi, chosen], () => {
  if (!term.value) return
  const url = new URLSearchParams({ cek: term.value })
  if (versi.value.trim()) {
    url.set('versi', versi.value.trim())
    if (options.value.length > 1) url.set('produk', produk.value)
  }
  history.replaceState(null, '', `?${url}`)
})
const share = computed(() => whatsapp(buildShare({
  label: checked.value ? produk.value : label.value, versi: checked.value ? versi.value.trim() : '', verdict: verdict.value.text, items: shown.value, url: location.origin + `?${new URLSearchParams({ cek: term.value ?? '', ...(checked.value && { versi: versi.value.trim(), produk: produk.value }) })}`
})))
// Satu kalimat kesimpulan. Hanya boleh menenangkan kalau datanya sudah lengkap.
const verdict = computed(() => {
  const d = data.value
  if (!d) return { text: 'Sedang memeriksa', note: 'Biasanya beberapa detik, bisa sampai satu menit kalau NVD sedang sibuk.' }
  if (menunggu.value) return { text: 'Sedang memeriksa', note: `Mencocokkan ${label.value} ${versi.value.trim()} dengan seluruh riwayat celahnya.` }
  if (checked.value) return checked.value
  if (d.error) return { text: 'Belum bisa diperiksa', note: d.error }
  if (!found.value.length) return { text: 'Tidak ada celah yang tercatat', note: options.value.length ? 'Dicari dalam 90 hari terakhir. Tulis versi Anda untuk memeriksa seluruh riwayatnya.' : 'Dicari dalam 90 hari terakhir. Coba nama lain, misalnya nama vendornya.' }
  const attack = found.value.filter((c) => c.attack).length
  const critical = found.value.filter((c) => c.score >= 9).length
  const note = [...d.warnings, `Diperbarui ${new Date(d.updatedAt).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`].join('. ')
  if (attack) return { danger: true, text: `${attack} celah sudah dipakai menyerang`, note }
  if (d.warnings.length) return { text: 'Datanya belum lengkap', note }
  return { text: critical ? `${critical} celah kritis` : 'Tidak ada celah kritis', note }
})

const report = ref(null)
const MAX_REPORT = 10
const ranked = computed(() => [...shown.value].sort(skorTertinggi))
const rows = computed(() => ranked.value.map((c) => [
  c.id, [c.judul, c.attack && 'Sudah dipakai menyerang', c.hasil === 'cek' && 'Perlu dicek manual'].filter(Boolean).join('. '), grade(c), fix(c)
]))

onMounted(() => {
  if (term.value) show(term.value)
  else if (recent.value.some((t) => !tech(t).popular)) loadMoreIcons()
  addEventListener('popstate', () => show(fromUrl()))
  loadAttacked()
  hitungKunjungan()
  setInterval(() => { load(true); loadAttacked() }, 60 * 60_000)
})
</script>

<template>
  <div :class="[term || page ? 'result' : 'home', { project: page }]">
    <header class="top">
      <div v-if="!term && !page" class="mark"><Logo /></div>
      <button class="brand" @click="home"><Logo />SigapCVE</button>
      <nav class="pintas">
        <button class="milik" :aria-current="page === 'saya' ? 'page' : undefined" @click="openPage('saya')"><Icon name="bookmark" /><span>Yang saya pakai</span><b v-if="saya.length">{{ saya.length }}</b></button>
        <a class="milik panduan" :href="PANDUAN" target="_blank" rel="noopener"><Icon name="book" /><span>Panduan PDF</span></a>
      </nav>
      <h1 v-if="!term && !page">Cek celah keamanan</h1>
      <Picker :term="term ?? undefined" :recent="recent.filter((t) => t !== term)" @pick="pick" />
      <div v-if="term" class="verdict" aria-live="polite">
        <p class="who"><Icon :name="tech(term).icon" />{{ label }}</p>
        <h1><i v-if="verdict.danger" class="dot" />{{ verdict.text }}</h1>
        <p>{{ verdict.note }}</p>
        <button v-if="lama?.error" class="solid" @click="muatRiwayat()">Coba lagi</button>
        <button v-else-if="data?.error" class="solid" @click="load()">Coba lagi</button>
        <Versi v-if="options.length" v-model:produk="produk" v-model:versi="versi" :options="choices" />
        <p v-if="data && versi && !checked" class="hint" role="status">Tulis nomornya saja, misalnya 7.23.1.</p>
        <div v-if="!menunggu && (found.length || shown.length || entri)" class="acts">
          <Act v-if="entri && (tersimpan || saya.length < MAKS)" :icon="tersimpan ? 'check' : 'bookmark'" :aria-pressed="tersimpan" @click="ubahSimpanan">{{ tersimpan ? 'Tersimpan' : 'Simpan' }}</Act>
          <Act v-if="shown.length" main icon="copy" @click="ask = shown">Salin untuk AI</Act>
          <Act icon="whatsapp" :href="share">Bagikan</Act>
          <Act v-if="shown.length" icon="printer" @click="report.cetak()">Cetak</Act>
        </div>
      </div>
    </header>

    <main v-if="term" :class="{ loading: menunggu }">
      <Logo v-if="menunggu" />
      <List v-else-if="items.length" :items="items" :label="label" :urut="Boolean(checked)" @ask="(items) => ask = items" />
    </main>
    <Project v-else-if="page === 'proyek'" />
    <Saya v-else-if="page === 'saya'" @buka="openSaved" />
    <main v-else>
      <div class="quick">
        <p class="often">
          <button v-for="t in quick" :key="t" @click="pick(t)"><Icon :name="tech(t).icon" />{{ tech(t).label }}</button>
        </p>
        <Act class="file" icon="file-search" @click="openPage('proyek')">Periksa file proyek</Act>
        <Act class="milik-hp" icon="bookmark" @click="openPage('saya')">Yang saya pakai</Act>
        <Act class="milik-hp" icon="book" :href="PANDUAN">Panduan PDF</Act>
      </div>
      <section v-if="attacked.length" class="attacked">
        <h2><i class="dot" />Baru dipakai menyerang</h2>
        <ul>
          <li v-for="t in attacked" :key="t.term">
            <button @click="pick(t.term)"><Icon :name="tech(t.term).icon" /><strong>{{ tech(t.term).label }}</strong><span>{{ ago(Date.parse(`${t.date}T00:00`)) }}</span></button>
          </li>
        </ul>
      </section>
      <Cara />
    </main>

    <footer>
      <details>
        <summary>Data: NVD · CISA KEV · EPSS · OSV.dev <span aria-hidden="true">ⓘ</span></summary>
        <p>Hasil pencarian berisi CVE 90 hari terakhir. Cek versi dan file proyek memakai seluruh riwayat di OSV.dev.</p>
        <p lang="en">This product uses the NVD API but is not endorsed or certified by the NVD.</p>
      </details>
      <p v-if="kunjungan >= MIN_KUNJUNGAN" class="kunjungan">Dikunjungi {{ kunjungan.toLocaleString('id-ID') }} kali</p>
      <p class="by" aria-label="Pembuat">
        <a href="https://github.com/hendraadwii" target="_blank" rel="noopener"><Icon name="github" />hendraadwii</a>
        <a href="https://www.instagram.com/dwzchys_" target="_blank" rel="noopener"><Icon name="instagram" />dwzchys_</a>
      </p>
    </footer>
  </div>

  <Report v-if="term && shown.length" ref="report" :judul="mine || label" :kesimpulan="verdict.text" :catatan="verdict.note" :kolom="['Nomor', 'Masalah', 'Skor', 'Perbaikan']" :baris="rows" :maks="MAX_REPORT" :terlewat="ranked.slice(MAX_REPORT).filter((c) => c.attack).length" :sumber="penuh ? 'OSV.dev, NVD, CISA KEV, dan FIRST EPSS' : 'NVD, CISA KEV, dan FIRST EPSS'" />
  <AskAi :label="label" :items="ask" :total="ask?.length" :mine="mine" @close="ask = null" />
</template>
