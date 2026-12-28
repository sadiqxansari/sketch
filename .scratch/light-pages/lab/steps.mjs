// The two steps after prepared pages that need no other build: ask for every script at once, and show a stored picture first.
import { BASE } from './server.mjs'

// Asks for every script as soon as the head arrives, in place of finding them one after the other.
export function preload(text, scripts) {
  const links = scripts.map((url) => `<link rel="modulepreload" crossorigin href="${url}">`).join('')
  return text.replace('</head>', () => `${links}</head>`)
}

// What a person sees, kept as HTML with only the styles it uses. Made in a browser, as a recording is.
export async function picture(browser, origin, url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.goto(url)
  await page.waitForFunction('window.__sketch || document.querySelector("#app h1")')
  await page.waitForTimeout(2500)
  const taken = await page.evaluate(() => {
    const used = (rule) => {
      if (rule instanceof CSSStyleRule) {
        const plain = rule.selectorText.replace(/::?(before|after|placeholder|selection|marker|backdrop|-[\w-]+)(\([^)]*\))?/g, '').replace(/:(hover|focus|focus-visible|focus-within|active|disabled|checked)/g, '')
        try {
          return plain.split(',').some((s) => !s.trim() || document.querySelector(s)) ? rule.cssText : ''
        } catch {
          return rule.cssText
        }
      }
      if (rule.cssRules && !(rule instanceof CSSKeyframesRule)) {
        const inner = [...rule.cssRules].map(used).join('')
        return inner && `${rule.cssText.slice(0, rule.cssText.indexOf('{'))}{${inner}}`
      }
      return rule instanceof CSSFontFaceRule ? rule.cssText : ''
    }
    const css = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules].map(used)).join('')
    return { css, app: document.getElementById('app').innerHTML }
  })
  const scripts = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /\.js(\?|$)/.test(n) && !/agent|Canvas/.test(n)))
  await page.close()
  taken.css = taken.css.replaceAll('url("Inter', `url("${BASE}/Inter`)
  return { ...taken, scripts: scripts.map((s) => s.replace(origin, '')) }
}

const styleLinks = /<link rel="stylesheet" href="([^"]+)" \/>/g
// The picture first. The Runtime's own files come after it and take over, so nothing about how the page works changes.
export const withPicture = (text, { css, app }) =>
  text
    .replace(styleLinks, (_, href) => `<link rel="stylesheet" href="${href}" media="print" onload="this.media='all'">`)
    .replace('</head>', () => `<style id="picture">${css}</style></head>`)
    .replace('<div id="app" class="h-full"></div>', () => `<div id="app" class="h-full">${app}</div>`)
