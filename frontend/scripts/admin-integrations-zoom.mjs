import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const BASE = process.env.BASE ?? 'http://localhost:5173'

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

await page.goto(`${BASE}/admin/integrations`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
await page.screenshot({ path: `${OUT}/admin-integrations-logos.png`, fullPage: false })

// Open ServiceNow
await page.locator('text=ServiceNow ITSM').first().click()
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/admin-integrations-servicenow.png`, fullPage: false })

await browser.close()
console.log('saved')
