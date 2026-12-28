<script setup>
import { computed, reactive } from 'vue'
import { FormControl } from 'frappe-ui'

const papers = [
  { label: 'Newsprint, free', value: '0' },
  { label: 'Kraft, 1.10 a kite', value: '1.1' },
  { label: 'Tissue, 0.65 a kite', value: '0.65' },
  { label: 'Washi, 4.95 a kite', value: '4.95' },
]
const kite = reactive({ height: 60, count: 24, paper: '4.95', wind: 16 })
const width = computed(() => (kite.height * 5) / 6)
const total = computed(() => (kite.paper * kite.count * (kite.height / 60) ** 2).toFixed(2))
const facts = computed(() => [
  ['Width', `${width.value.toFixed(0)} cm`],
  ['Tail', `${((kite.height * 4) / 100).toFixed(1)} m`],
  ['Bamboo per kite', `${((+kite.height + width.value) / 100).toFixed(2)} m`],
  ['Paper area, all kites', `${(((kite.height * width.value) / 20000) * kite.count * 1.15).toFixed(1)} m²`],
])
const warning = computed(() => {
  if (kite.wind < 9) return 'Not enough wind. Below 9 km/h you will have to run.'
  if (kite.wind > 28) return 'Too much wind. Above 28 km/h the spars bend.'
  return kite.height > 90 ? 'Taller than 90 cm needs a permit on the hill.' : ''
})
</script>

<template>
  <main class="mx-auto max-w-[760px] px-5 py-12">
    <h1 class="text-2xl-semibold text-ink-gray-9">Kite calculator</h1>
    <p class="mb-6 mt-1 text-p-base text-ink-gray-5">Size a diamond kite and see what the paper will cost.</p>
    <div class="grid gap-4 sm:grid-cols-2">
      <form class="space-y-4 rounded-5 border border-outline-gray-1 p-5" @submit.prevent>
        <FormControl v-model="kite.height" type="number" label="Kite height, cm" min="20" max="150" />
        <FormControl v-model="kite.count" type="number" label="How many kites" min="1" max="500" />
        <FormControl v-model="kite.paper" type="select" label="Paper" :options="papers" />
        <FormControl v-model="kite.wind" type="number" label="Wind, km/h" min="0" max="60" />
      </form>
      <div class="rounded-5 border border-outline-gray-1 p-5" aria-live="polite">
        <p class="mb-2 text-3xl-semibold tabular-nums text-ink-gray-9">{{ total }}</p>
        <dl class="divide-y divide-outline-gray-1 text-base">
          <div v-for="[label, value] in facts" :key="label" class="flex justify-between py-2.5">
            <dt class="text-ink-gray-5">{{ label }}</dt>
            <dd class="tabular-nums text-ink-gray-8">{{ value }}</dd>
          </div>
        </dl>
        <p v-if="warning" class="mt-3 text-p-sm text-ink-red-6">{{ warning }}</p>
      </div>
    </div>
  </main>
</template>
