<!-- Tag skor: dua potong yang bertemu di garis petir, bentuknya dari logo. -->
<script setup>
defineProps({ c: Object })
const level = (score) => score >= 9 ? 'kritis' : score >= 7 ? 'tinggi' : 'biasa'
</script>

<template>
  <span class="tag" :class="level(c.score)"><span>{{ c.score === null ? '?' : c.score.toFixed(1).replace('.', ',') }}</span><span>{{ c.severity }}</span></span>
</template>
