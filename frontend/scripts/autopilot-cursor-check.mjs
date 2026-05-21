import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message))

await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
await page.waitForTimeout(500)

// Start autopilot
await page.locator('button:has-text("Autopilot Demo")').click()

// Give it time to get to form step (intro ~3.8s + inventory ~4.5s + form ~2s = ~10.3s)
await page.waitForTimeout(11000)
await page.screenshot({ path: `${OUT}/cursor-form-arrive.png`, fullPage: false })

// Wait mid-typing (fill step runs ~14.5s)
await page.waitForTimeout(3000)
await page.screenshot({ path: `${OUT}/cursor-typing.png`, fullPage: false })

// Wait later in typing
await page.waitForTimeout(4000)
await page.screenshot({ path: `${OUT}/cursor-justification.png`, fullPage: false })

// Wait for submit click
await page.waitForTimeout(5500)
await page.screenshot({ path: `${OUT}/cursor-submit.png`, fullPage: false })

// Wait for pipeline to start
await page.waitForTimeout(2000)
await page.screenshot({ path: `${OUT}/cursor-pipeline.png`, fullPage: false })

await browser.close()
console.log('saved')
