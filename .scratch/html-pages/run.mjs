// Opens every sample in a sandboxed frame and says what worked.
//   node run.mjs asis                      today's prototype headers, nothing added
//   node run.mjs block-all                 the spike's shim and policy with no outside hosts
//   node run.mjs sketch http://host/u/name real Sketch: each sample is a public page at <base>/<sample>
// BROWSER=webkit and SHOTS=<folder> are optional.
import { createServer } from 'node:http'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { extname, join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as pw from '../../checkd/node_modules/playwright/index.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const samples = join(here, 'samples')
const [mode = 'asis', base] = process.argv.slice(2)
const SANDBOX = 'allow-scripts allow-forms allow-popups'
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }
const shim = () => `<script>${readFileSync(join(here, '../../sketch/html_page_shim.js'), 'utf8')}</script>`
const LOCAL = `default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src blob:; form-action 'none'; base-uri 'none'`

let origin = base
if (mode !== 'sketch') {
	const server = createServer((req, res) => {
		const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
		if (path.startsWith('/shell/')) {
			res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; frame-src 'self'")
			res.setHeader('Content-Type', 'text/html')
			return res.end(`<iframe sandbox="${SANDBOX}" allow="clipboard-write" src="/${path.slice(7)}" style="position:fixed;inset:0;width:100%;height:100%;border:0">`)
		}
		const file = join(samples, path)
		if (!existsSync(file)) return res.writeHead(404).end()
		let body = readFileSync(file)
		const blocked = mode === 'block-all'
		res.setHeader('Content-Security-Policy', `sandbox ${SANDBOX}; ${blocked ? LOCAL : "frame-ancestors 'self'"}`)
		if (blocked) res.setHeader('Access-Control-Allow-Origin', '*')
		res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream')
		if (blocked && file.endsWith('.html')) body = String(body).replace('<head>', '<head>' + shim())
		res.end(body)
	}).listen(0, '127.0.0.1')
	await new Promise((r) => server.once('listening', r))
	origin = `http://127.0.0.1:${server.address().port}/shell`
}

const click = async (f, sel) => { await f.locator(sel).click({ timeout: 3000 }).catch(() => {}); await f.page().waitForTimeout(400) }
const drawn = () => !!document.querySelector('canvas') && (() => { try { const c = document.querySelector('canvas'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v) } catch { return false } })()
const probes = {
	'1-report': async (f, page) => {
		const out = { text: await f.evaluate(() => document.querySelectorAll('h2').length === 8), font: await f.evaluate(() => document.fonts.ready.then((s) => s.check('17px Lora') && s.size > 0)) }
		await click(f, '#toc a:nth-child(6)')
		out.contentsLink = await f.evaluate(() => scrollY > 500)
		await f.evaluate(() => scrollTo(0, 0))
		const popup = page.context().waitForEvent('page', { timeout: 2500 }).catch(() => null)
		await click(f, '#out')
		out.outsideLink = (await popup) ? 'new tab' : (page.frames()[1]?.url() ?? '').startsWith('http://') && (await f.locator('h1').count().catch(() => 0)) ? 'nothing' : 'page replaced by an error'
		return out
	},
	'2-dashboard': async (f) => {
		const out = { chart: await f.evaluate(drawn) }
		await f.locator('#range').selectOption('14').catch(() => {})
		out.filter = await f.evaluate(() => window.drawn === 14)
		return out
	},
	'3-tool': async (f) => {
		const out = { starts: await f.evaluate(() => window.booted === true) }
		await f.locator('#item').fill('Cups').catch(() => {})
		await click(f, '#f button')
		out.add = await f.evaluate(() => document.querySelectorAll('li').length === 3)
		await click(f, '#clear')
		out.confirmBox = await f.evaluate(() => window.booted && document.querySelectorAll('li').length === 0)
		return out
	},
	'4-multi/index': async (f) => {
		const out = { styles: await f.evaluate(() => getComputedStyle(document.body).maxWidth === '640px'), image: await f.evaluate(() => kite.naturalWidth === 320), data: await f.evaluate(() => members.children.length === 2) }
		await click(f, '#rules')
		out.secondPage = (await f.locator('#rulesTitle').count().catch(() => 0)) === 1
		return out
	},
	'5-slides': async (f) => {
		await f.locator('#two').evaluate(() => window.focus()); await f.locator('#n').click(); await f.page().keyboard.press('ArrowRight')
		await f.page().waitForTimeout(500)
		const out = { next: await f.evaluate(() => n.textContent === '2 / 3' && deck.scrollLeft > 100) }
		await click(f, '#full')
		out.fullScreen = await f.evaluate(() => (window.wentFull ? true : (window.fullError ?? false)))
		return out
	},
	'6-claude-data': async (f) => ({ outcome: await f.evaluate(() => window.outcome ?? 'nothing'), text: await f.evaluate(() => state.textContent) }),
	'7-react': async (f) => {
		const out = { renders: await f.evaluate(() => !!document.querySelector('#each')) }
		await click(f, '#more')
		out.click = await f.evaluate(() => document.querySelector('#each')?.textContent === '20.00')
		out.tailwind = await f.evaluate(() => !!document.querySelector('#more') && getComputedStyle(document.querySelector('#more')).backgroundColor === 'rgb(37, 99, 235)')
		return out
	},
	'8-diagram-export': async (f, page) => {
		const out = { diagram: await f.evaluate(() => window.diagram === true) }
		const download = page.waitForEvent('download', { timeout: 1500 }).catch(() => null)
		await click(f, '#csv')
		out.download = !!(await download)
		await click(f, '#copy')
		out.copy = await f.evaluate(() => window.copied ?? 'nothing')
		await click(f, '#pop')
		out.popup = await f.evaluate(() => window.popped ?? false)
		return out
	},
}

const browser = await pw[process.env.BROWSER || 'chromium'].launch()
const result = {}
for (const [name, probe] of Object.entries(probes)) {
	const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
	const page = await context.newPage()
	const errors = []
	const outside = new Set()
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 170)))
	page.on('pageerror', (e) => errors.push(e.message.slice(0, 170)))
	page.on('dialog', (d) => d.accept())
	context.on('response', (r) => { const h = new URL(r.url()); if (h.protocol.startsWith('http') && !origin.includes(h.host)) outside.add(h.host) })
	const slug = name.split('/')[0]
	await page.goto(mode === 'sketch' ? `${origin}/${slug.replace(/^\d-/, '')}` : `${origin}/${name}.html`)
	await page.waitForTimeout(Number(process.env.WAIT || 4000))
	const frame = page.frames()[1]
	if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `${mode}-${slug}.png`) })
	const found = frame ? await probe(frame, page).catch((e) => ({ failed: e.message.split('\n')[0] })) : { failed: 'no frame' }
	result[slug] = { ...found, outside: [...outside], errors: [...new Set(errors)].slice(0, 4) }
	await context.close()
}
await browser.close()
console.log(JSON.stringify(result, null, 1))
process.exit(0)
