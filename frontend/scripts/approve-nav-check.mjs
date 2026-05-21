import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()

// Simulate: admin selects DNS exception, clicks Retry Now, should navigate to confirmation
await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.locator('[data-autopilot="exception-row-r-002"]').click()
await page.waitForTimeout(400)
await page.locator('[data-autopilot="retry-now"]').click()
await page.waitForTimeout(1500)
console.log('Current URL:', page.url())
await page.screenshot({ path: `${OUT}/manual-retry-landing.png`, fullPage: false })
await page.waitForTimeout(4000)
await page.screenshot({ path: `${OUT}/manual-retry-midflight.png`, fullPage: false })

await browser.close()
