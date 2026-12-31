<script>
import { shallowReactive } from 'vue'
import { BRANDS, UI } from './icons.js'

const brands = shallowReactive({ ...BRANDS })
let more
// Logo yang jarang dipakai diunduh belakangan.
export function loadMoreIcons() {
  more ??= import('./icons-more.js').then((m) => { Object.assign(brands, m.default) }).catch(() => { more = undefined })
  return more
}
// Merek yang warnanya terlalu gelap untuk bidang hitam (kecerahan relatif menurut WCAG).
function isDark(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.17
}
</script>

<script setup>
defineProps({ name: String })
</script>

<template>
  <svg v-if="brands[name]" class="icon brand-icon" :class="{ dark: isDark(brands[name][0]) }" :style="{ '--brand': brands[name][0] }" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="brands[name][1]" /></svg>
  <!-- Isi UI berasal dari berkas ikon lokal, bukan dari pengguna. -->
  <svg v-else class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="UI[name] ?? UI.layers" />
</template>
