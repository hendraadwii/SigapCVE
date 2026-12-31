<!-- Pertanyaan "saya kena atau tidak?": pilih produk, tulis versinya. -->
<script setup>
import Icon from './Icon.vue'

defineProps({ options: Array })
const produk = defineModel('produk')
const versi = defineModel('versi')
</script>

<template>
  <div class="versi">
    <select v-if="options.length > 1" v-model="produk" aria-label="Produk yang Anda pakai">
      <option v-for="n in options" :key="n">{{ n }}</option>
    </select>
    <input v-model="versi" maxlength="30" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Versi yang Anda pakai" :placeholder="options.length > 1 ? 'Versi Anda' : `Versi ${options[0]} Anda`" @keydown.enter="$event.target.blur()">
    <button v-if="versi" type="button" aria-label="Hapus versi" @click="versi = ''"><Icon name="x" /></button>
  </div>
</template>
