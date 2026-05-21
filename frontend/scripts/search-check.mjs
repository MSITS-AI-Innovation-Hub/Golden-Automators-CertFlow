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
await page.fill('#global-search', 'mdaweb')
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/search-filter.png`, fullPage: false })
await page.fill('#global-search', 'external')
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/search-external.png`, fullPage: false })

await browser.close()
