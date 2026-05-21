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
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text())
})

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.waitForTimeout(700)

// Run autopilot
await page.locator('button:has-text("Autopilot Demo")').click().catch(() => null)
await page.waitForTimeout(900)

// Skip via the overlay's Skip button (title="Skip")
async function skip() {
  await page.locator('button[title="Skip"]').click({ timeout: 1500 }).catch(() => null)
}

// 23 skips to land on admin-agencies (step index 23)
for (let i = 0; i < 23; i++) {
  await skip()
  await page.waitForTimeout(80)
}

// Wait for the page to settle on /admin/tenants and let the tour-agencies action run
await page.waitForURL(/admin\/tenants/, { timeout: 4000 }).catch(() => null)
await page.waitForTimeout(4500)
await page.screenshot({ path: `${OUT}/autopilot-agencies.png`, fullPage: false })

// Skip to admin-integrations
await skip()
await page.waitForURL(/admin\/integrations/, { timeout: 4000 }).catch(() => null)
await page.waitForTimeout(3500)
await page.screenshot({ path: `${OUT}/autopilot-integrations.png`, fullPage: false })

// Skip to admin-reports
await skip()
await page.waitForURL(/admin\/reports/, { timeout: 4000 }).catch(() => null)
await page.waitForTimeout(5500)
await page.screenshot({ path: `${OUT}/autopilot-reports.png`, fullPage: false })

await browser.close()
console.log('saved')
