<script setup>
import { Alert, Badge } from 'frappe-ui'

const options = [
  { name: 'A. Boat house', tag: 'Recommended', theme: 'green', text: 'Share with the rowing club. Our half has a lock, a bench and light until 21:00.' },
  { name: 'B. School store room', tag: 'Free', theme: 'gray', text: 'Dry and warm, with a caretaker who locks up at 16:00 and all weekend.' },
  { name: 'C. Fix the shed', tag: 'Most work', theme: 'gray', text: 'New roof and a longer lease. Ours alone, and still 900 metres from the hill.' },
]
const good = 'text-ink-green-6'
const bad = 'text-ink-red-6'
const rows = [
  ['First-year cost', ['540'], ['0', good], ['1,870', bad]],
  ['Each year after', ['540'], ['0', good], ['240']],
  ['Open on Sundays', ['Yes', good], ['No', bad], ['Yes', good]],
  ['Walk to the hill', ['200 m', good], ['1.4 km'], ['900 m']],
  ['Room for', ['75 kites'], ['40 kites', bad], ['60 kites']],
  ['Ready by', ['1 March', good], ['1 February', good], ['Mid May', bad]],
  ['If it goes wrong', ["One month's notice"], ['Leave the same day'], ['The roof money is gone', bad]],
]
const plan = [
  ['12 January', 'Members vote.', 'Simple majority, by post or on the night.'],
  ['20 January', 'Sign for the boat house.', "Two months' deposit, 90."],
  ['1 March', 'Move.', 'Two trips with the trailer. Eight people, one morning.'],
  ['15 March', 'Empty the shed.', 'Leaves two weeks before the lease ends.'],
  ['31 March', 'Hand back the key.', ''],
]
</script>

<template>
  <main class="mx-auto max-w-[920px] px-5 py-12">
    <h1 class="text-3xl-semibold text-ink-gray-9">Where should the kites live?</h1>
    <p class="mb-6 mt-2 max-w-[640px] text-p-lg text-ink-gray-6">The garden shed leaks and the lease ends on 31 March. Three places could take 60 kites, the repair bench and the line winder.</p>
    <Alert theme="green" title="Recommendation: rent half the boat house." description="It is dry, it is 200 metres from the hill, and it costs 45 a month. The school is free, but we could not get in on Sundays, when 7 of 10 flights happen." />

    <h2 class="mb-3 mt-10 text-xl-semibold text-ink-gray-9">The options</h2>
    <div class="grid gap-3 md:grid-cols-3">
      <div v-for="o in options" :key="o.name" class="rounded-5 border border-outline-gray-1 p-4">
        <Badge :label="o.tag" :theme="o.theme" />
        <h3 class="mt-2 text-lg-semibold text-ink-gray-9">{{ o.name }}</h3>
        <p class="mt-1 text-p-base text-ink-gray-6">{{ o.text }}</p>
      </div>
    </div>

    <h2 class="mb-3 mt-10 text-xl-semibold text-ink-gray-9">Side by side</h2>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[600px] text-start text-base text-ink-gray-8">
        <thead>
          <tr class="border-b border-outline-gray-2 text-ink-gray-5">
            <th></th>
            <th v-for="h in ['A. Boat house', 'B. School', 'C. Shed']" :key="h" class="py-2.5 text-start font-normal">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="[label, ...cells] in rows" :key="label" class="border-b border-outline-gray-1">
            <th class="py-2.5 text-start font-normal text-ink-gray-5">{{ label }}</th>
            <td v-for="([text, tone], i) in cells" :key="i" :class="tone">{{ text }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 class="mb-3 mt-10 text-xl-semibold text-ink-gray-9">The plan</h2>
    <ol class="divide-y divide-outline-gray-1">
      <li v-for="[date, what, how] in plan" :key="date" class="grid grid-cols-[110px_1fr] gap-4 py-2.5 text-p-base text-ink-gray-7">
        <span class="text-ink-gray-5">{{ date }}</span>
        <div><strong class="font-semibold text-ink-gray-9">{{ what }}</strong> {{ how }}</div>
      </li>
    </ol>

    <h2 class="mb-3 mt-10 text-xl-semibold text-ink-gray-9">What could change our mind</h2>
    <div class="prose prose-v3 max-w-none">
      <ul>
        <li>The rowing club asks for more than 60 a month. Then the shed is cheaper from the fourth year.</li>
        <li>The school agrees to a Sunday key. Then it wins on everything but room.</li>
      </ul>
    </div>
  </main>
</template>
