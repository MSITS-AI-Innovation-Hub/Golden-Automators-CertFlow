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

// Use a known-good seeded request so we can inspect tabs
await page.goto(
  `${BASE}/request/confirmation/CF-2026-0419-B7C9`,
  { waitUntil: 'networkidle' },
)
await page.waitForTimeout(700)

// Verify the data-tab selector exists and clicking flowchart switches view
const flowBtn = await page.$('[data-tab="flowchart"]')
console.log('flowchart tab present:', !!flowBtn)

await page.locator('[data-tab="flowchart"]').click()
await page.waitForTimeout(700)
await page.screenshot({
  path: `${OUT}/flowchart-tab-active.png`,
  fullPage: false,
})

await browser.close()
console.log('saved')
