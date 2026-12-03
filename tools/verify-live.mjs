// Boot the live text game in a real browser and check it actually works.
//
// A page can answer HTTP 200 and still be broken: the wrong bundle name 404s, or the app
// throws on mount and leaves a blank page. This loads the published site, waits for the app
// to mount, and fails on any console error or failed request.
//
//   node tools/verify-live.mjs [url]

const URL = process.argv[2] || 'https://olikahren.github.io/1776TheRoadToIndependence/'

let pw
try {
  pw = await import('playwright')
} catch {
  console.error('playwright is not installed here - skipping the browser check')
  process.exit(0)
}
const { chromium } = pw

const browser = await chromium.launch({ args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 820 } })
const errors = []
const failed = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('requestfailed', (r) => failed.push(r.url() + ' :: ' + (r.failure()?.errorText || '')))
page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()) })

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(6000)
const state = await page.evaluate(() => {
  const root = document.getElementById('root')
  const text = (document.body.innerText || '').replace(/\s+/g, ' ').trim()
  return { mounted: !!root && root.children.length > 0, text: text.slice(0, 120) }
})
await browser.close()

const problems = []
if (!state.mounted) problems.push('the app did not mount')
if (errors.length) problems.push('console errors: ' + errors.join(' | '))
if (failed.length) problems.push('failed requests: ' + failed.join(' | '))
if (problems.length) {
  console.error('LIVE CHECK FAILED: ' + problems.join(' ; '))
  process.exit(1)
}
console.log('live check passed: the game boots at ' + URL)
