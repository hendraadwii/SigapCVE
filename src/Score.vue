<!-- Tag skor: dua potong yang bertemu di garis petir, bentuknya dari logo. -->
<script setup>
// plain: tingkatnya saja, untuk library yang berisi banyak celah.
defineProps({ c: Object, plain: Boolean })
const level = (c) => c.severity === 'Kritis' ? 'kritis' : c.severity === 'Tinggi' ? 'tinggi' : 'biasa'
</script>

<template>
  <span class="tag" :class="level(c)"><span v-if="!plain && (c.score !== null || c.severity === 'Belum dinilai')">{{ c.score === null ? '?' : c.score.toFixed(1).replace('.', ',') }}</span><span>{{ c.severity }}</span></span>
</template>
