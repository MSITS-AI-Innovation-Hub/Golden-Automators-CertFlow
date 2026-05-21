import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'scripts/out')
mkdirSync(OUT, { recursive: true })

const URL = 'http://localhost:5173'

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
})
const page = await context.newPage()

const consoleMsgs = []
page.on('console', (m) => consoleMsgs.push({ type: m.type(), text: m.text() }))
page.on('pageerror', (e) => consoleMsgs.push({ type: 'error', text: e.message }))

await page.goto(URL, { waitUntil: 'networkidle' })
// Let the AI Risk Summary typewriter finish and queries settle
await page.waitForTimeout(1500)

// Screenshot
await page.screenshot({ path: `${OUT}/dashboard.png`, fullPage: false })
await page.screenshot({ path: `${OUT}/dashboard-full.png`, fullPage: true })

// Layout audit — grab bounding rects for key layout elements
const audit = await page.evaluate(() => {
  function rect(sel) {
    const el = document.querySelector(sel)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { sel, x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }
  }
  function rectsAll(sel) {
    return [...document.querySelectorAll(sel)].map((el, i) => {
      const r = el.getBoundingClientRect()
      return { sel: `${sel}[${i}]`, x: r.x, y: r.y, w: r.width, h: r.height }
    })
  }

  const doc = document.documentElement
  const body = document.body
  const root = document.getElementById('root')

  const grid = document.querySelector('main')?.parentElement
  const gridComputed = grid ? getComputedStyle(grid) : null

  return {
    viewport: {
      innerW: window.innerWidth,
      innerH: window.innerHeight,
      docScrollW: doc.scrollWidth,
      docScrollH: doc.scrollHeight,
      bodyScrollW: body.scrollWidth,
      rootW: root?.clientWidth,
      rootH: root?.clientHeight,
    },
    gridTemplate: gridComputed
      ? {
          columns: gridComputed.gridTemplateColumns,
          rows: gridComputed.gridTemplateRows,
          display: gridComputed.display,
        }
      : null,
    shell: rect('#root > div'),
    sidebar: rect('aside'),
    topbar: rect('header'),
    main: rect('main'),
    dashboardH1: rect('main h1'),
    statGrid: rect('main .grid'),
    statCards: rectsAll('main .grid > div'),
    riskCard: rectsAll('main [class*="border-l-accent"]')[0] ?? null,
    table: rect('main table'),
    aiAssistant: [...document.querySelectorAll('aside')]
      .map((el, i) => {
        const r = el.getBoundingClientRect()
        return { i, x: r.x, y: r.y, w: r.width, h: r.height }
      }),
  }
})

// Check for overlaps among first-level layout cells
function overlaps(a, b) {
  if (!a || !b) return false
  const ax2 = a.x + a.w, ay2 = a.y + a.h
  const bx2 = b.x + b.w, by2 = b.y + b.h
  const overlapX = Math.max(0, Math.min(ax2, bx2) - Math.max(a.x, b.x))
  const overlapY = Math.max(0, Math.min(ay2, by2) - Math.max(a.y, b.y))
  return { x: overlapX, y: overlapY, overlapping: overlapX > 1 && overlapY > 1 }
}

const sidebar = audit.sidebar
const main = audit.main
const topbar = audit.topbar
const right = audit.aiAssistant.find((a) => a.x > 1000) ?? null

const overlapReport = {
  sidebar_vs_main: overlaps(sidebar, main),
  topbar_vs_main: overlaps(topbar, main),
  sidebar_vs_topbar: overlaps(sidebar, topbar),
  aiRight_vs_main: right ? overlaps(right, main) : null,
  sidebar_vs_aiRight: right ? overlaps(sidebar, right) : null,
}

console.log(JSON.stringify({ audit, overlapReport, consoleMsgs: consoleMsgs.slice(-20) }, null, 2))

await browser.close()
