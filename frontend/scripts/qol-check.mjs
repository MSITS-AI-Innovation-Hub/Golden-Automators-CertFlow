import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
const page = await context.newPage()
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message))

// 1. Request form
await page.goto('http://localhost:5173/request/new', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/qol-form.png`, fullPage: false })

// 2. Dashboard for renewal button
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/qol-dashboard.png`, fullPage: false })

// 3. Cert detail → Logs tab
await page.goto('http://localhost:5173/certificates/c-001', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/qol-cert-overview.png`, fullPage: false })
await page.locator('button:has-text("Logs")').click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/qol-cert-logs.png`, fullPage: false })
await page.locator('button:has-text("Policy")').click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/qol-cert-policy.png`, fullPage: false })

// 4. Activity log page
await page.goto('http://localhost:5173/activity', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/qol-activity.png`, fullPage: false })

// 5. Confirmation screen with new pipeline steps — use a seeded delivered cert
await page.goto(
  'http://localhost:5173/request/confirmation/CF-2026-0419-B7C9',
  { waitUntil: 'networkidle' },
)
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/qol-confirmation-timeline.png`, fullPage: false })
await page.locator('button:has-text("Flowchart")').click()
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/qol-confirmation-flowchart.png`, fullPage: true })

await browser.close()
console.log('saved')
