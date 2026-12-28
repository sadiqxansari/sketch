// Did every sentence and number of the old page survive the move? Opens both, uses every button, arrow key and field the
// same way, and compares what a reader can come to see. Order and looks are not compared.
// usage: node survived.mjs [pages], or node survived.mjs --files old.html new.vue
import fs from 'node:fs'
import { PAGES, chromium, fill, html, serve } from './server.mjs'

const spaces = (text) => text.replace(/[\s\u00a0]+/g, ' ').trim()
const NUMBER = /\d+(?:[.,:]\d+)*/g

// In the page: every piece of text by block, SVG text and titles included, and what is only in an attribute.
const READ = () => {
  const out = []
  const walk = (node, into) => {
    if (node.nodeType === 3) return void (into.text += node.textContent)
    if (node.nodeType !== 1 || ['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT'].includes(node.tagName)) return
    const inline = getComputedStyle(node).display.startsWith('inline') && !(node instanceof SVGElement) && node.tagName !== 'BUTTON'
    const own = inline ? into : { text: '' }
    for (const child of node.childNodes) walk(child, own)
    if (!inline) out.push(own.text), (into.text += ' ')
    for (const name of ['alt', 'aria-label', 'title', 'placeholder']) if (node.getAttribute(name)) out.push(node.getAttribute(name))
  }
  const root = { text: '' }
  walk(document.body, root)
  return [...out, root.text]
}

// Everything the page can show: as it opens, after each button, along the arrow keys, and with each field changed.
async function collect(page) {
  const texts = new Set()
  const read = async () => {
    await page.waitForTimeout(120)
    for (const text of await page.evaluate(READ)) if (spaces(text)) texts.add(spaces(text))
  }
  await page.waitForTimeout(1500)
  await read()
  for (let i = 0; i < 30; i++) {
    const before = texts.size
    await page.keyboard.press('ArrowRight')
    await read()
    if (texts.size === before) break
  }
  const buttons = await page.locator('button:visible, [role=radio]:visible').count()
  for (let i = 0; i < Math.min(buttons, 30); i++) {
    await page.locator('button:visible, [role=radio]:visible').nth(i).click({ timeout: 800 }).catch(() => {})
    await read()
  }
  const fields = {}
  const inputs = page.locator('input[type=number]')
  for (let i = 0; i < (await inputs.count()); i++)
    for (const value of ['7', '37', '95']) {
      const old = await inputs.nth(i).inputValue()
      await inputs.nth(i).fill(value)
      await page.waitForTimeout(120)
      fields[`field ${i + 1} = ${value}`] = (await page.evaluate(() => [...document.querySelectorAll('[aria-live]')].find((e) => /\d/.test(e.innerText))?.innerText || '')).match(NUMBER)?.join(' ')
      await read()
      await inputs.nth(i).fill(old)
    }
  return { texts: [...texts], fields }
}

// Sentences of the smallest blocks, once each. A heading or a table cell is a sentence too.
const sentences = (texts) => new Set(texts.flatMap((text) => text.split(/(?<=[.!?])\s+/)).map(spaces).filter((s) => /[\p{L}\d]/u.test(s)))
const letters = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const args = process.argv.slice(2)
const jobs = args[0] === '--files' ? [['files', fs.readFileSync(args[1], 'utf8'), args[2]]] : (args[0]?.split(',') || PAGES).map((id) => [id, html(id), null])
const { server, pages, origin } = await serve()
const browser = await chromium.launch()
let lost = 0
for (const [id, old, file] of jobs) {
  pages.set('/old', old).set('/new', file ? fill('viewer.html', PAGES[0], { files: { 'src/App.vue': fs.readFileSync(file, 'utf8'), 'src/router.ts': "export default [{ path: '/', component: { template: '' } }]" } }) : fill('viewer.html', id))
  const [before, after] = await Promise.all(['/old', '/new'].map(async (url) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    await page.goto(origin + url)
    if (url === '/new') await page.waitForFunction('window.__sketch')
    return collect(page)
  }))
  const all = letters(after.texts.join(' | '))
  // A block of the old page may hold several smaller ones. Only the smallest say what is missing.
  const missing = [...sentences(before.texts)].filter((s) => !all.includes(letters(s)))
  const smallest = missing.filter((s) => !missing.some((other) => other !== s && s.includes(other)))
  const count = (texts) => new Set(texts.join(' ').match(NUMBER) || [])
  const now = count(after.texts)
  const numbers = [...count(before.texts)].filter((n) => !now.has(n))
  const results = Object.keys(before.fields).filter((key) => before.fields[key] !== after.fields[key])
  lost += smallest.length + numbers.length + results.length
  console.log(`${id}: ${sentences(before.texts).size} sentences and labels, ${count(before.texts).size} different numbers, ${Object.keys(before.fields).length} field results`)
  for (const s of smallest) console.log(`   not found: ${s.slice(0, 160)}`)
  if (numbers.length) console.log(`   numbers not found: ${numbers.join(' ')}`)
  for (const key of results) console.log(`   ${key}: was ${before.fields[key]}, is ${after.fields[key]}`)
}
await browser.close()
server.close()
process.exitCode = lost ? 1 : 0
