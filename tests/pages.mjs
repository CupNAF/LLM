import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'

// Smoke-test the published site in a new mobile browser profile.
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const response = await page.goto('https://cupnaf.github.io/LLM/')
  assert.equal(response.status(), 200)
  await page.waitForSelector('.main')
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 35000 })
  const cache = await page.evaluate(async () => {
    const track = await caches.match('./audio/show.mp3')
    const names = await caches.keys()
    const files = await (await caches.open(names[0])).keys()
    const range = await fetch('./audio/show.mp3', { headers: { Range: 'bytes=0-100' } })
    return {
      files: files.length,
      size: (await track.arrayBuffer()).byteLength,
      range: range.status,
      bytes: (await range.arrayBuffer()).byteLength,
    }
  })
  console.log('Pages cache', cache)
  assert.equal(cache.size, fs.statSync('public/audio/show.mp3').size)
  assert.equal(cache.range, 206)
  assert.equal(cache.bytes, 101)
  await page.context().setOffline(true)
  await page.reload()
  await page.tap('[data-action=play]')
  await page.waitForSelector('.gauge')
  const rect = await page.locator('[data-key=fire]').boundingBox()
  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: 1 }],
  })
  await page.waitForFunction(() => {
    const b = document.querySelector('.gauge i')
    return b && b.style.transform !== 'scaleX(1)'
  })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.tap('[data-action=pause]')
  await page.waitForSelector('[data-action=resume]')
  assert.deepEqual(errors, [])
  console.log('Pages offline reload, battle, touch shooting and pause PASS')
} finally {
  await browser.close()
}
