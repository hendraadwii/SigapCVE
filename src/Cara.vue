<!-- Cara memakai SigapCVE di proyek sendiri: langkahnya bisa diklik, dan terminalnya memperagakan. -->
<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from './Icon.vue'
import Logo from './Logo.vue'
import { salin } from './salin.js'

const PERINTAH = 'npx github:hendraadwii/SigapCVE'
const KALIMAT = 'Baca https://raw.githubusercontent.com/hendraadwii/SigapCVE/main/skills/sigapcve/SKILL.md lalu ikuti petunjuknya untuk memeriksa proyek ini.'
const TEMUAN = [
  { nama: 'jquery 3.3.1', dari: 'assets/js/jquery.min.js', ket: 'dipakai menyerang', ke: '3.5.0', warna: 'merah' },
  { nama: 'codeigniter 3.1.11', dari: 'system/core/CodeIgniter.php', ket: 'kritis', ke: '4.4.3', warna: 'kuning' },
  { nama: 'moment 2.29.4', dari: 'package-lock.json', ket: 'sedang', ke: '2.31.0', warna: 'redup' }
]
const BERKAS = ['package-lock.json', 'composer.json', 'system/core/CodeIgniter.php', 'assets/js/jquery.min.js', 'docker-compose.yml', 'SQL/data.sql', 'views/home.php', 'php -v']
// Tiap baris milik satu langkah. ketik: diketik huruf demi huruf. tunggu: logo bergerak dulu, lalu teksnya muncul.
const CARA = {
  terminal: {
    nama: 'Terminal', salin: PERINTAH,
    langkah: [['Buka terminal di folder proyek', 'Butuh Node.js 22 ke atas.'], ['Jalankan perintah ini'], ['Lihat mana yang harus diperbarui', 'Hanya membaca, kode Anda tidak dikirim.']],
    baris: [
      { l: 0, ketik: 'cd proyek-saya', jeda: 500 }, { l: 1, ketik: PERINTAH, jeda: 350 },
      { l: 2, tunggu: 'Membaca proyek', teks: '35 library dan teknologi diperiksa', jeda: 300 },
      { l: 2, batang: true, jeda: 700 },
      { l: 2, judul: 'Masih ada celah: 3', jeda: 250 }, ...TEMUAN.map((t) => ({ l: 2, temuan: t, jeda: 320 })), { l: 2, aman: 'Tidak ada celah tercatat: 32' }
    ]
  },
  agent: {
    nama: 'AI agent', salin: KALIMAT,
    langkah: [['Buka AI agent di folder proyek', 'Claude Code, Cursor, atau sejenisnya.'], ['Tempel kalimat ini'], ['Setujui perbaikannya', 'Tidak ada yang diubah sebelum Anda setuju.']],
    baris: [
      { l: 0, ketik: 'claude', jeda: 500 }, { l: 1, ketik: KALIMAT, cepat: true, jeda: 350 },
      { l: 2, tunggu: 'Membaca proyek dan menjalankan SigapCVE', teks: 'Ada 3 yang masih punya celah. Paling mendesak jQuery 3.3.1, karena sudah dipakai menyerang. Perbarui ke 3.5.0?', jeda: 900 },
      { l: 2, ketik: 'ya, perbarui', jeda: 300 }, { l: 2, tunggu: 'Memperbarui, lalu memeriksa ulang', teks: 'Selesai, lalu diperiksa ulang:', jeda: 300 }, { l: 2, aman: 'jquery 3.5.0, tidak ada lagi yang dipakai menyerang' }
    ]
  }
}

const mode = ref('terminal')
const cara = computed(() => CARA[mode.value])
const sampai = ref(-1) // baris terakhir yang sudah tampil
const huruf = ref(0) // jumlah huruf yang sudah diketik di baris itu
const menunggu = ref(false)
const berkas = ref(0) // file yang sedang dibaca di peragaan
const jalan = ref(false)
const langkah = ref(0)
const tersalin = ref(false)
const kotak = ref(null)
let putaran = 0
let pengamat

const diam = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function selesai() {
  putaran++
  sampai.value = cara.value.baris.length - 1
  huruf.value = Infinity
  menunggu.value = jalan.value = false
  langkah.value = 2
}

// Memperagakan mulai dari satu langkah. Langkah sebelumnya langsung tampil utuh.
async function putar(dari = 0) {
  if (diam()) { selesai(); langkah.value = dari; return }
  const ini = ++putaran
  const jeda = (ms) => new Promise((ok) => setTimeout(() => { if (ini === putaran) ok() }, ms)) // putaran lama berhenti di sini
  const { baris } = cara.value
  const awal = baris.findIndex((b) => b.l === dari)
  sampai.value = awal - 1
  huruf.value = Infinity
  menunggu.value = false
  jalan.value = true
  langkah.value = dari
  await jeda(350)
  for (let i = awal; i < baris.length; i++) {
    const b = baris[i]
    langkah.value = b.l
    huruf.value = b.ketik ? 0 : Infinity
    menunggu.value = Boolean(b.tunggu)
    sampai.value = i
    if (b.ketik) for (const n = b.cepat ? 3 : 1; huruf.value < b.ketik.length;) { await jeda(b.cepat ? 24 : 42); huruf.value += n }
    if (b.tunggu) {
      for (berkas.value = 0; berkas.value < BERKAS.length - 1; berkas.value++) await jeda(260)
      await jeda(260)
      menunggu.value = false
    }
    await jeda(b.jeda ?? 200)
  }
  jalan.value = false
}
function ganti(m) {
  mode.value = m
  tersalin.value = false
  putar()
}
async function salinTeks() {
  tersalin.value = await salin(cara.value.salin)
}

const tampil = (i) => i <= sampai.value
const terketik = (b, i) => i < sampai.value ? b.ketik : b.ketik.slice(0, huruf.value)

onMounted(() => {
  pengamat = new IntersectionObserver(([x]) => { if (x.isIntersecting) { pengamat.disconnect(); putar() } }, { threshold: 0.7 })
  pengamat.observe(kotak.value)
})
onBeforeUnmount(() => { putaran++; pengamat?.disconnect() })
</script>

<template>
  <section class="cara" aria-labelledby="cara-judul">
    <div class="cara-isi">
      <h2 id="cara-judul">Periksa proyek Anda sendiri</h2>
      <div class="tabs" role="group" aria-label="Cara memeriksa">
        <button v-for="(c, m) in CARA" :key="m" type="button" :aria-pressed="mode === m" @click="ganti(m)">{{ c.nama }}</button>
      </div>
      <ol>
        <li v-for="([judul, ket], n) in cara.langkah" :key="mode + n" :class="{ kini: langkah === n }">
          <button type="button" :aria-current="langkah === n ? 'step' : undefined" @click="putar(n)"><i>{{ n + 1 }}</i><span><strong>{{ judul }}</strong><small v-if="ket">{{ ket }}</small></span></button>
          <div v-if="n === 1" class="perintah">
            <code>{{ cara.salin }}</code>
            <button type="button" @click="salinTeks"><Icon :name="tersalin ? 'check' : 'copy'" />{{ tersalin ? 'Tersalin' : 'Salin' }}</button>
          </div>
        </li>
      </ol>
      <p class="sr" role="status">{{ tersalin ? 'Teks sudah disalin' : '' }}</p>
    </div>

    <div ref="kotak" class="layar" :class="{ sibuk: menunggu }">
      <Logo class="bayang" />
      <div class="layar-atas"><p class="tab"><span><Icon name="terminal" /></span><span>SigapCVE</span></p><button type="button" @click="jalan ? selesai() : putar()">{{ jalan ? 'Lewati' : 'Ulangi' }}</button></div>
      <!-- Semua baris sudah menempati tempatnya sejak awal, supaya tingginya tidak berubah selama peragaan. -->
      <div class="layar-isi" role="img" :aria-label="`Peragaan: ${cara.langkah.map(([j]) => j).join(', lalu ')}`">
        <div v-for="(b, i) in cara.baris" :key="mode + i" class="baris" :class="{ ada: tampil(i), masuk: !b.ketik }">
          <p v-if="b.ketik" class="ketik"><b>&gt;</b><span>{{ tampil(i) ? terketik(b, i) : '' }}<i v-if="i === sampai && jalan" class="kursor" /><span class="sisa">{{ tampil(i) ? b.ketik.slice(terketik(b, i).length) : b.ketik }}</span></span></p>
          <p v-else-if="b.judul" class="judul">{{ b.judul }}</p>
          <p v-else-if="b.temuan" class="temuan" :class="b.temuan.warna"><strong>{{ b.temuan.nama }}</strong><span>{{ b.temuan.ket }}</span><em>→ {{ b.temuan.ke }}</em><small>{{ b.temuan.dari }}</small></p>
          <p v-else-if="b.batang" class="batang"><i /><i /><i /><i /></p>
          <p v-else-if="b.aman" class="aman"><Icon name="check" />{{ b.aman }}</p>
          <p v-else class="jawab"><span :class="{ sisa: b.tunggu && i === sampai && menunggu }">{{ b.teks }}</span><span v-if="b.tunggu && i === sampai && menunggu" class="tunggu"><Logo /><span>{{ b.tunggu }}<small>{{ BERKAS[berkas] }}</small></span></span></p>
        </div>
      </div>
    </div>
  </section>
</template>
