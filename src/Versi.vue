<!-- Pertanyaan "saya kena atau tidak?": pilih produk, tulis versinya. -->
<script setup>
import Icon from './Icon.vue'

defineProps({ options: Object }) // { utama, lain }
const produk = defineModel('produk')
const versi = defineModel('versi')
</script>

<template>
  <div class="versi">
    <label for="versi">Cek versi yang Anda pakai</label>
    <div>
      <select v-if="options.utama.length + options.lain.length > 1" v-model="produk" aria-label="Produk yang Anda pakai">
        <template v-if="options.lain.length">
          <optgroup label="Produk utama"><option v-for="n in options.utama" :key="n">{{ n }}</option></optgroup>
          <optgroup label="Produk lain yang terkait"><option v-for="n in options.lain" :key="n">{{ n }}</option></optgroup>
        </template>
        <option v-for="n in options.utama" v-else :key="n">{{ n }}</option>
      </select>
      <span v-else>{{ produk }}</span>
      <input id="versi" v-model="versi" maxlength="30" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Nomor versi" @keydown.enter="$event.target.blur()">
      <button v-if="versi" type="button" aria-label="Hapus versi" @click="versi = ''"><Icon name="x" /></button>
    </div>
  </div>
</template>
