import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('test-output', { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/?canvas')
  await page.waitForSelector('.main')
  await page.evaluate(() => document.fonts.ready)
  await page.click('[data-action=play]')
  await page.waitForSelector('.gauge')
  await page.keyboard.down('x')
  await page.waitForTimeout(1480)
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(590)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(3650)
  await page.keyboard.down('ArrowLeft')
  await page.keyboard.press('Space')
  await page.waitForTimeout(335)
  await page.screenshot({ path: 'test-output/battle.jpg', quality: 94 })
} finally {
  await browser.close()
}
