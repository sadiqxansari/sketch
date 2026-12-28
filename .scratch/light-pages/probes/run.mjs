// Opens the probe pages in the real shell and its sandboxed frame, and says what worked.
// LOGIN is what the test user signs in with, when that is not the username.
// usage: node run.mjs <site url> <username> <password file> <slug of can-do> <bare> <url>
import fs from 'node:fs'
import { chromium, webkit } from '../lab/server.mjs'

const [base, username, passwordFile, main, ...others] = process.argv.slice(2)
for (const [name, engine, options] of [['chromium', chromium, { executablePath: process.env.CHROME || undefined }], ['webkit', webkit, {}]]) {
  const browser = await engine.launch(options)
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await context.request.post(`${base}/api/method/login`, { form: { usr: process.env.LOGIN || username, pwd: fs.readFileSync(passwordFile, 'utf8').trim() } })
  const page = await context.newPage()
  const log = []
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(m.text().slice(0, 170)))
  const frameOf = async () => {
    const frame = await (await page.waitForSelector('iframe', { state: 'attached' })).contentFrame()
    await frame.waitForFunction('window.__sketch')
    return frame
  }
  await page.goto(`${base}/u/${username}/${main}`)
  let frame = await frameOf()
  await frame.waitForFunction("window.said && said()['style block']", null, { timeout: 40000 }).catch(() => console.log(name, 'did not finish'))
  const download = page.waitForEvent('download', { timeout: 3000 }).then(() => 'yes', () => 'no')
  await frame.click('#download')
  const downloaded = await download
  await frame.click('#copy')
  await frame.click('#full').catch(() => {})
  await page.waitForTimeout(500)
  const said = await frame.evaluate('said()')
  await frame.click('#keep')
  await frame.click('#keep')
  await page.waitForTimeout(800)
  const address = page.url()
  await page.reload()
  frame = await frameOf()
  await page.waitForTimeout(1000)
  const after = await frame.evaluate('said()')
  await frame.click('#print')
  await frame.click('#jump')
  await page.waitForTimeout(800)
  const jump = await frame.evaluate(() => ({ y: Math.round(document.scrollingElement.scrollTop), title: !!document.querySelector('h1'), hash: location.hash }))
  console.log(name, JSON.stringify({ ...said, download: downloaded, 'address after two clicks': address.split('/').pop(), 'remembered after reload': after['remembered count'], 'in the address after reload': after['count in the address'], 'jump link': jump }, null, 1))
  console.log(name, [...new Set(log)].join('\n  '))
  for (const slug of others) {
    await page.goto(`${base}/u/${username}/${slug}`)
    frame = await frameOf()
    await page.waitForTimeout(2500)
    console.log(name, slug, await frame.evaluate(() => ({ status: __sketch.status, errors: __sketch.errors.map((e) => e.message.slice(0, 200)), h1: document.querySelector('h1')?.textContent })))
  }
  await browser.close()
}
