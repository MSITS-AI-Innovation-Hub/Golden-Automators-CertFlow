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

// Intro (3.8s) + inventory (4.5s) + form intro (2s) + form fill (14.5s) ≈ 25s to pipeline
await page.waitForTimeout(26000)
await page.screenshot({ path: `${OUT}/pipeline-early.png`, fullPage: false })

// pipeline step ~3s in
await page.waitForTimeout(3000)
await page.screenshot({ path: `${OUT}/pipeline-mid.png`, fullPage: false })

// pipeline step later - active step should have scrolled down
await page.waitForTimeout(3500)
await page.screenshot({ path: `${OUT}/pipeline-late.png`, fullPage: false })

await browser.close()
console.log('saved')
