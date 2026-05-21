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

await page.goto(`${BASE}/admin/integrations`, { waitUntil: 'networkidle' })
await page.waitForTimeout(700)
await page.screenshot({
  path: `${OUT}/admin-integrations-grid.png`,
  fullPage: false,
})

// Click ServiceNow card to open drawer
const cards = page.locator('main >> div').filter({ hasText: 'ServiceNow ITSM' })
await cards.first().click()
await page.waitForTimeout(500)
await page.screenshot({
  path: `${OUT}/admin-integrations-drawer.png`,
  fullPage: false,
})

// Test connection
await page.locator('button:has-text("Test connection")').click()
await page.waitForTimeout(1500)
await page.screenshot({
  path: `${OUT}/admin-integrations-tested.png`,
  fullPage: false,
})

// Close & filter to SIEM
await page.keyboard.press('Escape')
const overlay = page.locator('main')
await overlay.click({ position: { x: 50, y: 50 } }).catch(() => null)
await page.waitForTimeout(200)
await page.locator('button:has-text("SIEM")').first().click()
await page.waitForTimeout(400)
await page.screenshot({
  path: `${OUT}/admin-integrations-siem.png`,
  fullPage: false,
})

await browser.close()
console.log('saved')
