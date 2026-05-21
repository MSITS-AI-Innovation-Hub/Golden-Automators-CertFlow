import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const BASE = process.env.BASE ?? 'http://localhost:5173'

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message))

// /admin/tenants — verify the data-autopilot hooks exist on tenant rows
await page.goto(`${BASE}/admin/tenants`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)

const tenantHooks = await page.evaluate(() => {
  const rows = document.querySelectorAll('[data-autopilot^="tenant-row-"]')
  return Array.from(rows).map((r) => r.getAttribute('data-autopilot'))
})
console.log('TENANT HOOKS:', tenantHooks.length, tenantHooks.slice(0, 3).join(', '))
await page.screenshot({ path: `${OUT}/admin-tour-tenants.png`, fullPage: false })

// /admin/integrations — verify integration-card hooks
await page.goto(`${BASE}/admin/integrations`, { waitUntil: 'networkidle' })
await page.waitForTimeout(900)

const intgHooks = await page.evaluate(() => {
  const cards = document.querySelectorAll('[data-autopilot^="integration-"]')
  return Array.from(cards).map((c) => c.getAttribute('data-autopilot'))
})
console.log('INTEGRATION HOOKS:', intgHooks.length, intgHooks.join(', '))
await page.screenshot({ path: `${OUT}/admin-tour-integrations.png`, fullPage: false })

// /admin/reports — just confirm h1 + chart render
await page.goto(`${BASE}/admin/reports`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
const h1 = await page.locator('main h1').textContent()
console.log('REPORTS H1:', h1)
await page.screenshot({ path: `${OUT}/admin-tour-reports.png`, fullPage: false })

await browser.close()
