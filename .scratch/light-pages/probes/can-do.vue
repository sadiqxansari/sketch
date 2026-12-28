<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStorage } from '@vueuse/core'

const said = ref({})
const note = (key, value) => (said.value = { ...said.value, [key]: value })
window.said = () => JSON.parse(JSON.stringify(said.value))
const kept = useStorage('kite-count', 0)
const route = useRoute()
const router = useRouter()
const script = (url) => new Promise((done, fail) => document.head.append(Object.assign(document.createElement('script'), { src: url, onload: done, onerror: () => fail(new Error('did not load')) })))

onMounted(async () => {
  note('remembered count', kept.value)
  note('count in the address', route.query.count || 'none')
  await script('https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js').then(() => note('d3 from a CDN script tag', window.d3.version), (e) => note('d3 from a CDN script tag', e.message))
  await script('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js').then(() => note('three.js from a CDN script tag', window.THREE.REVISION), (e) => note('three.js from a CDN script tag', e.message))
  await script('https://cdnjs.cloudflare.com/ajax/libs/mermaid/10.9.1/mermaid.min.js').then(async () => {
    const { svg } = await window.mermaid.render('m', 'graph LR; Kite-->Sky')
    note('mermaid from a CDN script tag', svg.length > 500 ? 'drew' : 'empty')
  }, (e) => note('mermaid from a CDN script tag', e.message)).catch((e) => note('mermaid from a CDN script tag', e.message))
  await document.fonts.ready
  note('Google font', document.fonts.check('20px Lora') && [...document.fonts].some((f) => f.family.includes('Lora') && f.status === 'loaded') ? 'loaded' : 'not loaded')
  note('style block', getComputedStyle(document.querySelector('.boxed')).borderTopWidth)
})
const copy = () => navigator.clipboard.writeText('kite').then(() => note('copy', 'yes'), (e) => note('copy', e.message))
const download = () => Object.assign(document.createElement('a'), { download: 'kites.csv', href: 'data:text/csv,kite' }).click()
const full = () => document.documentElement.requestFullscreen().then(() => note('full screen', 'yes'), (e) => note('full screen', e.message))
const keep = () => {
  kept.value++
  router.replace({ query: { count: kept.value } })
}
const print = () => window.print()
</script>

<template>
  <main class="space-y-4 p-6">
    <h1 class="boxed" style="font-family: Lora">What a page can do</h1>
    <button id="copy" @click="copy">Copy</button>
    <button id="download" @click="download">Download</button>
    <button id="full" @click="full">Full screen</button>
    <button id="keep" @click="keep">Keep</button>
    <button id="print" @click="print">Print</button>
    <a id="jump" href="#far">Jump to the end</a>
    <a id="out" href="https://example.com/">Outside link</a>
    <pre>{{ said }}</pre>
    <div style="height: 2000px" />
    <h2 id="far">Far down</h2>
  </main>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=Lora&display=swap');
</style>
<style scoped>
.boxed {
  border-top: 3px solid tomato;
}
</style>
