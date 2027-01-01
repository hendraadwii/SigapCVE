<!-- Jendela berisi tautan untuk membuka daftar yang sama di perangkat lain. -->
<script setup>
import { computed, ref } from 'vue'
import Icon from './Icon.vue'
import { salin } from './salin.js'
import { keTautan, saya } from './saya.js'
import { lokal } from './share.js'

const box = ref(null)
const isi = ref(null)
const tersalin = ref(null)
const tautan = computed(() => `${location.origin}${location.pathname}?saya${keTautan(saya.value)}`)
const sendiri = lokal(location.hostname)
function buka() {
  tersalin.value = null
  box.value.showModal()
}
defineExpose({ buka })
</script>

<template>
  <dialog ref="box" class="ask" aria-labelledby="pindah-judul" @click="$event.target === box && box.close()">
    <form method="dialog" @submit.prevent="salin(tautan, isi).then((ok) => tersalin = ok)">
      <header>
        <h2 id="pindah-judul">Buka di perangkat lain</h2>
        <button type="button" class="shut" aria-label="Tutup" @click="box.close()"><Icon name="x" /></button>
      </header>
      <p>Tautan ini berisi nama dan versi yang Anda pakai. Kirim hanya ke orang yang Anda percaya.</p>
      <textarea ref="isi" :value="tautan" readonly rows="4" aria-label="Tautan daftar" @focus="$event.target.select()" />
      <button class="copy" autofocus :class="{ done: tersalin }"><Icon :name="tersalin ? 'check' : 'copy'" />{{ tersalin ? 'Tersalin' : 'Salin tautan' }}</button>
      <p v-if="tersalin === false" class="hint" role="alert">Browser menolak menyalin otomatis. Ketuk tautannya, lalu salin manual.</p>
      <p v-if="sendiri" class="hint">SigapCVE ini berjalan di komputer Anda, jadi tautannya belum bisa dibuka dari perangkat lain.</p>
    </form>
  </dialog>
</template>
