// The same question through the real link: Sketch's own page around the frame, from following the link until the title is
// on the screen with its styles. "today" and "prepared" are two servers on one site, main's code and PR #98's. A proxy in
// front does what nginx does: gzip, and the built files from memory.
// usage: SITE=<host> TODAY=<port>:<public folder> PREPARED=<port>:<public folder> node link.mjs <out.json> <username> <slug,slug>
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { chromium } from './server.mjs'

const SITE = process.env.SITE
const TYPES = { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml', html: 'text/html', png: 'image/png' }

export function proxy(upstream, folder, listen = 0) {
  const kept = new Map()
  const server = http.createServer((request, response) => {
    const url = request.url.split('?')[0]
    const send = ({ status, headers, body }) => (response.writeHead(status, headers), response.end(body))
    const pack = (status, headers, body) => {
      if (/text|javascript|json|svg/.test(headers['content-type'] || '') && body.length > 1000) {
        body = zlib.gzipSync(body, { level: 6 })
        headers['content-encoding'] = 'gzip'
      }
      return { status, headers: { ...headers, 'content-length': body.length }, body }
    }
    if (kept.has(url)) return send(kept.get(url))
    const file = url.startsWith('/assets/sketch/') && path.join(folder, path.normalize(url.slice('/assets/sketch/'.length)))
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
      kept.set(url, pack(200, { 'content-type': TYPES[url.split('.').pop()] || 'application/octet-stream', 'cache-control': 'public, max-age=31536000', 'access-control-allow-origin': '*' }, fs.readFileSync(file)))
      return send(kept.get(url))
    }
    const up = http.request({ port: upstream, path: request.url, method: request.method, headers: { ...request.headers, 'accept-encoding': 'identity' } }, (answer) => {
      const parts = []
      answer.on('data', (part) => parts.push(part))
      answer.on('end', () => {
        const headers = { ...answer.headers }
        for (const name of ['content-length', 'connection', 'transfer-encoding', 'keep-alive']) delete headers[name]
        send(pack(answer.statusCode, headers, Buffer.concat(parts)))
      })
    })
    up.on('error', () => response.destroy())
    request.pipe(up)
  })
  return new Promise((done) => server.listen(listen, '127.0.0.1', () => done({ server, origin: `http://${SITE}:${server.address().port}` })))
}

const NOTES = () => {
  const notes = (window.__notes = { title: 0, styled: 0 })
  const soon = (name) => requestAnimationFrame(() => requestAnimationFrame(() => (notes[name] = performance.timeOrigin + performance.now())))
  let title = false
  new MutationObserver((records) => {
    if (!title && document.querySelector('#app h1')) (title = true), soon('title')
    if (records.some(({ target, addedNodes }) => target.id === 'tw-runtime' || [...addedNodes].some((n) => n.id === 'tw-runtime'))) soon('styled')
  }).observe(document, { childList: true, subtree: true })
}

if (process.argv[2] !== 'only-proxy') {
  const [out, username, slugs] = process.argv.slice(2)
  const N = Number(process.env.N || 7)
  const PROFILES = { fast: null, slow: { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 } }
  const at = {}
  for (const kind of ['today', 'prepared']) {
    const [port, folder] = process.env[kind.toUpperCase()].split(':')
    at[kind] = await proxy(Number(port), folder)
  }
  // The sandboxed frame stays in the page's process, so the slow profile reaches it.
  const browser = await chromium.launch({ args: ['--disable-features=IsolateSandboxedIframes'] })
  const middle = (rows, key) => Math.round(rows.map((r) => r[key]).sort((a, b) => a - b)[rows.length >> 1])
  const table = []
  for (const slug of slugs.split(','))
    for (const profile of Object.keys(PROFILES)) {
      const runs = { today: { first: [], again: [] }, prepared: { first: [], again: [] } }
      for (let i = 0; i < N; i++)
        for (const kind of Object.keys(runs)) {
          const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
          await context.addInitScript(NOTES)
          for (const turn of ['first', 'again']) {
            const page = await context.newPage()
            const cdp = await context.newCDPSession(page)
            await cdp.send('Network.enable')
            let bytes = 0, requests = 0
            cdp.on('Network.loadingFinished', (e) => e.encodedDataLength && ((bytes += e.encodedDataLength), (requests += 1)))
            if (PROFILES[profile]) {
              await cdp.send('Network.emulateNetworkConditions', PROFILES[profile])
              await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
            }
            await page.goto(`${at[kind].origin}/u/${username}/${slug}`, { waitUntil: 'commit' })
            const frame = await (await page.waitForSelector('iframe', { state: 'attached' })).contentFrame()
            await frame.waitForFunction('window.__sketch && __notes.title && __notes.styled', null, { timeout: 60000, polling: 50 })
            // Sketch's page keeps asking for its live socket, so the network is never idle: count what came in 3 seconds more.
            await page.waitForTimeout(3000)
            const recorded = await frame.evaluate("!!document.getElementById('sketch-prepared')")
            if (recorded !== (kind === 'prepared')) throw new Error(`${kind} ${slug} ${recorded ? 'has' : 'lacks'} a recording`)
            const notes = await frame.evaluate('__notes')
            const from = await page.evaluate('performance.timeOrigin')
            runs[kind][turn].push({ content: Math.max(notes.title, notes.styled) - from, kb: bytes / 1024, requests })
            await page.close()
          }
          await context.close()
        }
      for (const [kind, { first, again }] of Object.entries(runs)) {
        const row = { slug, profile, kind, content: middle(first, 'content'), again: middle(again, 'content'), kb: middle(first, 'kb'), kbAgain: middle(again, 'kb'), requests: middle(first, 'requests'), requestsAgain: middle(again, 'requests'), load: Math.round(os.loadavg()[0] * 10) / 10 }
        table.push(row)
        console.log(`${slug.padEnd(14)} ${profile} ${kind.padEnd(9)} content ${row.content} / ${row.again} | ${row.kb} / ${row.kbAgain} KB | ${row.requests} / ${row.requestsAgain} requests | load ${row.load}`)
      }
      fs.writeFileSync(out, JSON.stringify(table, null, 1))
    }
  await browser.close()
  for (const { server } of Object.values(at)) server.closeAllConnections(), server.close()
} else {
  // node link.mjs only-proxy <port to listen on>: PREPARED alone, for making recordings through it.
  const [port, folder] = process.env.PREPARED.split(':')
  await proxy(Number(port), folder, Number(process.argv[3]))
}
