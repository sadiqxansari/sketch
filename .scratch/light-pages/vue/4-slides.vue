<script setup>
import { ref } from 'vue'
import { Button } from 'frappe-ui'
import { useEventListener } from '@vueuse/core'

const parts = [
  ['10:00 Build', 'Everyone makes a washi diamond. 45 minutes, twelve to a table.'],
  ['11:30 Fly', 'Top path only. One helper for every four beginners.'],
  ['13:00 Eat', 'Soup by the shed. Sign-up sheet next to the bread.'],
]
const total = 7
const at = ref(1)
const go = (n) => (at.value = Math.max(1, Math.min(total, n)))
useEventListener(window, 'keydown', (e) => {
  if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) go(at.value + 1)
  if (['ArrowLeft', 'PageUp'].includes(e.key)) go(at.value - 1)
  if (e.key === 'Home') go(1)
  if (e.key === 'End') go(total)
})
</script>

<template>
  <div class="flex h-dvh flex-col bg-surface-base text-ink-gray-9">
    <main class="flex min-h-0 flex-1 flex-col justify-center gap-6 px-[9vw] text-[18px] leading-normal md:text-[24px] [&_h1]:text-[42px] [&_h1]:font-semibold [&_h1]:leading-tight md:[&_h1]:text-[72px] [&_h2]:text-[30px] [&_h2]:font-semibold [&_h2]:leading-tight md:[&_h2]:text-[48px] [&_ul]:list-disc [&_ul]:space-y-3 [&_ul]:ps-6">
      <template v-if="at === 1">
        <h1>Spring open day</h1>
        <p class="text-ink-gray-6">What we will do on Sunday 19 April, and what we need from you</p>
      </template>
      <template v-else-if="at === 2">
        <h2>Last year, in one number</h2>
        <p class="text-[90px] font-bold leading-none text-ink-amber-6 md:text-[150px]">63</p>
        <p>people came. Eleven of them are still members.</p>
      </template>
      <template v-else-if="at === 3">
        <h2>The day has three parts</h2>
        <div class="grid gap-7 md:grid-cols-3">
          <div v-for="[name, text] in parts" :key="name" class="border-t-2 border-outline-amber-5 pt-3">
            <p class="font-semibold">{{ name }}</p>
            <p class="text-[20px] text-ink-gray-6">{{ text }}</p>
          </div>
        </div>
      </template>
      <template v-else-if="at === 4">
        <h2>What went wrong last time</h2>
        <ul>
          <li>We ran out of tails after 40 kites</li>
          <li>Two groups launched from the north slope and lost every kite</li>
          <li>Nobody took names, so we could not write to anyone</li>
        </ul>
      </template>
      <template v-else-if="at === 5">
        <h2>What we do differently</h2>
        <ul>
          <li>80 tails, cut and bagged by Friday</li>
          <li>A rope across the north slope</li>
          <li>Names at the gate, before the paper</li>
        </ul>
      </template>
      <template v-else-if="at === 6">
        <h2>We need 14 helpers</h2>
        <p>Six at the tables, five on the hill, two on soup, one at the gate.</p>
        <p class="text-ink-gray-6">Nine have said yes. Five to go.</p>
      </template>
      <template v-else>
        <h1>Can you give us a Sunday?</h1>
        <p>Tell Fay by 5 April. If the wind is over 28 km/h we do it all again on 26 April.</p>
      </template>
    </main>
    <footer class="flex items-center justify-between px-[9vw] pb-6 text-base text-ink-gray-5">
      <span class="tabular-nums">{{ at }} / {{ total }}</span>
      <span class="flex gap-2">
        <Button icon="lucide-arrow-left" aria-label="Previous slide" :disabled="at === 1" @click="go(at - 1)" />
        <Button icon="lucide-arrow-right" aria-label="Next slide" :disabled="at === total" @click="go(at + 1)" />
      </span>
    </footer>
  </div>
</template>
