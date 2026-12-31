<!-- Laporan yang hanya muncul saat dicetak atau disimpan sebagai PDF. -->
<script setup>
import { computed } from 'vue'

const props = defineProps({ judul: String, kesimpulan: String, catatan: String, kolom: Array, baris: Array, maks: Number, terlewat: Number, sumber: String })
const tampil = computed(() => props.baris.slice(0, props.maks))
const tanggal = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

// Nama file PDF mengikuti judul halaman.
function cetak() {
  const lama = document.title
  document.title = `Laporan ${props.judul}`.replace(/[\\/:*?"<>|]/g, ' ')
  addEventListener('afterprint', () => { document.title = lama }, { once: true })
  print()
}
defineExpose({ cetak })
</script>

<template>
  <Teleport to="body">
    <section class="report">
      <img class="watermark" src="/logo.svg" alt="">
      <p>Laporan celah keamanan, {{ tanggal }}</p>
      <h1>{{ judul }}</h1>
      <h2>{{ kesimpulan }}</h2>
      <p>{{ catatan }}</p>
      <table v-if="tampil.length">
        <thead><tr><th v-for="k in kolom" :key="k">{{ k }}</th></tr></thead>
        <tbody><tr v-for="(b, i) in tampil" :key="i"><td v-for="(isi, n) in b" :key="n">{{ isi }}</td></tr></tbody>
      </table>
      <p v-if="baris.length > maks">Ditampilkan {{ maks }} dengan skor tertinggi dari {{ baris.length }}.</p>
      <p v-if="terlewat">Di luar daftar ini, {{ terlewat }} lainnya juga sudah dipakai menyerang walau skornya lebih rendah.</p>
      <p>Dibuat dengan SigapCVE. Sumber: {{ sumber }}. Cocokkan lagi dengan pengumuman resmi vendor sebelum bertindak.</p>
    </section>
  </Teleport>
</template>
