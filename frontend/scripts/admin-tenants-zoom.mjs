import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const BASE = process.env.BASE ?? 'http://localhost:5174'

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1680, height: 1050 },
  deviceScaleFactor: 2,
})
const page = await context.newPage()
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text())
})

await page.goto(`${BASE}/admin/tenants`, { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/admin-tenants-wide.png`, fullPage: false })

// Select DPS (row index 6) — has approver chain with CJIS officer
const rows = page.locator('table tbody tr')
await rows.nth(6).click()
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/admin-tenants-dps.png`, fullPage: false })

// Scroll inside main to see all detail cards
await page.evaluate(() =>
  document.querySelector('main')?.scrollTo({ top: 500, behavior: 'instant' }),
)
await page.waitForTimeout(300)
await page.screenshot({
  path: `${OUT}/admin-tenants-dps-scrolled.png`,
  fullPage: false,
})

await browser.close()
console.log('saved')
