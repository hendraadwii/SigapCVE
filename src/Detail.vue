<script setup>
import Icon from './Icon.vue'
import Score from './Score.vue'
import { fix } from './cve.js'

defineProps({ c: Object })
const emit = defineEmits(['ask'])
</script>

<template>
  <article class="detail">
    <h2>{{ c.judul }}</h2>
    <p class="meta"><Score :c="c" /><b v-if="c.exploited">Sudah dipakai menyerang</b><span>{{ c.id }}</span></p>
    <p class="fix">{{ fix(c) }}</p>
    <p>{{ c.arti }}</p>
    <dl>
      <template v-if="c.cara"><dt>Cara diserang</dt><dd>{{ c.cara }}</dd></template>
      <template v-if="c.akibat"><dt>Akibatnya</dt><dd>{{ c.akibat }}</dd></template>
      <template v-if="c.produk.length > 1 || c.produk[0]?.perbaikan.length">
        <dt>Versi terdampak</dt>
        <dd v-for="p in c.produk" :key="p.nama">{{ p.nama }}{{ p.versi ? `: ${p.versi}` : '' }}</dd>
        <dd v-if="c.produkLain">dan {{ c.produkLain }} produk lain</dd>
      </template>
      <template v-if="c.epss !== null"><dt>Peluang diserang</dt><dd>{{ (c.epss * 100).toFixed(1).replace('.', ',') }}% dalam 30 hari ke depan</dd></template>
      <template v-if="c.istilah"><dt>Istilah teknis</dt><dd>{{ c.istilah }}</dd></template>
    </dl>
    <p class="actions">
      <button class="link" @click="emit('ask', [c])">Salin untuk AI</button>
      <a class="link" :href="`https://nvd.nist.gov/vuln/detail/${c.id}`" target="_blank" rel="noopener">Sumber di NVD <Icon name="external-link" /></a>
    </p>
  </article>
</template>
