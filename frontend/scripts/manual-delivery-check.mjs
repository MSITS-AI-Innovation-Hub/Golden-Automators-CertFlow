import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()
page.on('pageerror', (e) => console.log('ERR:', e.message))
page.on('console', (m) => {
  const t = m.text()
  if (m.type() === 'error' || t.includes('[onDelivered]') || t.includes('[controller]'))
    console.log(`[${m.type()}]`, t)
})

await page.goto('http://localhost:5173/request/new', { waitUntil: 'networkidle' })
await page.waitForTimeout(300)
await page.fill('#domain', 'autopilot.mda.ms.gov')
await page.selectOption('#agency', 'MDA')
await page.fill('#contactEmail', 'certs@mda.ms.gov')
await page.fill('#justification', 'Manual verification submission via Playwright to confirm highlight.')
await page.click('button[type="submit"]')
// Wait for pipeline to deliver (~7.5s)
await page.waitForTimeout(9000)
// Navigate back via SPA (click the Dashboard link or the sidebar nav)
await page.locator('a:has-text("Dashboard")').first().click()
await page.waitForTimeout(1500)
const count = await page.locator('table tbody tr').count()
console.log('Row count:', count)
const hasFresh = await page.locator('table tbody tr.cert-row-fresh').count()
console.log('Fresh rows:', hasFresh)
// Scroll to show the fresh row if any
if (hasFresh > 0) {
  const fresh = page.locator('table tbody tr.cert-row-fresh').first()
  await fresh.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  const box = await fresh.boundingBox()
  if (box) {
    await page.screenshot({
      path: `${OUT}/manual-highlight-zoom.png`,
      clip: {
        x: 250,
        y: Math.max(0, box.y - 50),
        width: 1180,
        height: Math.min(200, box.height + 100),
      },
    })
  }
}
await page.screenshot({ path: `${OUT}/manual-highlight.png`, fullPage: false })

await browser.close()
