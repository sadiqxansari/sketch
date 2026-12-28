// What a reader sees while the real page takes over from the stored picture: looked at in every frame, on a slow computer.
// Says when the title was missing, how far it moved, and how much of the last look differs from the first.
// usage: node takeover.mjs <folder for the pictures>
import fs from 'node:fs'
import { PAGES, chromium, record, serve, withRecording } from './server.mjs'
import { picture, withPicture } from './steps.mjs'

const out = process.argv[2]
fs.mkdirSync(out, { recursive: true })
const { server, pages, origin } = await serve()
const browser = await chromium.launch()
const WATCH = () => {
  const seen = (window.__seen = [])
  const look = () => {
    const h1 = document.querySelector('#app h1')
    const box = h1?.getBoundingClientRect()
    const shapes = [...document.querySelectorAll('#app svg')].filter((s) => s.getBoundingClientRect().height > 120 && s.querySelector('path, rect')).length
    const now = [box ? Math.round(box.top) : null, box ? Math.round(box.left) : null, h1 && getComputedStyle(h1).fontSize, document.getElementById('app')?.scrollHeight, shapes, !!window.__sketch].join()
    if (seen.at(-1)?.now !== now) seen.push({ at: Math.round(performance.now()), now })
    requestAnimationFrame(look)
  }
  look()
}
for (const id of PAGES) {
  const prepared = withRecording(id, await record(browser, origin, pages, id))
  pages.set(`/maker/${id}`, prepared.replaceAll('<link rel="stylesheet"', '<link rel="stylesheet" crossorigin'))
  const taken = await picture(browser, origin, `${origin}/maker/${id}`)
  for (const theme of ['light', 'dark']) {
    pages.set(`/picture-${theme}/${id}`, withPicture(prepared, taken).replaceAll('data-theme="light"', `data-theme="${theme}"`).replace('"theme":"light"', `"theme":"${theme}"`))
    for (const [size, width, height] of [['desktop', 1280, 800], ['phone', 390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height } })
      await context.addInitScript(WATCH)
      const page = await context.newPage()
      const cdp = await context.newCDPSession(page)
      // The Runtime's scripts wait until the first look is taken.
      let go
      const wait = new Promise((done) => (go = done))
      await page.route(/\.js(\?|$)/, async (route) => (await wait, route.continue()))
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      await page.goto(`${origin}/picture-${theme}/${id}`, { waitUntil: 'commit' })
      await page.waitForSelector('#app h1')
      await page.waitForTimeout(600)
      await page.screenshot({ path: `${out}/${id}-${theme}-${size}-a-picture.png` })
      const from = await page.evaluate('__seen.length')
      go()
      await page.waitForFunction('window.__sketch', null, { polling: 50 })
      await page.waitForTimeout(2500)
      await page.screenshot({ path: `${out}/${id}-${theme}-${size}-b-page.png` })
      const seen = (await page.evaluate('__seen')).slice(from - 1)
      console.log(`${id} ${theme} ${size}: ${seen.map((s) => `${s.at}ms ${s.now}`).join('  ->  ')}`)
      await context.close()
    }
  }
}
await browser.close()
server.close()
