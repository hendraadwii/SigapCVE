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
import Versi from './Versi.vue'
import { ago, fix, grade, shortDate, skorTertinggi, time } from './cve.js'
import { urgency } from './prompt.js'
import { batasVersi, gabungRiwayat, produkSama, riwayat } from './riwayat.js'
import { buildShare, whatsapp } from './share.js'
import { tech } from './tech.js'
import { baca, daftarProduk, periksa } from './versi.js'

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
const isProject = () => !fromUrl() && new URLSearchParams(location.search).has('proyek')

history.scrollRestoration = 'manual' // setiap halaman dibuka dari paling atas
// Refresh selalu kembali ke halaman awal. Link yang dibagikan tetap langsung membuka hasilnya.
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') history.replaceState(null, '', location.pathname)

const recent = ref(stored())
const term = ref(fromUrl()) // null: halaman awal
const project = ref(isProject()) // halaman periksa file proyek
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
    project.value = isProject()
    readVersion()
    scrollTo(0, 0)
    load()
    return nextTick()
  }
  // Bidang hitam membesar atau menyusut antar halaman. Browser lama langsung berpindah.
  if (document.startViewTransition && (!term.value && !project.value) !== (!next && !isProject())) document.startViewTransition(change)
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
  if (!term.value && !project.value) return
  history.pushState(null, '', location.pathname)
  show(null)
}
function openProject() {
  history.pushState(null, '', '?proyek')
  show(null)
}

const found = computed(() => (data.value?.items ?? []).filter((c) => c.about))

// Cek versi: chosen kosong berarti produk yang paling sering muncul.
const versi = ref('')
const chosen = ref('')
const choices = computed(() => {
  if (!term.value || !data.value) return { utama: [], lain: [] }
  const c = daftarProduk(found.value, tech(term.value))
  if (!riwayat(term.value)) return c
  const sama = produkSama(term.value, label.value)
  return { utama: [label.value, ...c.utama.filter((n) => !sama(n))], lain: c.lain.filter((n) => !sama(n)) }
})
const options = computed(() => [...choices.value.utama, ...choices.value.lain])
const produk = computed({
  get: () => options.value.includes(chosen.value) ? chosen.value : options.value[0] ?? '',
  set: (name) => { chosen.value = name }
})
// Teknologi utamanya diperiksa ke seluruh riwayat di server. Produk lain hanya ke celah 90 hari terakhir.
const penuh = computed(() => Boolean(term.value && riwayat(term.value) && produk.value === label.value && batasVersi(versi.value)))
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
// Celah 90 hari terakhir di teknologi utamanya, walau NVD menulis namanya berbeda-beda.
function periksaUtama(v) {
  const sama = produkSama(term.value, label.value)
  const nama = [...new Set(found.value.flatMap((c) => c.rentang.map(([n]) => n)).filter(sama))]
  const hasil = new Map()
  for (const c of nama.flatMap((n) => periksa(found.value, n, v))) if (hasil.get(c.id)?.hasil !== 'kena') hasil.set(c.id, c)
  return [...hasil.values()]
}
const menunggu = computed(() => !data.value || (penuh.value && !lama.value))
const checked = computed(() => {
  if (!data.value || !baca(versi.value) || !produk.value) return null
  if (!penuh.value) return periksa(found.value, produk.value, versi.value)
  if (!lama.value || lama.value.error) return []
  return gabungRiwayat(lama.value, periksaUtama(versi.value)).sort(urgency)
})
// Versi yang disarankan OSV.dev bisa masih kena celah terbaru dari NVD.
const targetKena = computed(() => lama.value?.target && (lama.value.sisa || periksaUtama(lama.value.target).some((c) => c.hasil === 'kena')))
const mine = computed(() => checked.value ? `${produk.value} ${versi.value.trim()}` : '')
const items = computed(() => checked.value ? checked.value.filter((c) => c.hasil !== 'aman') : data.value?.items ?? [])
const shown = computed(() => items.value.filter((c) => c.about))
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
  if (penuh.value && lama.value.error) return { text: 'Belum bisa diperiksa', note: lama.value.error }
  if (d.error && !penuh.value) return { text: 'Belum bisa diperiksa', note: d.error }
  if (!found.value.length && !penuh.value) return { text: 'Tidak ada celah yang tercatat', note: options.value.length ? 'Dicari dalam 90 hari terakhir. Tulis versi Anda untuk memeriksa seluruh riwayatnya.' : 'Dicari dalam 90 hari terakhir. Coba nama lain, misalnya nama vendornya.' }
  if (checked.value) {
    const count = (hasil) => checked.value.filter((c) => c.hasil === hasil).length
    const [hit, unsure] = [count('kena'), count('cek')]
    const danger = checked.value.some((c) => c.hasil === 'kena' && c.attack)
    const note = [
      danger && 'Ada yang sudah dipakai menyerang',
      penuh.value && lama.value.target && `Perbarui ke ${lama.value.target}${targetKena.value ? ', walau versi itu pun masih punya celah' : ''}`,
      hit > 0 && unsure > 0 && `${unsure} lagi perlu dicek manual`,
      penuh.value ? `Diperiksa ke seluruh riwayat celah ${label.value}` : `Dari ${checked.value.length} celah ${produk.value} ${d.since ? `sejak ${shortDate(time(d.since))}` : 'dalam 90 hari terakhir'}. Yang lebih lama belum diperiksa`,
      ...new Set([...(d.warnings ?? []), ...(penuh.value ? lama.value.warnings : [])]),
      d.error && penuh.value && 'Celah terbaru dari NVD belum ikut diperiksa'
    ].filter(Boolean).join('. ')
    if (hit) return { danger, text: `${hit} celah mengenai versi Anda`, note }
    if (unsure) return { text: `${unsure} celah perlu dicek manual`, note: `Datanya tidak cukup untuk memastikan. ${note}` }
    return { text: penuh.value ? 'Tidak ada celah tercatat untuk versi Anda' : 'Tidak ada celah baru untuk versi Anda', note }
  }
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
  setInterval(() => { load(true); loadAttacked() }, 60 * 60_000)
})
</script>

<template>
  <div :class="[term || project ? 'result' : 'home', { project }]">
    <header class="top">
      <div v-if="!term && !project" class="mark"><Logo /></div>
      <button class="brand" @click="home"><Logo />SigapCVE</button>
      <h1 v-if="!term && !project">Cek celah keamanan</h1>
      <Picker :term="term ?? undefined" :recent="recent.filter((t) => t !== term)" @pick="pick" />
      <div v-if="term" class="verdict" aria-live="polite">
        <p class="who"><Icon :name="tech(term).icon" />{{ label }}</p>
        <h1><i v-if="verdict.danger" class="dot" />{{ verdict.text }}</h1>
        <p>{{ verdict.note }}</p>
        <button v-if="lama?.error" class="solid" @click="muatRiwayat()">Coba lagi</button>
        <button v-else-if="data?.error" class="solid" @click="load()">Coba lagi</button>
        <Versi v-if="options.length" v-model:produk="produk" v-model:versi="versi" :options="choices" />
        <p v-if="data && versi && !checked" class="hint" role="status">Tulis nomornya saja, misalnya 7.23.1.</p>
        <div v-if="!menunggu && (found.length || shown.length)" class="acts">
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
    <Project v-else-if="project" />
    <main v-else>
      <div class="quick">
        <p class="often">
          <button v-for="t in quick" :key="t" @click="pick(t)"><Icon :name="tech(t).icon" />{{ tech(t).label }}</button>
        </p>
        <Act class="file" icon="file-search" @click="openProject">Periksa file proyek</Act>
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
      <p class="by" aria-label="Pembuat">
        <a href="https://github.com/hendraadwii" target="_blank" rel="noopener"><Icon name="github" />hendraadwii</a>
        <a href="https://www.instagram.com/dwzchys_" target="_blank" rel="noopener"><Icon name="instagram" />dwzchys_</a>
      </p>
    </footer>
  </div>

  <Report v-if="shown.length" ref="report" :judul="mine || label" :kesimpulan="verdict.text" :catatan="verdict.note" :kolom="['Nomor', 'Masalah', 'Skor', 'Perbaikan']" :baris="rows" :maks="MAX_REPORT" :terlewat="ranked.slice(MAX_REPORT).filter((c) => c.attack).length" :sumber="penuh ? 'OSV.dev, NVD, CISA KEV, dan FIRST EPSS' : 'NVD, CISA KEV, dan FIRST EPSS'" />
  <AskAi :label="label" :items="ask" :total="ask?.length" :mine="mine" @close="ask = null" />
</template>
