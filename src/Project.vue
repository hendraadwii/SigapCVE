<!-- Halaman "Periksa file proyek": tempel atau pilih file, lalu lihat library mana yang bermasalah. -->
<script setup>
import { computed, nextTick, ref } from 'vue'
import Icon from './Icon.vue'
import Library from './Library.vue'
import List from './List.vue'
import Report from './Report.vue'
import Score from './Score.vue'
import { bacaFile, CONTOH, MAX_PAKET } from './paket.js'
import { buildProjectPrompt, urgency } from './prompt.js'
import { salin } from './salin.js'
import { buildProjectShare, whatsapp } from './share.js'

const MAX_FILE = 20 * 1024 * 1024
const isi = ref('')
const galat = ref('')
const sibuk = ref(false)
const file = ref(null) // hasil bacaFile
const hasil = ref(null) // jawaban server
const tersalin = ref(false)
const laporan = ref(null)
const pilih = ref(null)

async function muat(berkas) {
  if (!berkas) return
  if (berkas.size > MAX_FILE) { galat.value = 'Filenya terlalu besar, paling besar 20 MB.'; return }
  isi.value = await berkas.text()
  periksa()
}

async function periksa() {
  galat.value = ''
  try {
    file.value = bacaFile(isi.value)
  } catch (err) {
    galat.value = err.message
    return
  }
  sibuk.value = true
  try {
    const { eko, paket } = file.value
    const res = await fetch('/api/proyek', { method: 'POST', body: JSON.stringify({ eko, paket: paket.map((p) => [p.nama, p.versi]) }) })
    const data = await res.json().catch(() => null)
    if (!data || data.error) throw new Error(data?.error ?? 'Server tidak menjawab. Coba lagi sebentar.')
    const asal = new Map(paket.map((p) => [`${p.nama}@${p.versi}`, p]))
    data.library = data.library.map((l) => ({ ...l, langsung: asal.get(l.id)?.langsung, dev: asal.get(l.id)?.dev, pasti: asal.get(l.id)?.pasti })).sort(urgency)
    hasil.value = data
    await nextTick()
    scrollTo(0, 0)
  } catch (err) {
    galat.value = err instanceof TypeError ? 'Server tidak bisa dihubungi.' : err.message
  } finally {
    sibuk.value = false
  }
}
function ulang() {
  hasil.value = null
  isi.value = ''
  tersalin.value = false
}

const library = computed(() => hasil.value?.library ?? [])
const verdict = computed(() => {
  const n = library.value.length
  if (!n) return 'Tidak ada library yang bermasalah'
  return `${n} dari ${hasil.value.total} library ${library.value.every((l) => l.pasti) ? 'punya celah' : 'mungkin punya celah'}`
})
const note = computed(() => [
  library.value.some((l) => l.attack) && 'Ada yang sudah dipakai menyerang',
  file.value.paket.some((p) => !p.pasti) && `Dihitung dari versi terendah di ${file.value.file}${{ npm: '. Untuk hasil pasti, pakai package-lock.json', Packagist: '. Untuk hasil pasti, pakai composer.lock' }[file.value.eko] ?? ''}`,
  file.value.lewati && `${file.value.lewati} library dilewati karena tidak punya nomor versi`,
  file.value.terpotong && `Hanya ${MAX_PAKET} library pertama yang diperiksa`,
  ...hasil.value.warnings
].filter(Boolean).join('. '))
const catatan = computed(() => note.value || `Semua ${hasil.value.total} library di ${file.value.file} sudah diperiksa`)
const share = computed(() => whatsapp(buildProjectShare({ verdict: verdict.value, library: library.value })))
const baris = computed(() => library.value.map((l) => [l.nama, l.versi, l.target ?? 'belum ada', `${l.celah.length}`, l.attack ? `${l.severity}, sudah diserang` : l.severity]))
async function salinAi() {
  tersalin.value = await salin(buildProjectPrompt({ file: file.value.file, eko: file.value.eko, library: library.value }))
}
</script>

<template>
  <section class="band">
    <div v-if="!hasil" class="ask-file">
      <h1>Periksa file proyek</h1>
      <p>Pilih atau tempel isi package.json, composer.json, requirements.txt, atau file lock. Yang dikirim hanya nama dan versi library.</p>
      <form @submit.prevent="periksa" @dragover.prevent @drop.prevent="muat($event.dataTransfer.files[0])">
        <textarea v-model="isi" rows="9" spellcheck="false" autocapitalize="off" aria-label="Isi file proyek" placeholder="Tempel isi file di sini" />
        <input ref="pilih" type="file" accept=".json,.lock,.txt" hidden @change="muat($event.target.files[0]); $event.target.value = ''">
        <p v-if="galat" class="wrong" role="alert">{{ galat }}</p>
        <div class="row">
          <button class="solid" :disabled="sibuk"><Icon name="file-search" />{{ sibuk ? 'Sedang memeriksa' : 'Periksa' }}</button>
          <button type="button" class="ghost" @click="pilih.click()"><Icon name="upload" />Pilih file</button>
          <button type="button" class="plain" @click="isi = CONTOH">Pakai contoh</button>
        </div>
      </form>
    </div>
    <div v-else class="verdict" aria-live="polite">
      <p class="who"><Icon name="file-search" />{{ file.file }}</p>
      <h1><i v-if="library.some((l) => l.attack || l.berbahaya)" class="dot" />{{ verdict }}</h1>
      <p>{{ catatan }}</p>
      <button class="ghost again" @click="ulang">Periksa file lain</button>
      <div v-if="library.length" class="acts">
        <button class="solid" @click="salinAi"><Icon :name="tersalin ? 'check' : 'copy'" />{{ tersalin ? 'Tersalin' : 'Salin untuk AI' }}</button>
        <a class="solid" :href="share" target="_blank" rel="noopener"><Icon name="whatsapp" />Bagikan</a>
        <button class="solid" @click="laporan.cetak()"><Icon name="printer" />Cetak</button>
      </div>
    </div>
  </section>

  <main v-if="library.length">
    <List :items="library" label="library" urut>
      <template #info="{ c }"><Score :c="c" plain /><b v-if="c.attack">Sudah dipakai menyerang</b><span>{{ c.celah.length }} celah</span><span v-if="c.target">ke {{ c.target }}</span></template>
      <template #detail="{ c }"><Library :key="c.id" :c="c" :eko="file.eko" /></template>
    </List>
  </main>
  <Report v-if="hasil" ref="laporan" :judul="`Proyek (${file.file})`" :kesimpulan="verdict" :catatan="catatan" :kolom="['Library', 'Versi sekarang', 'Perbarui ke', 'Celah', 'Tingkat']" :baris="baris" :maks="28" sumber="OSV.dev, CISA KEV, dan FIRST EPSS" />
</template>
