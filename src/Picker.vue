<script setup>
// Kotak cari. Katalog baru terbuka saat dibutuhkan.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Icon, { loadMoreIcons } from './Icon.vue'
import { CATALOG, CATEGORIES, searchCatalog, tech } from './tech.js'

const props = defineProps({ term: String, recent: Array })
const emit = defineEmits(['pick'])

const root = ref(null)
const field = ref(null)
const open = ref(false)
const query = ref('')
const tab = ref('populer')
const tabs = [['populer', 'Populer'], ...Object.entries(CATEGORIES).map(([id, c]) => [id, c.name])]

const typed = computed(() => query.value.trim().replace(/\s+/g, ' ').toLowerCase())
const shown = computed(() => typed.value
  ? searchCatalog(typed.value).slice(0, 18)
  : CATALOG.filter((t) => tab.value === 'populer' ? t.popular : t.category === tab.value))
// Yang tidak ada di katalog tetap bisa dipantau dengan namanya.
const custom = computed(() => typed.value.length >= 2 && !CATALOG.some((t) => t.term === typed.value || t.label.toLowerCase() === typed.value) ? typed.value : null)

function show() {
  open.value = true
  loadMoreIcons()
}
function close() {
  open.value = false
  query.value = ''
}
function submit() {
  if (typed.value.length < 2) return
  const first = shown.value[0]
  const match = first && (first.label.toLowerCase().startsWith(typed.value) || first.term.startsWith(typed.value))
  pick(match ? first.term : typed.value)
}
function pick(term) {
  emit('pick', term)
  field.value.blur()
  close()
}

// Di HP pencarian memenuhi layar, jadi halaman di belakangnya dikunci.
watch(open, (on) => document.documentElement.classList.toggle('locked', on))

const outside = (event) => { if (open.value && !root.value.contains(event.target)) close() }
onMounted(() => document.addEventListener('pointerdown', outside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))
defineExpose({ focus: () => field.value.focus() })
</script>

<template>
  <div ref="root" class="picker" :class="{ open }" @keydown.esc="close(); field.blur()">
    <form role="search" @submit.prevent="submit">
      <Icon name="search" />
      <input
        ref="field" v-model="query" maxlength="40" autocomplete="off" enterkeyhint="done" :aria-expanded="open"
        aria-label="Cari teknologi yang ingin dicek" placeholder="Misalnya MikroTik" @focus="show" @input="show"
      >
      <button v-if="open" type="button" class="close" @click="close">Tutup</button>
    </form>

    <div v-if="open" class="panel">
      <template v-if="!typed">
        <p v-if="recent.length" class="recent">
          <span>Terakhir dicek:</span>
          <button v-for="t in recent" :key="t" @click="pick(t)">{{ tech(t).label }}</button>
        </p>
        <div class="tabs" role="tablist" aria-label="Kategori">
          <button v-for="[id, name] in tabs" :key="id" role="tab" :aria-selected="tab === id" @click="tab = id">{{ name }}</button>
        </div>
      </template>
      <div class="options">
        <button v-for="t in shown" :key="t.term" :aria-pressed="t.term === term" @click="pick(t.term)">
          <Icon :name="t.icon" /><span>{{ t.label }}</span><Icon v-if="t.term === term" class="on" name="check" />
        </button>
        <button v-if="custom" class="custom" @click="pick(custom)"><Icon name="arrow-right" /><span>Cek “{{ custom }}”</span></button>
      </div>
    </div>
  </div>
</template>
