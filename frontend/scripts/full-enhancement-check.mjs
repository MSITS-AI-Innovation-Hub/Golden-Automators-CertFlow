import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()

await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await page.locator('button:has-text("Autopilot Demo")').click()

// Intro (3.8s) + partial inventory (4s)
await page.waitForTimeout(6500)
await page.screenshot({ path: `${OUT}/step-inventory-scroll.png`, fullPage: false })

// Click pause button mid-inventory browse
await page.locator('[aria-label="Pause demo"]').click()
await page.waitForTimeout(800)
await page.screenshot({ path: `${OUT}/step-paused.png`, fullPage: false })

// Resume
await page.locator('[aria-label="Resume demo"]').click()
await page.waitForTimeout(300)

// Wait for form-fill + pipeline + delivered + return to dashboard
// intro 3.8s + inventory 7.5s + form-intro 2s + fill 14.5s + pipeline 8.5s + delivered 3.5s = ~40s
// We've already paused for 1s + waited 6.5s + 0.3s, so ~7.8s consumed.
// Need ~32s more for return-to-dashboard step.
await page.waitForTimeout(37000)
await page.screenshot({ path: `${OUT}/step-highlighted-cert.png`, fullPage: false })

await browser.close()
console.log('saved')
