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

await page.screenshot({
  path: `${OUT}/autopilot-before.png`,
  fullPage: false,
})

// Click Autopilot Demo button
await page.locator('button:has-text("Autopilot Demo")').click()
await page.waitForTimeout(1200)
await page.screenshot({
  path: `${OUT}/autopilot-step1.png`,
  fullPage: false,
})

// Skip a couple of times to advance
await page.waitForTimeout(5000)
await page.screenshot({
  path: `${OUT}/autopilot-step2.png`,
  fullPage: false,
})

// Watch until pipeline
await page.waitForTimeout(5000)
await page.screenshot({
  path: `${OUT}/autopilot-step3-form.png`,
  fullPage: false,
})

await page.waitForTimeout(4500)
await page.screenshot({
  path: `${OUT}/autopilot-step4-pipeline.png`,
  fullPage: false,
})

await browser.close()
console.log('saved')
