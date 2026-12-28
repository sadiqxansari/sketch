// Serves the five pages as HTML and as frappe-ui pages, the way nginx and sketch/viewer.py do: gzip, a year of cache for
// the Runtime's files, no-store and the sandbox header for a page. Nothing leaves this computer.
// RUNTIME is a built Runtime that has prepared pages (PR #98). It is only read.
import fs from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(HERE, '..')
const REPO = path.resolve(ROOT, '../..')
export const RUNTIME = process.env.RUNTIME || path.join(REPO, 'sketch/public/runtimes/1.3.0')
export const BASE = '/assets/sketch/runtimes/1.3.0'
export const { chromium, webkit } = createRequire(path.join(REPO, 'checkd/x.js'))('playwright')
export const PAGES = ['1-report', '2-dashboard', '3-plan', '4-slides', '5-calculator']

const SANDBOX = fs.readFileSync(path.join(REPO, 'sketch/viewer.py'), 'utf8').match(/^SANDBOX = "(.+)"$/m)[1]
const MIME = { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' }
const embed = (value) => JSON.stringify(value).replace(/</g, '\\u003c')
const built = (name) => fs.readFileSync(path.join(RUNTIME, name), 'utf8')

// What `create_page` stores for one .vue file (PAGE_SHELL in sketch/mcp/tools.py).
const TOOLS = fs.readFileSync(path.join(REPO, 'sketch/mcp/tools.py'), 'utf8')
export const filesOf = (id) => ({
  'src/App.vue': TOOLS.match(/"src\/App\.vue": """([\s\S]*?)"""/)[1],
  'src/router.ts': "import Page from './pages/Page.vue'\n\nexport default [{ path: '/', component: Page }]\n",
  'src/pages/Page.vue': fs.readFileSync(path.join(ROOT, 'vue', `${id}.vue`), 'utf8'),
})
export const html = (id) => fs.readFileSync(path.join(ROOT, 'html', `${id}.html`), 'utf8')

export function fill(document, id, extra = {}) {
  const data = { files: filesOf(id), name: id, title: id, slug: id, pin: '1.3.0', authors: {}, theme: 'light', chrome: 'shell', ...extra }
  return built(document).replace('SKETCH_DATA', () => embed(data))
}
export const withRecording = (id, recording) => fill('prepared.html', id).replace('SKETCH_PREPARED', () => embed(recording))

// Ask PR #98's own recorder page for a recording.
export async function record(browser, origin, pages, id) {
  pages.set(`/record/${id}`, fill('prepare.html', id, { made_from: 'lab' }))
  const page = await browser.newPage()
  await page.goto(`${origin}/record/${id}`)
  const answer = JSON.parse(await (await page.waitForFunction('window.__sketchPrepared')).jsonValue())
  await page.close()
  if (!answer.recording) throw new Error(answer.skipped)
  return answer.recording
}

export function serve(pages = new Map(), files = new Map()) {
  const zipped = new Map()
  const zip = (url, body, keep) => {
    const done = zipped.get(url) || zlib.gzipSync(body, { level: 6 })
    if (keep) zipped.set(url, done)
    return done
  }
  const server = http.createServer((request, response) => {
    const url = decodeURIComponent(request.url.split('?')[0])
    const page = pages.get(url)
    const name = url.startsWith(`${BASE}/`) && path.basename(url)
    const headers = { 'access-control-allow-origin': '*', 'cache-control': page ? 'no-store' : 'public, max-age=31536000' }
    let body = page ?? files.get(url) ?? (name && fs.existsSync(path.join(RUNTIME, name)) ? fs.readFileSync(path.join(RUNTIME, name)) : null)
    if (body === null) return response.writeHead(404, headers), response.end()
    headers['content-type'] = page ? 'text/html; charset=utf-8' : MIME[url.split('.').pop()]
    if (page) headers['content-security-policy'] = SANDBOX
    if (!url.endsWith('.woff2')) {
      body = zip(url, body, !page)
      headers['content-encoding'] = 'gzip'
    }
    headers['content-length'] = body.length
    response.writeHead(200, headers)
    response.end(body)
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ server, pages, files, origin: `http://localhost:${server.address().port}` })))
}
