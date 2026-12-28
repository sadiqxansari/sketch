<script setup>
import { onMounted, ref } from 'vue'
import { Alert } from 'frappe-ui'

const contents = [
  ['summary', 'Summary'],
  ['method', 'How we tested'],
  ['wind', 'Wind'],
  ['paper', 'Paper'],
  ['tails', 'Tails'],
  ['results', 'Results'],
  ['broke', 'What broke'],
  ['cost', 'Cost'],
  ['next', 'Next season'],
]
const stats = [
  ['48', 'kites flown'],
  ['22 min', 'median time aloft'],
  ['37%', 'needed a repair'],
]
const current = ref('summary')
onMounted(() => {
  const seen = new IntersectionObserver((all) => all.forEach((e) => e.isIntersecting && (current.value = e.target.id)), { rootMargin: '0px 0px -70% 0px' })
  contents.forEach(([id]) => seen.observe(document.getElementById(id)))
})
</script>

<template>
  <div class="mx-auto grid max-w-[1020px] gap-10 px-5 py-12 md:grid-cols-[180px_minmax(0,680px)]">
    <nav class="top-8 self-start md:sticky" aria-label="On this page">
      <p class="mb-2 text-sm text-ink-gray-5">On this page</p>
      <a v-for="[id, label] in contents" :key="id" :href="`#${id}`" class="block py-1 text-base" :class="current === id ? 'text-ink-gray-9' : 'text-ink-gray-5 hover:text-ink-gray-8'">{{ label }}</a>
    </nav>
    <main>
      <h1 class="text-3xl-semibold text-ink-gray-9">Paper kites: what a season taught us</h1>
      <p class="mt-2 text-p-base text-ink-gray-5">Hill Street Kite Club · 14 October · 9 minute read · All figures are invented</p>
      <article class="prose prose-v3 mt-8 max-w-none [&_h2]:scroll-mt-8 [&_p+p]:mt-4">
        <h2 id="summary">Summary</h2>
        <p>Between April and September the club flew 48 paper kites on 31 afternoons. Washi paper stayed up longest, a tail of four times the kite's height was steadiest, and most breakages happened on landing, not in the air.</p>
        <Alert class="not-prose my-6" theme="blue" title="Do this first" description="Move every beginner kite to 35 g washi and a 2.4 m tail before the spring open day. It costs 184 more for the season and should halve the repairs." />
        <dl class="not-prose my-6 grid gap-3 sm:grid-cols-3">
          <div v-for="[value, label] in stats" :key="label" class="flex flex-col-reverse rounded-5 border border-outline-gray-1 p-4">
            <dt class="text-sm text-ink-gray-5">{{ label }}</dt>
            <dd class="mb-1 text-3xl-semibold text-ink-gray-9">{{ value }}</dd>
          </div>
        </dl>
        <h2 id="method">How we tested</h2>
        <p>Every kite was the same diamond, 60 cm tall and 50 cm wide, on two bamboo spars. We changed one thing at a time: the paper, then the tail, then the bridle. Each kite had three flights, by three different people, and we kept the middle time.</p>
        <p>We wrote down the wind at the start and at the end of each flight with a hand-held meter. A flight counted only when the two readings were within 4 km/h of each other. That removed 19 of the 163 flights.</p>
        <h3>What we did not test</h3>
        <ul>
          <li>Rain. Paper does not survive it, and nobody wanted to prove that.</li>
          <li>Kites taller than 90 cm, which need a permit on the hill.</li>
          <li>Line material. Everyone used the same 0.4 mm polyester line.</li>
        </ul>
        <h2 id="wind">Wind</h2>
        <p>The useful range is narrower than we thought. Below 9 km/h nothing stayed up without running. Above 28 km/h the paper itself held, but the spars bent and the kite turned on its side. The best afternoons sat between 14 and 21 km/h.</p>
        <p>The hill matters as much as the forecast. On the north slope the wind rolls over the hedge and drops for about 30 metres. Kites launched there fell in the first minute 11 times out of 16. From the top path it was 3 out of 40.</p>
        <blockquote><p>If the grass at the gate lies flat, walk back to the shed and get the small kites.</p></blockquote>
        <h2 id="paper">Paper</h2>
        <p>We used four papers. Newsprint is free and light, but it tears along the spar as soon as it gets damp. Kraft is strong and heavy, and it needs 5 km/h more wind to lift. Tissue is lovely for about two flights. Washi is the only one that did well at everything, and the only one that costs real money.</p>
        <table>
          <thead><tr><th>Paper</th><th class="text-end">Weight, g/m²</th><th class="text-end">Median aloft, min</th><th class="text-end">Repairs per 10 flights</th><th class="text-end">Cost per kite</th></tr></thead>
          <tbody class="tabular-nums">
            <tr><td>Newsprint</td><td class="text-end">45</td><td class="text-end">14</td><td class="text-end">6.1</td><td class="text-end">0.00</td></tr>
            <tr><td>Kraft</td><td class="text-end">80</td><td class="text-end">17</td><td class="text-end">2.2</td><td class="text-end">1.10</td></tr>
            <tr><td>Tissue</td><td class="text-end">18</td><td class="text-end">19</td><td class="text-end">8.4</td><td class="text-end">0.65</td></tr>
            <tr><td>Washi</td><td class="text-end">35</td><td class="text-end">31</td><td class="text-end">1.8</td><td class="text-end">4.95</td></tr>
          </tbody>
        </table>
        <h2 id="tails">Tails</h2>
        <p>A tail does not make a kite fly higher. It makes it point the right way. With no tail, our diamonds spun within 40 seconds in anything over 12 km/h. With a tail of twice the height they wandered. At four times the height, 2.4 m for our size, they sat still enough to let go of the line.</p>
        <p>Longer than that and the weight starts to cost you. At six times the height the kite needed 3 km/h more wind and lost about 5 minutes. Bows every 20 cm worked better than one long ribbon, because a torn bow is a small loss.</p>
        <h2 id="results">Results</h2>
        <ol>
          <li><strong>Paper</strong> explains the most: washi stayed up 31 minutes at the median, newsprint 14.</li>
          <li><strong>Launch spot</strong> comes second. The top path beat the north slope in every pair we compared.</li>
          <li><strong>Tail length</strong> comes third, and it matters most for beginners.</li>
        </ol>
        <p>The bridle, which we argued about most, made no difference we could measure. Two points or three, the median moved by less than a minute.</p>
        <h2 id="broke">What broke</h2>
        <p>We logged 60 repairs. Two thirds of them came from landing: a spar end through the paper, or a corner folded under. Only 9 happened in the air.</p>
        <table>
          <thead><tr><th>What broke</th><th class="text-end">Times</th><th>Usual cause</th><th>Fix</th></tr></thead>
          <tbody>
            <tr><td>Hole at the spar end</td><td class="text-end">27</td><td>Nose-first landing</td><td>Double the paper at the four corners</td></tr>
            <tr><td>Folded corner</td><td class="text-end">13</td><td>Dragged along the ground</td><td>Wind in, then walk to the kite</td></tr>
            <tr><td>Snapped spar</td><td class="text-end">11</td><td>Stepped on</td><td>Keep a crate for grounded kites</td></tr>
            <tr><td>Torn in the air</td><td class="text-end">9</td><td>Over 28 km/h, or damp paper</td><td>Check the meter before you launch</td></tr>
          </tbody>
        </table>
        <h2 id="cost">Cost</h2>
        <p>A season of beginner kites cost 212 with the mix of papers we used. The same number in washi would cost 396. The difference is 184, against about 22 fewer repairs at roughly 15 minutes each. That is five and a half hours of someone's Saturday.</p>
        <p>The bill can come down. The supplier sells washi by the roll at <code>3.10</code> per kite if we order 100 sheets or more, which would bring the season to 248.</p>
        <h2 id="next">Next season</h2>
        <p>Three things to settle before March:</p>
        <ul>
          <li>Who orders the paper, and whether we buy the roll.</li>
          <li>Whether beginners may launch from the north slope at all.</li>
          <li>Who keeps the log. This year it was one person, and it shows in the four weeks of August with no entries.</li>
        </ul>
        <p>The full log is in the shed, in the blue folder. If you want to argue with a number, start there.</p>
      </article>
    </main>
  </div>
</template>
