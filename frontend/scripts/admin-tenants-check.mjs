import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const BASE = process.env.BASE ?? 'http://localhost:5174'

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text())
})

await page.goto(`${BASE}/admin/tenants`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.screenshot({
  path: `${OUT}/admin-tenants-initial.png`,
  fullPage: false,
})

// Click the MSMD (Medicaid) row to show detail panel
const row = await page.locator('table tbody tr').nth(5)
await row.click()
await page.waitForTimeout(500)
await page.screenshot({
  path: `${OUT}/admin-tenants-selected.png`,
  fullPage: false,
})

// Scroll detail pane a bit
await page.evaluate(() => window.scrollTo(0, 400))
await page.waitForTimeout(300)
await page.screenshot({
  path: `${OUT}/admin-tenants-scrolled.png`,
  fullPage: false,
})

// Full page
await page.evaluate(() => window.scrollTo(0, 0))
await page.waitForTimeout(200)
await page.screenshot({
  path: `${OUT}/admin-tenants-full.png`,
  fullPage: true,
})

await browser.close()
console.log('saved')
