<script setup>
import { computed, ref } from 'vue'
import { TabButtons } from 'frappe-ui'
import { BarChart, LineChart, NumberCard } from 'frappe-ui/charts'
import { List, ListCell, ListHeader, ListHeaderCell, ListRow } from 'frappe-ui/list'

const months = [
  { month: 'Apr', flights: 14, members: 18 },
  { month: 'May', flights: 22, members: 21 },
  { month: 'Jun', flights: 31, members: 26 },
  { month: 'Jul', flights: 38, members: 33 },
  { month: 'Aug', flights: 19, members: 34 },
  { month: 'Sep', flights: 20, members: 36 },
]
const numbers = [
  { title: 'Flights', value: 144, delta: 18, deltaSuffix: '%', deltaCaption: 'on last year' },
  { title: 'Active members', value: 36, delta: 6, deltaCaption: 'since April' },
  { title: 'Median time aloft', value: 22, suffix: ' min', delta: 4, deltaSuffix: ' min' },
  { title: 'Repairs', value: 60, delta: 11, deltaCaption: 'on last year', negativeIsBetter: true },
]
const causes = [
  { cause: 'Spar end', repairs: 27 },
  { cause: 'Folded corner', repairs: 13 },
  { cause: 'Snapped spar', repairs: 11 },
  { cause: 'Torn in the air', repairs: 9 },
]
const members = [
  ['Ada', 'Washi diamond', 21, 44, 2],
  ['Bo', 'Kraft delta', 18, 29, 5],
  ['Cleo', 'Tissue star', 16, 33, 9],
  ['Dev', 'Washi diamond', 15, 41, 1],
  ['Eli', 'Newsprint sled', 13, 19, 7],
  ['Fay', 'Washi delta', 12, 38, 2],
  ['Gus', 'Kraft diamond', 9, 24, 3],
  ['Hana', 'Tissue diamond', 8, 26, 6],
]
const columns = ['1fr', '1.5fr', '6rem', '8rem', '6rem']
const heads = ['Member', 'Favourite kite', 'Flights', 'Best time, min', 'Repairs']
const measure = ref('flights')
const title = computed(() => (measure.value === 'flights' ? 'Flights per month' : 'Members per month'))
</script>

<template>
  <main class="mx-auto max-w-5xl space-y-4 px-5 py-8">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl-semibold text-ink-gray-9">Kite club numbers</h1>
        <p class="mt-1 text-p-base text-ink-gray-5">April to September. All figures are invented.</p>
      </div>
      <TabButtons v-model="measure" :options="[{ label: 'Flights', value: 'flights' }, { label: 'Members', value: 'members' }]" />
    </header>
    <section class="grid grid-cols-2 gap-3 md:grid-cols-4">
      <NumberCard v-for="n in numbers" :key="n.title" v-bind="n" />
    </section>
    <section class="grid gap-3 md:grid-cols-[3fr_2fr]">
      <div class="h-80"><LineChart show-data-labels :title="title" :data="months" x="month" :y="measure" /></div>
      <div class="h-80"><BarChart title="Repairs by cause" :data="causes" x="cause" y="repairs" horizontal show-data-labels /></div>
    </section>
    <section>
      <h2 class="mb-2 text-lg-semibold text-ink-gray-9">Most active members</h2>
      <div class="overflow-x-auto">
        <List :columns="columns" class="min-w-[600px]">
          <ListHeader>
            <ListHeaderCell v-for="(h, i) in heads" :key="h" :class="i > 1 && 'justify-end'">{{ h }}</ListHeaderCell>
          </ListHeader>
          <ListRow v-for="m in members" :key="m[0]" :value="m[0]">
            <ListCell v-for="(cell, i) in m" :key="i" :class="i > 1 && 'justify-end tabular-nums'">{{ cell }}</ListCell>
          </ListRow>
        </List>
      </div>
    </section>
  </main>
</template>
