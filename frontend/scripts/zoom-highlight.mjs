import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()

// Skip to dashboard after a successful submission by manually hitting the store
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
await page.waitForTimeout(300)
await page.locator('button:has-text("Autopilot Demo")').click()
// Wait through intro (3.8s) + inventory (7.5s) + form-intro (2s) + form-fill (14.5s) + pipeline (8.5s) + delivered (3.5s) = ~40s
// then return-dashboard starts
await page.waitForTimeout(41000)
// Now we're on dashboard, find the cert table bottom
await page.evaluate(() => {
  const main = document.querySelector('main')
  main?.scrollTo({ top: main.scrollHeight, behavior: 'instant' })
})
await page.waitForTimeout(500)
const rows = await page.locator('table tbody tr').all()
const last = rows[rows.length - 1]
await last?.scrollIntoViewIfNeeded()
await page.waitForTimeout(500)
// Screenshot the whole viewport centered on the table bottom
await page.screenshot({ path: `${OUT}/highlight-zoom.png`, clip: { x: 260, y: 550, width: 1160, height: 260 } })

await browser.close()
console.log('saved')
