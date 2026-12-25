import { chromium } from 'playwright'
import { preview } from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
fs.mkdirSync('test-output', { recursive: true })
const server = await preview({ base: '/LLM/', preview: { host: '127.0.0.1', port: 5188, strictPort: true } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const issues = []
try {
  for (const renderer of ['canvas', 'webgl']) {
    const page = await browser.newPage({
      viewport: renderer === 'canvas' ? { width: 1280, height: 720 } : { width: 960, height: 540 },
    })
    page.setDefaultTimeout(90000)
    page.on('pageerror', console.error)
    page.on('requestfailed', (r) => console.log('failed', r.url(), r.failure()))
    page.on('pageerror', (e) => issues.push(e.stack))
    page.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) issues.push([r.status(), r.url()])
    })
    await page.goto('http://127.0.0.1:5188/LLM/' + (renderer === 'canvas' ? '?canvas' : '?webgl'))
    await page.waitForSelector('.main')
    const active = await page.evaluate(() =>
      document.querySelector('canvas').getContext('2d') ? 'canvas' : 'webgl',
    )
    assert.equal(active, renderer)
    await page.waitForFunction(() => navigator.serviceWorker.controller)
    const cache = await page.evaluate(async () => {
      const k = await caches.keys(),
        cache = await caches.open(k[0])
      const keys = await cache.keys()
      const track = await cache.match('./audio/show.mp3')
      const audio = await fetch('./audio/show.mp3', { headers: { Range: 'bytes=0-100' } })
      return {
        files: keys.length,
        fullStatus: track?.status,
        fullSize: (await track?.arrayBuffer())?.byteLength,
        rangeStatus: audio.status,
        bytes: (await audio.arrayBuffer()).byteLength,
      }
    })
    console.log(active, cache)
    assert.ok(cache.files > 36)
    assert.equal(cache.fullStatus, 200)
    assert.equal(cache.fullSize, fs.statSync('dist/audio/show.mp3').size)
    assert.equal(cache.rangeStatus, 206)
    assert.equal(cache.bytes, 101)
    await page.context().setOffline(true)
    await page.reload()
    console.log('Reload', await page.title(), await page.evaluate(() => document.body.innerText))
    await page.waitForSelector('.main')
    await page.evaluate(() => document.fonts.ready)
    console.log('play')
    await page.click('[data-action=play]')
    await page.waitForSelector('.gauge')
    await page.keyboard.down('x')
    await page.waitForFunction(() => {
      const bar = document.querySelector('.gauge i')
      return bar && bar.style.transform !== 'scaleX(1)'
    })
    const fps = await page.evaluate(async () => {
      const ts = []
      do {
        ts.push(await new Promise((resolve) => requestAnimationFrame(resolve)))
      } while (ts.at(-1) - ts[0] < 2300)
      return (((ts.length - 1) * 1000) / (ts.at(-1) - ts[0])).toFixed(1)
    })
    console.log(renderer, 'offline. rAF/s in headless browser:', fps)
    await page.screenshot({ path: 'test-output/' + renderer + '.jpg', quality: 92 })
    await page.context().setOffline(false)
    await page.close()
  }
  assert.deepEqual(issues, [])
  console.log('PASS')
} finally {
  await browser.close()
  await server.close()
}
