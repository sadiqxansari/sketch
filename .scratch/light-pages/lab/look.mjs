// A picture of every page in each form, light and dark, desktop and phone. usage: node look.mjs <folder> [html,today,prepared]
import fs from 'node:fs'
import { PAGES, chromium, fill, html, record, serve, withRecording } from './server.mjs'

const [out, kinds = 'html,today'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const { server, pages, origin } = await serve()
const browser = await chromium.launch()
for (const id of PAGES)
  for (const kind of kinds.split(','))
    for (const theme of ['light', 'dark'])
      for (const [size, width, height] of [['desktop', 1280, 800], ['phone', 390, 844]]) {
        const text = kind === 'html' ? html(id) : kind === 'today' ? fill('viewer.html', id, { theme }) : withRecording(id, await record(browser, origin, pages, id))
        pages.set(`/${kind}-${theme}/${id}`, text)
        const page = await browser.newPage({ viewport: { width, height }, colorScheme: theme })
        const said = []
        page.on('console', (m) => m.type() === 'error' && said.push(m.text().slice(0, 200)))
        await page.goto(`${origin}/${kind}-${theme}/${id}`)
        if (kind !== 'html') await page.waitForFunction('window.__sketch')
        await page.waitForTimeout(1500)
        const state = await page.evaluate(() => window.__sketch && { status: __sketch.status, errors: __sketch.errors, warnings: __sketch.warnings })
        const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
        if (state?.status !== 'ok' && kind !== 'html') console.log(id, theme, size, JSON.stringify(state))
        if (state?.warnings?.length) console.log(id, 'warnings', JSON.stringify(state.warnings))
        if (wide) console.log(id, kind, size, 'scrolls sideways')
        if (said.length) console.log(id, kind, said)
        await page.screenshot({ path: `${out}/${id}-${kind}-${theme}-${size}.png`, fullPage: true })
        await page.close()
      }
await browser.close()
server.close()
