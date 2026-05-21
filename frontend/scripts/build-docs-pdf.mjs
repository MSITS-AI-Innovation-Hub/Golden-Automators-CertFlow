import { chromium } from 'playwright'
import { marked } from 'marked'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../..')
const DOCS = resolve(ROOT, 'docs')

const FILES = [
  'README.md',
  '01_AWS_CONVERSATION_PREP.md',
  '02_APP_DOCUMENTATION.md',
  '03_AUTOPILOT_DEMO_SCRIPT.md',
  '04_DEMO_DELIVERY_PLAYBOOK.md',
  '05_COMPLIANCE_AUDIT.md',
  '06_PRESENTATION_KIT.md',
]

const CSS = `
:root {
  --fg: #1f1d1a;
  --fg-muted: #5d5852;
  --fg-dim: #8a857d;
  --bg: #ffffff;
  --bg-subtle: #f7f4ee;
  --bg-code: #f3efe7;
  --border: #e6e1d6;
  --accent: #d97757;
  --accent-soft: #fbeee5;
  --status-active: #2c7a4b;
  --status-warn: #b56a14;
  --status-danger: #b53a2e;
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--fg);
  font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  font-size: 10.5pt;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}
.page {
  max-width: 7.5in;
  margin: 0 auto;
  padding: 0.6in 0.7in;
}
h1, h2, h3, h4, h5 {
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--fg);
  page-break-after: avoid;
}
h1 {
  font-size: 22pt;
  margin: 0 0 0.4em 0;
  padding-bottom: 0.3em;
  border-bottom: 2px solid var(--accent);
}
h2 {
  font-size: 16pt;
  margin: 1.5em 0 0.5em 0;
  padding-bottom: 0.25em;
  border-bottom: 1px solid var(--border);
}
h3 {
  font-size: 13pt;
  margin: 1.4em 0 0.4em 0;
  color: var(--accent);
}
h4 {
  font-size: 11pt;
  margin: 1.1em 0 0.3em 0;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--fg-muted);
}
p { margin: 0 0 0.7em 0; }
ul, ol { margin: 0 0 0.9em 0; padding-left: 1.4em; }
li { margin-bottom: 0.25em; }
li > p { margin-bottom: 0.3em; }
a {
  color: var(--accent);
  text-decoration: none;
  border-bottom: 1px dotted var(--accent);
}
hr {
  border: 0;
  border-top: 1px solid var(--border);
  margin: 1.6em 0;
}
blockquote {
  margin: 0.8em 0 1em 0;
  padding: 0.55em 0.9em;
  border-left: 3px solid var(--accent);
  background: var(--accent-soft);
  color: var(--fg);
  font-size: 0.96em;
}
blockquote p:last-child { margin-bottom: 0; }
code {
  font-family: 'JetBrains Mono', 'Consolas', 'Menlo', monospace;
  font-size: 0.88em;
  background: var(--bg-code);
  border-radius: 3px;
  padding: 0.08em 0.32em;
  color: var(--fg);
}
pre {
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0.7em 0.9em;
  overflow-x: auto;
  font-size: 0.85em;
  line-height: 1.45;
  page-break-inside: avoid;
  margin: 0.8em 0 1em 0;
}
pre code {
  background: transparent;
  padding: 0;
  font-size: 1em;
}
table {
  border-collapse: collapse;
  width: 100%;
  margin: 0.7em 0 1.1em 0;
  font-size: 0.92em;
  page-break-inside: avoid;
}
th, td {
  border: 1px solid var(--border);
  padding: 0.45em 0.6em;
  text-align: left;
  vertical-align: top;
}
th {
  background: var(--bg-subtle);
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--fg);
}
tr:nth-child(even) td { background: var(--bg-subtle); }
strong { color: var(--fg); }
em { color: var(--fg-muted); }
.cover {
  text-align: center;
  padding: 1.2in 0.6in 0.6in;
  border-bottom: 2px solid var(--accent);
  margin-bottom: 0.6in;
}
.cover .eyebrow {
  font-size: 9pt;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: var(--accent);
  font-weight: 600;
}
.cover h1 {
  font-size: 32pt;
  border: 0;
  margin: 0.3em 0 0.2em 0;
  padding: 0;
}
.cover .sub {
  font-size: 12pt;
  color: var(--fg-muted);
}
.toc {
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.8em 1em;
  margin: 0 0 1.4em 0;
}
.toc h4 {
  margin-top: 0;
}
.toc ul { margin: 0; padding-left: 1.2em; }
.toc a { border: 0; }
@page {
  size: Letter;
  margin: 0.55in;
}
@media print {
  h1, h2 { page-break-after: avoid; }
  pre, table, blockquote { page-break-inside: avoid; }
}
`

async function buildPdf(browser, filename) {
  const md = readFileSync(resolve(DOCS, filename), 'utf-8')
  const titleMatch = md.match(/^#\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1] : filename
  const subtitleMatch = md.match(/^>\s+(.+)$/m)
  const subtitle = subtitleMatch ? subtitleMatch[1].replace(/\*\*/g, '') : ''

  // Strip the leading H1 from body (we render it on the cover instead)
  const body = md.replace(/^#\s+.+\n+/m, '')

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${CSS}</style></head>
<body><div class="page">
  <div class="cover">
    <div class="eyebrow">CertFlow · Mississippi ITS</div>
    <h1>${escapeHtml(title)}</h1>
    ${subtitle ? `<div class="sub">${escapeHtml(subtitle)}</div>` : ''}
  </div>
  ${marked.parse(body)}
</div></body></html>`

  const tmp = resolve(DOCS, `.${basename(filename, '.md')}.html`)
  writeFileSync(tmp, html)

  const page = await browser.newPage()
  await page.goto('file://' + tmp.replace(/\\/g, '/'), { waitUntil: 'networkidle' })
  await page.emulateMedia({ media: 'print' })

  const out = resolve(DOCS, basename(filename, '.md') + '.pdf')
  await page.pdf({
    path: out,
    format: 'Letter',
    printBackground: true,
    margin: { top: '0.55in', right: '0.55in', bottom: '0.55in', left: '0.55in' },
    displayHeaderFooter: true,
    headerTemplate: `<div style="font-size:8pt;color:#8a857d;width:100%;padding:0 .55in;display:flex;justify-content:space-between;">
      <span>${escapeHtml(title)}</span>
      <span>CertFlow</span>
    </div>`,
    footerTemplate: `<div style="font-size:8pt;color:#8a857d;width:100%;padding:0 .55in;display:flex;justify-content:space-between;">
      <span>${escapeHtml(filename)}</span>
      <span>Page <span class="pageNumber"></span> / <span class="totalPages"></span></span>
    </div>`,
  })

  await page.close()
  console.log(`✓ ${out}`)
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

const browser = await chromium.launch()
mkdirSync(DOCS, { recursive: true })
for (const f of FILES) {
  await buildPdf(browser, f)
}
await browser.close()
console.log('all done')
