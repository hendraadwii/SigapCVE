<script setup>
// Daftar celah dengan satu saringan: kapan harus dikerjakan. Di laptop detailnya di samping,
// di HP sebagai lembar dari bawah layar.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Detail from './Detail.vue'
import Icon from './Icon.vue'
import Score from './Score.vue'
import { ago, time } from './cve.js'
import { priority } from './prompt.js'

const props = defineProps({ items: Array, label: String, urut: Boolean }) // urut: pertahankan urutan yang diberikan
const emit = defineEmits(['ask'])

const GROUPS = [
  { name: 'Hari ini', why: 'Sudah dipakai menyerang. Kerjakan sekarang.' },
  { name: 'Minggu ini', why: 'Peluang diserangnya besar, 10% ke atas dalam 30 hari.' },
  { name: 'Bulan ini', why: 'Skornya kritis, tapi belum tercatat diserang.' },
  { name: 'Rutin', why: 'Cukup ikut jadwal pembaruan biasa.' }
]
const narrow = ref(false)
const group = ref(null) // null: semua
const page = ref(0)
const selected = ref(null)
const mentions = ref(false)
const sheet = ref(null)
const head = ref(null)

const about = computed(() => props.items.filter((c) => c.about))
const others = computed(() => props.items.length - about.value.length)
const counts = computed(() => GROUPS.map((_, i) => about.value.filter((c) => priority(c) === i).length))
const list = computed(() => (group.value === null && mentions.value ? props.items : about.value)
  .filter((c) => group.value === null || priority(c) === group.value)
  .sort((a, b) => props.urut ? 0 : time(b.published) - time(a.published)))
const size = 8
const pages = computed(() => Math.max(1, Math.ceil(list.value.length / size)))
const rows = computed(() => list.value.slice(page.value * size, (page.value + 1) * size))
const picked = computed(() => list.value.find((c) => c.id === selected.value) ?? null)
const shown = computed(() => picked.value ?? (narrow.value ? null : rows.value[0] ?? null))

watch(() => props.label, () => { group.value = null; mentions.value = false })
watch([group, mentions, () => props.items], () => { page.value = 0; selected.value = null })
function turn(by) {
  page.value += by
  selected.value = null
  if (head.value.getBoundingClientRect().top < 0) head.value.scrollIntoView({ block: 'start' })
}

watch([picked, narrow], async () => {
  await nextTick()
  if (narrow.value && picked.value) {
    if (!sheet.value.open) sheet.value.showModal()
    sheet.value.scrollTop = 0
  } else if (sheet.value?.open) sheet.value.close()
})

const media = matchMedia('(max-width: 860px)')
const resize = () => { narrow.value = media.matches }
resize()
onMounted(() => media.addEventListener('change', resize))
onBeforeUnmount(() => media.removeEventListener('change', resize))
</script>

<template>
  <div ref="head" class="list">
    <div class="split" aria-hidden="true"><i v-for="(n, i) in counts" v-show="n" :key="i" :class="[`p${i}`, { off: group !== null && group !== i }]" :style="{ flexGrow: Math.max(n, about.length * 0.012) }" /></div>
    <div class="groups" role="group" aria-label="Kapan harus dikerjakan">
      <button :aria-pressed="group === null" @click="group = null"><i class="all" />Semua <span>{{ about.length }}</span></button>
      <button v-for="(g, i) in GROUPS" :key="g.name" :aria-pressed="group === i" :disabled="!counts[i]" @click="group = i"><i :class="`p${i}`" />{{ g.name }} <span>{{ counts[i] }}</span></button>
    </div>
    <p v-if="group !== null" class="why">{{ GROUPS[group].why }}</p>

    <div class="browse">
      <div>
        <ul>
          <li v-for="c in rows" :key="c.id">
            <button :aria-pressed="c.id === shown?.id" @click="selected = c.id">
              <strong><i v-if="c.attack" class="dot" />{{ c.judul }}</strong>
              <span><slot name="info" :c="c"><Score :c="c" /><b v-if="c.attack">Sudah dipakai menyerang</b><span>{{ c.tahun ?? ago(time(c.published)) }}</span><span v-if="!c.about">hanya menyebut {{ label }}</span><span v-if="c.hasil === 'cek'">Perlu dicek manual</span></slot></span>
            </button>
          </li>
        </ul>
        <div v-if="pages > 1" class="pager">
          <button :disabled="page === 0" aria-label="Sebelumnya" @click="turn(-1)"><Icon name="chevron-left" /></button>
          <span>{{ page + 1 }} dari {{ pages }}</span>
          <button :disabled="page === pages - 1" aria-label="Berikutnya" @click="turn(1)"><Icon name="chevron-right" /></button>
        </div>
        <button v-if="others && group === null" class="link" @click="mentions = !mentions">{{ mentions ? 'Sembunyikan' : 'Tampilkan juga' }} {{ others }} yang hanya menyebut {{ label }}</button>
      </div>
      <aside v-if="!narrow && shown" aria-label="Detail celah"><slot name="detail" :c="shown"><Detail :key="shown.id" :c="shown" @ask="(x) => emit('ask', x)" /></slot></aside>
    </div>

    <dialog ref="sheet" class="sheet" aria-label="Detail celah" @close="selected = null" @click="$event.target === sheet && sheet.close()">
      <template v-if="narrow && picked">
        <button class="shut" autofocus aria-label="Tutup" @click="sheet.close()"><Icon name="x" /></button>
        <slot name="detail" :c="picked"><Detail :c="picked" @ask="(x) => emit('ask', x)" /></slot>
      </template>
    </dialog>
  </div>
</template>
