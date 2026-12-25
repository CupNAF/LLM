// Fixed-step end-to-end simulation using only held keys and taps after the intro.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 5186, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  await page.goto('http://127.0.0.1:5186/?canvas')
  await page.click('[data-action=play]')
  await page.waitForFunction(() => window.game.scene.isActive('Battle'))
  const result = await page.evaluate(() => {
    const s = game.scene.getScene('Battle')
    s.begin()
    const { p, keys: k, b, attacks: a, shots } = s
    const damage = [],
      phases = [],
      moves = new Set()
    let dir = 1,
      next = 0
    k.press('fire', 'fire')
    const tap = (key) => {
      k.press(key, key)
      k.release(key)
    }
    for (let i = 0; i < 60 * 230 && s.mode === 'play'; i++) {
      if (!phases.includes(b.phase)) phases.push(b.phase)
      if (a.time >= 0) moves.add(a.current)
      if (p.charge >= 100) tap('super')
      let dx = 0
      if (a.current === 'sweep' || a.current === 'mic') {
        dx = 960 - p.x
        if (p.grounded) {
          for (const h of b.hands) if (h.active && Math.abs(h.x - p.x) < 444) tap('jump')
          for (const q of shots.pool)
            if (
              q.image.visible &&
              q.kind === 'wave' &&
              (p.x - q.image.x) / q.vx < 0.34 &&
              (p.x - q.image.x) / q.vx > 0
            )
              tap('jump')
        }
      } else if (a.current === 'notes') {
        if (p.x < 140) dir = 1
        if (p.x > 1780) dir = -1
        dx = dir * 200
      } else {
        const m = a.marks.find((v) => Math.abs(p.x - v.x) < v.width / 2 + 57)
        if (m && i >= next) {
          dir = p.x < 960 ? 1 : -1
          next = i + 25
        }
        if (i < next) dx = dir * 200
      }
      const key = dx > 8 ? 'right' : dx < -8 ? 'left' : ''
      if (!key) k.release('move')
      else if (!k.down(key)) {
        k.release('move')
        k.press('move', key)
      }
      const hp = p.hp
      s.tick()
      if (i % 3 === 0 && s.mode === 'play') s.renderFrame()
      if (p.hp < hp) damage.push({ time: Math.round(s.elapsed), move: a.current, t: a.time, x: p.x, y: p.y })
    }
    return { mode: s.mode, seconds: s.elapsed, hp: p.hp, damage, phases, moves: [...moves] }
  })
  console.log(result)
  assert.equal(result.mode, 'won')
  assert.deepEqual(result.phases, [1, 2, 3])
} finally {
  await browser.close()
  await server.close()
}
