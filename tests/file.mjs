import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
fs.mkdirSync('test-output', { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } })
  const issues = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 110))
      issues.push(m.text().slice(0, 110))
    }
  })
  page.on('pageerror', (e) => {
    issues.push(e.stack)
    console.error(e)
  })
  page.on('request', (req) => {
    if (req.url().startsWith('http')) issues.push(req.url())
  })
  await page.setContent(fs.readFileSync('release/Midnight-Mayhem.html', 'utf8'))
  await page.locator('.main').waitFor({ timeout: 18000 })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-output/standalone.jpg', quality: 94 })
  console.log('Offline menu OK')
  await page.click('[data-action=play]')
  await page.waitForSelector('.gauge', { timeout: 45000 })
  await page.keyboard.down('x')
  await page.waitForFunction(() => {
    const bar = document.querySelector('.gauge i')
    return bar && bar.style.transform !== 'scaleX(1)'
  })
  await page.screenshot({ path: 'test-output/file-battle.jpg', quality: 94 })
  assert.deepEqual(issues, [])
  console.log('Offline single-file battle PASS')
} finally {
  await browser.close()
}
