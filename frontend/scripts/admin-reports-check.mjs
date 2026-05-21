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

await page.goto(`${BASE}/admin/reports`, { waitUntil: 'networkidle' })
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/admin-reports-top.png`, fullPage: false })
await page.screenshot({ path: `${OUT}/admin-reports-full.png`, fullPage: true })

// Hover a chart bar
await page.locator('.h-44.items-stretch > div').nth(8).hover()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/admin-reports-hover.png`, fullPage: false })

// Scroll down to attestation + scheduled reports
await page.evaluate(() =>
  document.querySelector('main')?.scrollTo({ top: 1200, behavior: 'instant' }),
)
await page.waitForTimeout(300)
await page.screenshot({
  path: `${OUT}/admin-reports-attestation.png`,
  fullPage: false,
})

// Click Regenerate on first attestation
const regen = page.locator('button:has-text("Regenerate")').first()
await regen.click()
await page.waitForTimeout(1500)
await page.screenshot({
  path: `${OUT}/admin-reports-regenerated.png`,
  fullPage: false,
})

await browser.close()
console.log('saved')
