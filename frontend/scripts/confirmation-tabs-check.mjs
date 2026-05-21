import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()

// Use the seeded DELIVERED request r-004 (renewals.mdaweb19.ms.gov, tracking CF-2026-0419-B7C9)
await page.goto(
  'http://localhost:5173/request/confirmation/CF-2026-0419-B7C9',
  { waitUntil: 'networkidle' },
)
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/conf-timeline.png`, fullPage: false })

await page.locator('button:has-text("Flowchart")').click()
await page.waitForTimeout(800)
await page.screenshot({ path: `${OUT}/conf-flowchart.png`, fullPage: true })

// Now test a live mid-flight flowchart using the DFA retry scenario
await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.locator('[data-autopilot="exception-row-r-002"]').click()
await page.waitForTimeout(300)
await page.locator('[data-autopilot="retry-now"]').click()
await page.waitForTimeout(2000)
await page.locator('button:has-text("Flowchart")').click()
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/conf-flowchart-live.png`, fullPage: true })

await browser.close()
console.log('saved')
