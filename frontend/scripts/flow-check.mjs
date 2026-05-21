import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()

// Dashboard
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.screenshot({ path: `${OUT}/dashboard.png`, fullPage: false })

// Admin panel
await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.click('button:has-text(".internal.dps.ms.gov"), [class*="border-status-warn"] button, button:has(.text-status-warn)').catch(() => null)
// Click the first queue row if present
await page.locator('button:has-text("internal.dps.ms.gov")').first().click().catch(() => null)
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/admin-exception.png`, fullPage: false })

// Request form
await page.goto('http://localhost:5173/request/new', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/request-form.png`, fullPage: false })

// Fill and submit
await page.fill('#domain', 'portal.mda.ms.gov')
await page.selectOption('#agency', 'MDA')
await page.fill('#contactEmail', 'certs@mda.ms.gov')
await page
  .fill(
    '#justification',
    'Demo test for automated pipeline visualization during stakeholder review.',
  )
  .catch(() => null)
await page.click('button:has-text("Submit Request")')
await page.waitForTimeout(1500)
await page.screenshot({ path: `${OUT}/confirm-active.png`, fullPage: false })
await page.waitForTimeout(3500)
await page.screenshot({
  path: `${OUT}/confirm-midflight.png`,
  fullPage: false,
})
await page.waitForTimeout(3500)
await page.screenshot({ path: `${OUT}/confirm-delivered.png`, fullPage: false })

await browser.close()
console.log('saved screenshots to', OUT)
