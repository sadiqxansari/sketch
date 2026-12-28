// How long a reader waits for the same page as HTML and as a frappe-ui page, and what each further step would save.
// usage: RUNTIME=<a Runtime with prepared pages> node measure.mjs <out.json> [pages] [kinds]
// N opens each (7), all kinds taking turns, so a busy minute hits every one. Fast, and slow: 10 Mbit/s, 40 ms, 4x CPU.
import fs from 'node:fs'
import os from 'node:os'
import { PAGES, chromium, fill, html, record, serve, withRecording } from './server.mjs'
import { picture, preload, withPicture } from './steps.mjs'

const [out, ids = PAGES.join(), kinds = 'html,today,prepared,preload,picture,built'] = process.argv.slice(2)
const N = Number(process.env.N || 7)
const PROFILES = { fast: null, slow: { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 } }
const { server, pages, files, origin } = await serve()
const browser = await chromium.launch()

// Notes when the title is on the screen with its styles, and when the charts are.
const NOTES = () => {
  const notes = (window.__notes = { title: 0, styled: 0, charts: 0, usable: 0 })
  const soon = (name) => requestAnimationFrame(() => requestAnimationFrame(() => (notes[name] = performance.now())))
  let title = false, charts = false, result
  // boot.js sets this when it is done: from here on the page answers a click.
  Object.defineProperty(window, '__sketch', { configurable: true, get: () => result, set: (value) => ((result = value), (notes.usable = performance.now())) })
  const look = (records) => {
    const app = document.getElementById('app')
    if (!title && document.querySelector('h1')) (title = true), soon('title')
    if (records.some(({ target, addedNodes }) => target.id === 'tw-runtime' || [...addedNodes].some((n) => n.id === 'tw-runtime')) && app && !document.getElementById('picture')) soon('styled')
    if (!charts && [...document.querySelectorAll('svg')].filter((s) => s.querySelector('path, rect, polyline') && s.getBoundingClientRect().height > 120).length >= 2) (charts = true), soon('charts')
  }
  new MutationObserver(look).observe(document, { childList: true, subtree: true })
}

async function open(context, url, profile) {
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  let bytes = 0, requests = 0, last = 0
  const kb = {}
  const urls = new Map()
  cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url))
  cdp.on('Network.loadingFinished', (e) => {
    const name = urls.get(e.requestId) || ''
    if (!name.startsWith('http') || !e.encodedDataLength) return
    bytes += e.encodedDataLength
    requests += 1
    kb[name.split('/').pop().split('?')[0]] = Math.round(e.encodedDataLength / 102.4) / 10
  })
  if (PROFILES[profile]) {
    await cdp.send('Network.emulateNetworkConditions', PROFILES[profile])
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  }
  try {
    await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
    await page.waitForFunction('__notes.title', null, { timeout: 60000, polling: 50 })
    if (!url.includes('/html/') && !url.includes('/built/') && !url.includes('/static/')) await page.waitForFunction('window.__sketch', null, { timeout: 60000, polling: 50 })
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(400)
    const n = await page.evaluate(() => __notes)
    const content = Math.max(n.title, n.styled)
    return { content, charts: n.charts, usable: Math.max(content, n.usable), kb: bytes / 1024, requests, files: kb }
  } catch (error) {
    console.log('FAILED', url, String(error.message).split('\n')[0])
    return null
  } finally {
    await page.close()
  }
}

const middle = (rows, key) => (rows.length ? Math.round([...rows].map((r) => r[key]).sort((a, b) => a - b)[rows.length >> 1]) : null)
const table = []
for (const id of ids.split(',')) {
  const prepared = withRecording(id, await record(browser, origin, pages, id))
  pages.set(`/prepared/${id}`, prepared).set(`/html/${id}`, html(id)).set(`/today/${id}`, fill('viewer.html', id))
  // The sandbox stays on. The styles load with CORS here, so a page with no origin may read them.
  pages.set(`/maker/${id}`, prepared.replaceAll('<link rel="stylesheet"', '<link rel="stylesheet" crossorigin'))
  const taken = await picture(browser, origin, `${origin}/maker/${id}`)
  pages.set(`/preload/${id}`, preload(prepared, taken.scripts))
  pages.set(`/picture/${id}`, preload(withPicture(prepared, taken), []))
  pages.set(`/static/${id}`, `<!doctype html><html class="h-full" lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${taken.css}</style></head><body class="h-full bg-surface-base text-ink-gray-8"><div id="app" class="h-full">${taken.app}</div></body></html>`)
  const bundle = process.env.BUILT && `${process.env.BUILT}/${id}`
  if (bundle && fs.existsSync(bundle)) {
    for (const name of fs.readdirSync(bundle)) files.set(`/built-files/${id}/${name}`, fs.readFileSync(`${bundle}/${name}`))
    pages.set(`/built/${id}`, `<!doctype html><html class="h-full" lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${taken.css}</style><script type="module" crossorigin src="/built-files/${id}/page.js"></script></head><body class="h-full bg-surface-base text-ink-gray-8"><div id="app" class="h-full"></div></body></html>`)
  }
  for (const profile of (process.env.PROFILES || 'fast,slow').split(',')) {
    const list = kinds.split(',').filter((kind) => pages.has(`/${kind}/${id}`))
    const runs = Object.fromEntries(list.map((kind) => [kind, { first: [], again: [] }]))
    for (let i = 0; i < N; i++)
      for (const kind of list) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
        await context.addInitScript(NOTES)
        for (const turn of ['first', 'again']) {
          const row = await open(context, `${origin}/${kind}/${id}`, profile)
          if (row) runs[kind][turn].push(row)
        }
        await context.close()
      }
    for (const kind of list) {
      const { first, again } = runs[kind]
      const row = { id, profile, kind, content: middle(first, 'content'), again: middle(again, 'content'), charts: middle(first, 'charts'), chartsAgain: middle(again, 'charts'), usable: middle(first, 'usable'), usableAgain: middle(again, 'usable'), kb: middle(first, 'kb'), kbAgain: middle(again, 'kb'), requests: middle(first, 'requests'), requestsAgain: middle(again, 'requests'), runs: first.length, spread: first.map((r) => Math.round(r.content)).sort((a, b) => a - b), files: first[0]?.files, load: Math.round(os.loadavg()[0] * 10) / 10 }
      table.push(row)
      console.log(`${id.padEnd(13)} ${profile} ${kind.padEnd(9)} content ${row.content} / ${row.again} | usable ${row.usable} / ${row.usableAgain} | charts ${row.charts} / ${row.chartsAgain} | ${row.kb} / ${row.kbAgain} KB | ${row.requests} / ${row.requestsAgain} requests | load ${row.load} | ${row.spread.join(' ')}`)
    }
    fs.writeFileSync(out, JSON.stringify(table, null, 1))
  }
}
await browser.close()
server.close()
