<script setup>
import { onMounted, ref } from 'vue'
const got = ref('waiting')
onMounted(async () => {
  try {
    got.value = (await import('https://cdn.jsdelivr.net/npm/d3-array@3.2.4/+esm')).max([1, 4, 2])
  } catch (e) {
    got.value = String(e.message)
  }
})
</script>
<template><h1>{{ got }}</h1></template>
