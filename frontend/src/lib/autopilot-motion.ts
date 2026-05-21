import { useAutopilotStore, type CursorPosition } from '../store/autopilot'

export const sleep = (ms: number) =>
  new Promise<void>((r) => window.setTimeout(r, ms))

function store() {
  return useAutopilotStore.getState()
}

export async function waitForElement<T extends HTMLElement = HTMLElement>(
  selector: string,
  timeoutMs = 3000,
): Promise<T | null> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const el = document.querySelector<T>(selector)
    if (el) return el
    await sleep(50)
  }
  return null
}

function centerOf(el: Element): CursorPosition {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width * 0.4, y: r.top + r.height * 0.5 }
}

const TOP_CLEARANCE = 80
const BOTTOM_CLEARANCE = 160 // leaves room for the autopilot overlay

async function scrollIntoViewIfNeeded(el: Element): Promise<void> {
  const r = el.getBoundingClientRect()
  const outOfView =
    r.top < TOP_CLEARANCE ||
    r.bottom > window.innerHeight - BOTTOM_CLEARANCE
  if (!outOfView) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  // Wait for smooth-scroll to settle; poll until the rect stabilizes (~max 500ms)
  let lastTop = r.top
  for (let i = 0; i < 10; i++) {
    await sleep(50)
    const now = el.getBoundingClientRect().top
    if (Math.abs(now - lastTop) < 1) return
    lastTop = now
  }
}

export async function moveTo(
  selector: string,
  opts: { label?: string; settle?: number } = {},
): Promise<HTMLElement | null> {
  const el = await waitForElement(selector)
  if (!el) return null
  await scrollIntoViewIfNeeded(el)
  const { setCursor, setCursorLabel } = store()
  setCursor(centerOf(el))
  setCursorLabel(opts.label ?? null)
  await sleep(opts.settle ?? 650)
  return el
}

export async function clickAt(
  selector: string,
  opts: { label?: string; triggerClick?: boolean } = {},
): Promise<HTMLElement | null> {
  const el = await moveTo(selector, { label: opts.label })
  if (!el) return null
  const { setCursorClicking } = store()
  setCursorClicking(true)
  await sleep(180)
  if (opts.triggerClick !== false) el.click()
  await sleep(220)
  setCursorClicking(false)
  return el
}

function nativeSetter(
  proto: typeof HTMLInputElement.prototype | typeof HTMLTextAreaElement.prototype | typeof HTMLSelectElement.prototype,
  prop: 'value',
): ((this: Element, v: string) => void) | null {
  return Object.getOwnPropertyDescriptor(proto, prop)?.set ?? null
}

export async function typeInto(
  selector: string,
  text: string,
  opts: { charDelayMs?: number; label?: string; focus?: boolean } = {},
): Promise<HTMLElement | null> {
  const el =
    opts.focus === false
      ? await waitForElement(selector)
      : await clickAt(selector, { label: opts.label })
  if (!el) return null
  const input = el as HTMLInputElement | HTMLTextAreaElement
  const proto =
    input.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  const setter = nativeSetter(proto, 'value')
  if (!setter) return el
  input.focus()
  let current = ''
  for (const ch of text) {
    current += ch
    setter.call(input, current)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(opts.charDelayMs ?? 42)
  }
  input.dispatchEvent(new Event('change', { bubbles: true }))
  return el
}

export async function clearField(selector: string): Promise<HTMLElement | null> {
  const el = await waitForElement(selector)
  if (!el) return null
  const input = el as HTMLInputElement | HTMLTextAreaElement
  const proto =
    input.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  const setter = nativeSetter(proto, 'value')
  if (!setter) return el
  setter.call(input, '')
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
  return el
}

export async function selectValue(
  selector: string,
  value: string,
  opts: { label?: string } = {},
): Promise<HTMLElement | null> {
  const el = await clickAt(selector, { label: opts.label })
  if (!el) return null
  const select = el as HTMLSelectElement
  const setter = nativeSetter(HTMLSelectElement.prototype, 'value')
  if (!setter) return el
  setter.call(select, value)
  select.dispatchEvent(new Event('input', { bubbles: true }))
  select.dispatchEvent(new Event('change', { bubbles: true }))
  return el
}

export async function hoverCornerSafe(settle = 350) {
  const { setCursor, setCursorLabel } = store()
  setCursor({ x: window.innerWidth - 80, y: 100 })
  setCursorLabel(null)
  await sleep(settle)
}

function scrollContainerOf(el: Element): HTMLElement | null {
  let cur: Element | null = el
  while (cur) {
    if (cur instanceof HTMLElement) {
      const overflowY = getComputedStyle(cur).overflowY
      if ((overflowY === 'auto' || overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight) {
        return cur
      }
    }
    cur = cur.parentElement
  }
  return document.scrollingElement as HTMLElement | null
}

export async function scrollBy(
  selector: string | null,
  deltaY: number,
  settle = 900,
): Promise<void> {
  let target: HTMLElement | null = null
  if (selector) {
    target = (await waitForElement(selector)) ?? null
  }
  const container =
    (target && scrollContainerOf(target)) ||
    (document.querySelector('main') as HTMLElement | null)
  if (!container) return
  container.scrollBy({ top: deltaY, behavior: 'smooth' })
  await sleep(settle)
}

export async function scrollTop(selector: string | null = null, settle = 700) {
  const container =
    (selector ? scrollContainerOf(await waitForElement(selector) ?? document.body) : null) ||
    (document.querySelector('main') as HTMLElement | null)
  if (!container) return
  container.scrollTo({ top: 0, behavior: 'smooth' })
  await sleep(settle)
}

export async function spotlight(
  selector: string,
  opts: { caption?: string; padding?: number; holdMs?: number } = {},
): Promise<void> {
  const padding = opts.padding ?? 12
  const holdMs = opts.holdMs ?? 0
  const el = await waitForElement(selector, 2000)
  if (!el) return
  await scrollIntoViewIfNeeded(el)
  const r = el.getBoundingClientRect()
  store().setSpotlight({
    top: Math.max(0, r.top - padding),
    left: Math.max(0, r.left - padding),
    width: r.width + padding * 2,
    height: r.height + padding * 2,
    caption: opts.caption,
  })
  if (holdMs > 0) await sleep(holdMs)
}

export function clearSpotlight() {
  store().setSpotlight(null)
}
