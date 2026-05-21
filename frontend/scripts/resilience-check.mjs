import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()

// Dashboard with new stats
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.screenshot({ path: `${OUT}/resilience-dashboard.png`, fullPage: false })

// Admin queue with 3 different exceptions
await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/resilience-queue.png`, fullPage: false })

// Click DNS exception to see retry countdown
await page.locator('[data-autopilot="exception-row-r-002"]').click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/resilience-dns-detail.png`, fullPage: false })

// Click CAA exception to see failover
await page.locator('[data-autopilot="exception-row-r-003"]').click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/resilience-caa-detail.png`, fullPage: false })

await browser.close()
console.log('saved')
