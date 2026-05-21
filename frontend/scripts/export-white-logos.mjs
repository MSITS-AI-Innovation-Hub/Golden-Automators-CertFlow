import { chromium } from 'playwright'
import { readFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../..')
const PUBLIC = resolve(__dirname, '../public')
const OUT = resolve(ROOT, 'pics')

mkdirSync(OUT, { recursive: true })

const LOGOS = [
  { file: 'its-logo.png',     outName: 'its-logo-white.png',     width: 400 },
  { file: 'aws-logo.png',     outName: 'aws-logo-white.png',     width: 300 },
  { file: 'bedrock-logo.png', outName: 'bedrock-logo-white.png', width: 300 },
]

const browser = await chromium.launch()

for (const { file, outName, width } of LOGOS) {
  const imgBytes = readFileSync(resolve(PUBLIC, file))
  const b64 = imgBytes.toString('base64')
  const dataUri = `data:image/png;base64,${b64}`

  const page = await browser.newPage()
  // Transparent background, size to fit the logo
  await page.setViewportSize({ width: width + 80, height: 300 })

  await page.setContent(`<!doctype html>
<html>
<head>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body {
  background: transparent;
  width: ${width + 80}px;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}
img {
  max-width: ${width}px;
  max-height: 200px;
  width: auto;
  height: auto;
  object-fit: contain;
  filter: brightness(0) invert(1);
}
</style>
</head>
<body>
  <img src="${dataUri}" />
</body>
</html>`)

  await page.waitForTimeout(200)

  // Clip to actual image bounding box so there's no extra whitespace
  const box = await page.locator('img').boundingBox()
  if (!box) {
    console.error(`Could not find img for ${file}`)
    await page.close()
    continue
  }

  const padding = 12
  const clip = {
    x: Math.max(0, box.x - padding),
    y: Math.max(0, box.y - padding),
    width: box.width + padding * 2,
    height: box.height + padding * 2,
  }

  const outPath = resolve(OUT, outName)
  await page.screenshot({
    path: outPath,
    clip,
    omitBackground: true,
  })

  await page.close()
  console.log(`✓ ${outPath}`)
}

await browser.close()
console.log('done — white logos saved to pics/')
