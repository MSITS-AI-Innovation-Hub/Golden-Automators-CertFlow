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

// Test 1: SlackToast — fire the cert-delivered event manually and screenshot
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(700)
await page.evaluate(() => {
  window.dispatchEvent(
    new CustomEvent('certflow:cert-delivered', {
      detail: {
        domain: 'mdaweb19.ms.gov',
        agency: 'MDA',
        trackingId: 'CF-2026-0428-DEMO',
      },
    }),
  )
})
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/slack-toast.png`, fullPage: false })

// Test 2: Spotlight — drive the autopilot store directly to set a spotlight
await page.evaluate(() => {
  const target = document.querySelector('[data-autopilot="renew-row-c-001"]')
  if (!target) return
  const r = target.getBoundingClientRect()
  // @ts-expect-error — accessing store via window for verification only
  const store = window.__certflow_autopilot_store__
  if (store) {
    store.getState().start([
      {
        id: 'demo',
        narration: 'spotlight demo',
        durationMs: 999_999,
      },
    ])
    store.getState().setSpotlight({
      top: r.top - 8,
      left: r.left - 8,
      width: r.width + 16,
      height: r.height + 16,
      caption: 'One-click renewal — no form, metadata reused',
    })
  }
})
// Even without the store-export hack, test by triggering autopilot from UI
// Just trigger autopilot demo and skip to step that uses spotlight
await page.locator('button:has-text("Autopilot Demo")').click().catch(() => null)
await page.waitForTimeout(800)
// Skip to renew-click step (index 3)
const skip = page.locator('button[title="Skip"]')
for (let i = 0; i < 3; i++) {
  await skip.click({ timeout: 1500 }).catch(() => null)
  await page.waitForTimeout(120)
}
await page.waitForTimeout(1500)
await page.screenshot({ path: `${OUT}/spotlight-renew.png`, fullPage: false })

await browser.close()
console.log('saved')
