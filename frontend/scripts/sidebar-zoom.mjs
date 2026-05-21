import { chromium } from 'playwright'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
await page.waitForTimeout(800)

const sidebar = page.locator('aside').first()
await sidebar.screenshot({ path: `${OUT}/sidebar.png` })

await browser.close()
console.log('saved', `${OUT}/sidebar.png`)
