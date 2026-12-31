<!-- Tombol dua potong dengan sambungan garis petir dari logo. Saat disentuh, kedua potongnya merapat. -->
<script setup>
import Icon from './Icon.vue'

defineProps({ icon: String, href: String, main: Boolean })
</script>

<template>
  <component :is="href ? 'a' : 'button'" class="act" :class="{ main }" :type="href ? undefined : 'button'" :href="href" :target="href && '_blank'" :rel="href && 'noopener'">
    <span><Icon :name="icon" /></span><span><slot /></span>
  </component>
</template>
