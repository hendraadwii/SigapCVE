<!-- Detail satu celah: diperbarui ke mana, penjelasannya, lalu keterangan berlabel. -->
<script setup>
import { computed } from 'vue'
import Icon from './Icon.vue'
import Score from './Score.vue'
import { rentang } from './cve.js'

const props = defineProps({ c: Object })
const emit = defineEmits(['ask'])

const versi = computed(() => props.c.produk[0]?.perbaikan.slice(0, 4) ?? [])
// Labelnya sudah menjelaskan, jadi awal kalimatnya tidak perlu diulang.
const pendek = (kalimat, awal) => {
  const isi = kalimat.replace(awal, '')
  return isi.charAt(0).toUpperCase() + isi.slice(1)
}
const persen = computed(() => (props.c.epss * 100).toFixed(1).replace('.', ','))
</script>

<template>
  <article class="detail">
    <h2>{{ c.judul }}</h2>
    <p class="meta"><Score :c="c" /><b v-if="c.exploited">Sudah dipakai menyerang</b><span>{{ c.id }}</span></p>

    <div v-if="versi.length" class="update">
      <p>Perbarui ke</p>
      <ul><li v-for="v in versi" :key="v">{{ v }}</li></ul>
      <p v-if="versi.length > 1">Pilih yang seserinya dengan versi Anda.</p>
    </div>
    <div v-else class="update">
      <ul><li>Pasang versi terbaru</li></ul>
      <p>Versi perbaikannya tidak disebutkan di sumbernya.</p>
    </div>

    <p>{{ c.arti }}</p>

    <dl class="facts">
      <div v-if="c.cara"><dt><span><Icon name="crosshair" /></span><span>Cara diserang</span></dt><dd>{{ pendek(c.cara, /^Bisa diserang /) }}</dd></div>
      <div v-if="c.akibat"><dt><span><Icon name="triangle-alert" /></span><span>Akibatnya</span></dt><dd>{{ pendek(c.akibat, /^Penyerang bisa /) }}</dd></div>
      <div v-if="c.produk.some((p) => p.versi)">
        <dt><span><Icon name="layers" /></span><span>Terdampak</span></dt>
        <dd>
          <template v-for="p in c.produk" :key="p.nama">
            <strong>{{ p.nama }}</strong>
            <ul v-if="p.versi"><li v-for="r in rentang(p.versi)" :key="r">{{ r }}</li></ul>
          </template>
          <p v-if="c.produkLain">dan {{ c.produkLain }} produk lain</p>
        </dd>
      </div>
      <div v-if="c.epss !== null">
        <dt><span><Icon name="gauge" /></span><span>Peluang</span></dt>
        <dd><strong>{{ persen }}%</strong> diserang dalam 30 hari<i class="meter" :class="{ high: c.epss >= 0.1 }"><i :style="{ width: `${c.epss * 100}%` }" /></i></dd>
      </div>
      <div v-if="c.istilah"><dt><span><Icon name="tag" /></span><span>Istilah</span></dt><dd>{{ c.istilah }}</dd></div>
    </dl>

    <p class="actions">
      <button class="link" @click="emit('ask', [c])"><Icon name="copy" />Salin untuk AI</button>
      <a class="link" :href="c.id.startsWith('CVE-') ? `https://nvd.nist.gov/vuln/detail/${c.id}` : c.sumber" target="_blank" rel="noopener"><Icon name="external-link" />Sumber di {{ c.id.startsWith('CVE-') ? 'NVD' : 'OSV.dev' }}</a>
    </p>
  </article>
</template>
