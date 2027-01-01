<!-- Halaman "Yang saya pakai": semua teknologi yang disimpan, yang paling mendesak di atas. -->
<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import Act from './Act.vue'
import Icon, { loadMoreIcons } from './Icon.vue'
import Logo from './Logo.vue'
import Pindah from './Pindah.vue'
import Report from './Report.vue'
import { nilaiVersi, pakaiRiwayat } from './nilai.js'
import { baru, cari, CONTOH, dariTautan, gantiVersi, hapus, kosongkan, kunci, MAKS, saya, simpan, tandai } from './saya.js'
import { buildSayaShare, whatsapp } from './share.js'
import { tech } from './tech.js'
import { baca } from './versi.js'

const emit = defineEmits(['buka'])
const hasil = reactive({}) // kunci: hasil nilaiVersi
const laporan = ref(null)
const pindah = ref(null)

// Daftar dari tautan tidak langsung masuk. Pemiliknya memilih dulu.
const kiriman = ref([])
function bacaKiriman() {
  const list = dariTautan(location.hash).filter((x) => !cari(x))
  if (location.hash) history.replaceState(null, '', '?saya')
  if (list.length) kiriman.value = list.slice(0, MAKS - saya.value.length)
}
function terima() {
  simpan(...kiriman.value)
  kiriman.value = []
}
const contoh = computed(() => saya.value.length === CONTOH.length && CONTOH.every(cari))

async function ambil(url) {
  try {
    return await (await fetch(url)).json()
  } catch { return { error: 'Server tidak bisa dihubungi.' } }
}
// Dua versi dari teknologi yang sama cukup sekali mengambil datanya.
function periksaSemua(daftar) {
  const cves = new Map()
  for (const x of daftar) {
    const { term, produk, versi } = x
    if (!cves.has(term)) cves.set(term, ambil(`/api/cves?q=${encodeURIComponent(term)}`))
    Promise.all([cves.get(term), pakaiRiwayat(term, produk, versi) ? ambil(`/api/versi?${new URLSearchParams({ q: term, versi })}`) : null]).then(([data, lama]) => {
      const h = nilaiVersi({ term, produk, versi, data, lama })
      // Penyegaran yang gagal tidak menghapus hasil sebelumnya.
      if (h.error && hasil[kunci(x)] && !hasil[kunci(x)].error) return
      hasil[kunci(x)] = h
      if (!x.tahu && !h.error) tandai(x, h.celah.map((c) => c.id))
    })
  }
}
watch(saya, (list) => periksaSemua(list.filter((x) => !(kunci(x) in hasil))))
let jam
onMounted(() => {
  bacaKiriman()
  addEventListener('hashchange', bacaKiriman)
  if ([...saya.value, ...kiriman.value].some((x) => !tech(x.term).popular)) loadMoreIcons()
  periksaSemua(saya.value)
  jam = setInterval(() => periksaSemua(saya.value), 60 * 60_000)
})
onBeforeUnmount(() => { clearInterval(jam); removeEventListener('hashchange', bacaKiriman) })

const urutan = (h) => !h ? 3 : h.danger ? 0 : h.kena ? 1 : h.error || h.cek ? 2 : 4
const daftar = computed(() => saya.value.map((x) => ({ x, id: kunci(x), h: hasil[kunci(x)] }))
  .map((b) => ({ ...b, baru: b.h ? baru(b.x, b.h.celah) : 0 }))
  .sort((a, b) => urutan(a.h) - urutan(b.h) || (b.h?.kena ?? 0) - (a.h?.kena ?? 0)))
const status = (h) => h.error ? 'Belum bisa diperiksa' : h.kena ? `${h.kena} celah` : h.cek ? `${h.cek} perlu dicek manual` : h.penuh ? 'Tidak ada celah tercatat' : 'Tidak ada celah baru'
const ket = (h) => h.error || (h.kurang.length ? 'Datanya belum lengkap' : h.penuh ? '' : 'Dicek 90 hari terakhir')

const sibuk = computed(() => daftar.value.filter((b) => !b.h).length)
const danger = computed(() => daftar.value.some((b) => b.h?.danger))
const jumlah = (f) => daftar.value.filter((b) => b.h && f(b.h)).length
// Hanya boleh menenangkan kalau semuanya berhasil diperiksa.
const verdict = computed(() => {
  const total = daftar.value.length, kena = jumlah((h) => h.kena), gagal = jumlah((h) => h.error), cek = jumlah((h) => !h.kena && h.cek)
  const baruSemua = daftar.value.reduce((n, b) => n + b.baru, 0)
  const note = [
    danger.value && 'Ada yang sudah dipakai menyerang',
    baruSemua && `${baruSemua} celah baru sejak terakhir Anda lihat`,
    kena > 0 && cek > 0 && `${cek} lagi perlu dicek manual`,
    gagal && `${gagal} belum bisa diperiksa`
  ].filter(Boolean).join('. ')
  if (sibuk.value) return { text: 'Sedang memeriksa', note: `${total - sibuk.value} dari ${total} selesai` }
  if (kena) return { text: `${kena} dari ${total} punya celah`, note }
  if (gagal) return { text: 'Belum semua bisa diperiksa', note }
  if (cek) return { text: `${cek} dari ${total} perlu dicek manual`, note: note || 'Datanya tidak cukup untuk memastikan' }
  return { text: 'Tidak ada celah yang ditemukan', note: note || `Semua ${total} teknologi sudah diperiksa` }
})

function ubah(x, event) {
  const versi = event.target.value.trim()
  if (versi === x.versi) return
  const kembar = saya.value.some((y) => kunci(y) === kunci({ ...x, versi }))
  if (baca(versi) && !kembar) gantiVersi(x, versi)
  else event.target.value = x.versi
}
const baris = computed(() => daftar.value.filter((b) => b.h).map(({ x, h }) => [x.produk, x.versi, `${status(h)}${h.danger ? ', sudah diserang' : ''}`, h.target ?? '-']))
const share = computed(() => whatsapp(buildSayaShare({ verdict: verdict.value.text, baris: daftar.value.filter((b) => b.h).map(({ x, h }) => ({ nama: `${x.produk} ${x.versi}`, status: status(h), danger: h.danger, target: h.target })) })))
</script>

<template>
  <section class="band">
    <div class="verdict" aria-live="polite">
      <p class="who"><Icon name="bookmark" />Yang saya pakai</p>
      <template v-if="kiriman.length">
        <h1>Tambahkan {{ kiriman.length }} teknologi?</h1>
        <p>Dari tautan yang Anda buka: {{ kiriman.map((x) => `${x.produk} ${x.versi}`).join(', ') }}.</p>
        <p class="pilih"><button class="solid" @click="terima">Tambahkan</button><button class="ghost" @click="kiriman = []">Abaikan</button></p>
      </template>
      <template v-else-if="saya.length">
        <h1><i v-if="danger && !sibuk" class="dot" />{{ verdict.text }}</h1>
        <p>{{ verdict.note }}</p>
        <div v-if="!sibuk" class="acts">
          <Act icon="whatsapp" :href="share">Bagikan</Act>
          <Act icon="printer" @click="laporan.cetak()">Cetak</Act>
          <Act icon="external-link" @click="pindah.buka()">Pindahkan</Act>
        </div>
      </template>
      <template v-else>
        <h1>Belum ada yang disimpan</h1>
        <p>Cari teknologinya, tulis versi Anda, lalu tekan Simpan. Semuanya akan terkumpul di sini dan diperiksa ulang setiap dibuka.</p>
        <p class="pilih"><button class="solid" @click="simpan(...CONTOH)">Pakai contoh</button></p>
      </template>
    </div>
  </section>

  <main v-if="saya.length">
    <ul class="milikku">
      <li v-for="{ x, id, h, baru: n } in daftar" :key="id" :class="{ bahaya: h?.danger }">
        <button class="nama" @click="emit('buka', x)"><Icon :name="tech(x.term).icon" /><strong>{{ x.produk }}</strong></button>
        <input :value="x.versi" maxlength="30" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" :aria-label="`Versi ${x.produk}`" @change="ubah(x, $event)" @keydown.enter="$event.target.blur()">
        <p v-if="!h" class="status tunggu"><Logo /><span>Memeriksa</span></p>
        <p v-else class="status">
          <strong><i v-if="h.danger" class="dot" />{{ status(h) }}</strong><span v-if="n" class="baru">{{ n }} baru</span>
          <b v-if="h.danger">Sudah dipakai menyerang</b><small v-else-if="ket(h)">{{ ket(h) }}</small>
        </p>
        <p class="ke"><template v-if="h?.target && h.kena"><Icon name="arrow-right" /><span class="sr">Perbarui ke </span>{{ h.target }}</template></p>
        <button class="buang" :aria-label="`Hapus ${x.produk} ${x.versi}`" @click="hapus(x)"><Icon name="x" /></button>
      </li>
    </ul>
    <p v-if="contoh" class="hint">Ini hanya contoh. Coba ganti salah satu nomor versinya, atau <button class="link" @click="kosongkan">hapus contoh ini</button></p>
    <p v-else class="hint">Sudah memperbarui? Ganti nomor versinya di sini. Daftar ini hanya tersimpan di browser Anda.</p>
  </main>
  <Pindah ref="pindah" />
  <Report v-if="saya.length" ref="laporan" judul="Yang saya pakai" :kesimpulan="verdict.text" :catatan="verdict.note" :kolom="['Teknologi', 'Versi sekarang', 'Hasil', 'Perbarui ke']" :baris="baris" :maks="30" :terlewat="0" sumber="OSV.dev, NVD, CISA KEV, dan FIRST EPSS" />
</template>
