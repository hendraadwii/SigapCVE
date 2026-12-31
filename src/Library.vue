<!-- Detail satu library: diperbarui ke mana, perintahnya, lalu daftar celahnya. -->
<script setup>
import { computed, ref } from 'vue'
import Icon from './Icon.vue'
import Score from './Score.vue'
import { perintah } from './paket.js'
import { salin } from './salin.js'
import { baca } from './versi.js'

const props = defineProps({ c: Object, eko: String })
const tersalin = ref(false)
const baris = computed(() => perintah(props.c, props.eko))
// Angka depan berubah (atau angka kedua untuk versi 0.x) berarti bisa ada kode yang perlu disesuaikan.
const besar = computed(() => {
  if (!props.c.target) return false
  const [a, b] = [baca(props.c.versi)?.bagian ?? [], baca(props.c.target)?.bagian ?? []]
  return a[0] !== b[0] || (a[0] === 0 && a[1] !== b[1])
})
async function salinPerintah() {
  tersalin.value = await salin(baris.value)
}
</script>

<template>
  <article class="detail">
    <h2>{{ c.judul }}</h2>
    <p class="meta"><Score :c="c" plain /><b v-if="c.attack">Sudah dipakai menyerang</b><span>{{ c.celah.length }} celah</span><span v-if="c.dev">hanya untuk pengembangan</span></p>
    <p class="fix">
      <template v-if="c.berbahaya">Paket ini tercatat berbahaya. Hapus dari proyek, lalu ganti password dan token yang ada di komputer itu.</template>
      <template v-else-if="c.target">Perbarui ke versi {{ c.target }} atau lebih baru.</template>
      <template v-else>Belum ada versi perbaikan. Pertimbangkan library pengganti.</template>
    </p>
    <template v-if="baris && !c.berbahaya">
      <p v-if="!c.langsung && eko !== 'PyPI'">Library ini dibawa oleh library lain. Kalau perintah di bawah belum menaikkannya, perbarui library yang membawanya.</p>
      <p v-if="besar">Ini lompatan versi besar. Baca dulu panduan pembaruannya, lalu uji proyeknya.</p>
      <p v-if="c.target && (c.tanpaPerbaikan || c.sisa)">Setelah diperbarui, masih ada celah yang belum punya perbaikan.</p>
      <button class="cmd" @click="salinPerintah"><code>{{ baris }}</code><Icon :name="tersalin ? 'check' : 'copy'" /><span class="sr" role="status">{{ tersalin ? 'Tersalin' : 'Salin perintah' }}</span></button>
    </template>
    <ul class="holes">
      <li v-for="x in c.celah" :key="x.id">
        <details>
          <summary><strong>{{ x.judul }}</strong><span class="meta"><Score :c="x" /><b v-if="x.attack">Sudah dipakai menyerang</b><span>{{ x.id }}</span></span></summary>
          <p>{{ x.arti }} {{ x.cara }}</p>
          <p>{{ x.perbaikan ? `Diperbaiki di versi ${x.perbaikan}.` : 'Belum ada versi perbaikan.' }}</p>
          <a class="link" :href="x.sumber" target="_blank" rel="noopener">Sumber di OSV <Icon name="external-link" /></a>
        </details>
      </li>
    </ul>
  </article>
</template>
