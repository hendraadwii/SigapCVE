<script setup>
// Jendela untuk menyalin teks siap tempel ke AI.
import { computed, ref, watch } from 'vue'
import Icon from './Icon.vue'
import { buildPrompt } from './prompt.js'

const props = defineProps({ label: String, items: Array, total: Number, mine: String })
const emit = defineEmits(['close'])

const box = ref(null)
const text = ref(null)
const mode = ref('chat')
const version = ref('')
const copied = ref('')

const prompt = computed(() => props.items
  ? buildPrompt({ label: props.label, items: props.items, total: props.total, version: version.value, mode: mode.value }) : '')

watch(() => props.items, (items) => {
  copied.value = ''
  if (items && props.mine) version.value = props.mine
  if (items) box.value.showModal()
  else if (box.value.open) box.value.close()
}, { flush: 'post' })
watch(prompt, () => { copied.value = '' })

async function copy() {
  try {
    await navigator.clipboard.writeText(prompt.value)
    copied.value = 'ya'
  } catch {
    // Clipboard API tidak tersedia di alamat http biasa, misalnya saat dibuka dari HP lewat IP.
    text.value.focus()
    text.value.select()
    copied.value = document.execCommand('copy') ? 'ya' : 'gagal'
  }
}
</script>

<template>
  <dialog ref="box" class="ask" aria-labelledby="ask-title" @close="emit('close')" @click="$event.target === box && box.close()">
    <form v-if="items" method="dialog" @submit.prevent="copy">
      <header>
        <h2 id="ask-title">Salin untuk AI</h2>
        <button type="button" class="shut" aria-label="Tutup" @click="box.close()"><Icon name="x" /></button>
      </header>
      <div class="switch" role="group" aria-label="Jenis AI">
        <button type="button" :aria-pressed="mode === 'chat'" @click="mode = 'chat'">Untuk ditanya</button>
        <button type="button" :aria-pressed="mode === 'proyek'" @click="mode = 'proyek'">Untuk memeriksa proyek</button>
      </div>
      <p class="hint">{{ mode === 'chat' ? 'Tempel ke ChatGPT, Claude, Gemini, atau sejenisnya.' : 'Tempel ke Claude Code, Cursor, atau AI lain yang bisa membuka file proyek Anda.' }}</p>
      <label>Versi {{ label }} yang Anda pakai <input v-model="version" maxlength="60" autocomplete="off" placeholder="boleh dikosongkan"></label>
      <textarea ref="text" :value="prompt" readonly rows="9" aria-label="Teks yang akan disalin" />
      <button class="copy" autofocus :class="{ done: copied === 'ya' }"><Icon :name="copied === 'ya' ? 'check' : 'copy'" />{{ copied === 'ya' ? 'Tersalin, tinggal tempel' : 'Salin teks' }}</button>
      <p v-if="copied === 'gagal'" class="hint" role="alert">Browser menolak menyalin otomatis. Teksnya sudah terpilih, salin manual dengan Ctrl+C atau tahan lalu pilih Salin.</p>
    </form>
  </dialog>
</template>
