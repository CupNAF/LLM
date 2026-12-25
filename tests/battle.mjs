import { chromium } from 'playwright'
import { createServer } from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const out = 'test-output'
fs.mkdirSync(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5183, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const issues = []
const web = 'http://127.0.0.1:5183/'
async function open(w, h, mobile = false) {
  const page = await browser.newPage({
    viewport: { width: w, height: h },
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.setDefaultTimeout(15500)
  page.on('pageerror', (e) => {
    issues.push(e.stack)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push([r.status(), r.url()])
  })
  await page.goto(web + '?canvas')
  await page.locator('.main').waitFor()
  await page.evaluate(() => document.fonts.ready)
  return page
}
const act = (page, x) =>
  page
    .locator('[data-action=' + x + ']:visible')
    .last()
    .click()
const shot = async (page, name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
const battle = async (page) => page.waitForFunction(() => window.game.scene.isActive('Battle'))
const playing = async (page) =>
  page.waitForFunction(() => window.game.scene.getScene('Battle').mode === 'play')
const read = (page) =>
  page.evaluate(() => {
    const s = game.scene.getScene('Battle'),
      p = s.p
    return {
      mode: s.mode,
      hp: p.hp,
      damage: 1000 - s.b.hp,
      x: p.x,
      y: p.y,
      cd: p.cooldown,
      phase: s.b.phase,
      time: s.elapsed,
      charge: p.charge,
      parry: p.parries,
      beam: p.beam,
    }
  })
try {
  const page = await open(1440, 810)
  await page.locator('.logo').evaluate((img) => img.decode())
  await shot(page, 'menu')
  await act(page, 'credits')
  await act(page, 'back')
  await act(page, 'help')
  await act(page, 'back')
  await act(page, 'sound')
  await act(page, 'sound')
  await act(page, 'settings')
  await page.locator('input[name=music]').fill('32')
  await act(page, 'vibration')
  await page.waitForTimeout(330)
  await shot(page, 'settings')
  await act(page, 'back')
  await page.reload()
  await act(page, 'settings')
  assert.equal(await page.inputValue('input[name=music]'), '32')
  assert.equal(await page.textContent('[data-action=vibration]'), 'OFF')
  await act(page, 'back')
  await act(page, 'play')
  await battle(page)
  assert.equal(await page.locator('.skip').count(), 0)
  await playing(page)
  await page.keyboard.down('x')
  await page.keyboard.down('ArrowUp')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => game.scene.getScene('Battle').p.x > 615)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.press('Space')
  await page.waitForFunction(() => game.scene.getScene('Battle').p.y < 800)
  await page.keyboard.press('Shift')
  await page.waitForFunction(() => game.scene.getScene('Battle').p.cooldown > 0)
  await page.keyboard.up('ArrowUp')
  await page.waitForFunction(() => game.scene.getScene('Battle').b.hp < 998)
  await page.keyboard.up('x')
  console.log('Keyboard', await read(page))
  await page.keyboard.press('Escape')
  await page.locator('[data-action=resume]').waitFor()
  const frozen = await read(page)
  await act(page, 'settings')
  await act(page, 'back')
  assert.equal((await read(page)).time, frozen.time)
  await act(page, 'resume')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await act(page, 'restart')
  await playing(page)
  await page.waitForFunction(() => game.scene.getScene('Battle').p.hp === 3)
  await act(page, 'pause')
  await act(page, 'home')
  await act(page, 'play')
  await battle(page)
  console.log('Before skip', await read(page))
  await act(page, 'skip')
  await playing(page)
  console.log('Intro, skip, menus, pause, restart OK')
  const checks = await page.evaluate(() => {
    const s = game.scene.getScene('Battle'),
      p = s.p,
      shots = s.shots,
      k = s.keys
    const get = () => ({
      hp: p.hp,
      parries: p.parries,
      charge: p.charge,
      beam: p.beam,
      vy: p.vy,
      boss: s.b.hp,
    })
    p.grounded = false
    p.y = 735
    shots.spawn('note', p.x + 95, p.y - 78, 0, 0)
    k.press('jump', 'jump')
    s.tick()
    k.release('jump')
    const blue = get()
    shots.clear()
    shots.spawn('pink', p.x + 95, p.y - 78, 0, 0)
    k.press('jump', 'jump')
    s.tick()
    k.release('jump')
    const pink = get()
    p.gain(100)
    k.press('super', 'super')
    s.tick()
    k.release('super')
    const beam = get()
    p.safe = 0
    p.beam = 0
    for (let i = 0; i < 5; i++) shots.spawn('note', p.x, p.y - 74, 0, 0)
    s.tick()
    return { blue, pink, beam, after: get() }
  })
  console.log('Parry, beam and damage', checks)
  assert.equal(checks.blue.parries, 0)
  assert.equal(checks.pink.parries, 1)
  assert.ok(checks.pink.vy < 0 && checks.pink.charge > 0)
  assert.ok(checks.beam.beam > 0 && checks.beam.boss < 1000 && checks.beam.charge === 0)
  assert.equal(checks.after.hp, 2)
  await page.evaluate(() => {
    const s = game.scene.getScene('Battle')
    // Advance the same fixed-step simulation. No key presses, damage is from the actual patterns.
    for (let i = 0; i < 3000 && s.mode !== 'result'; i++) s.tick()
  })
  await page.waitForSelector('.results')
  await page.waitForTimeout(350)
  assert.match(await page.textContent('.results'), /YOU DIED/)
  await shot(page, 'defeat')
  await act(page, 'retry')
  await playing(page)
  const summary = await page.evaluate(() => {
    const s = game.scene.getScene('Battle'),
      p = s.p,
      b = s.b,
      k = s.keys
    const attacks = {},
      phases = [],
      seen = new Set(),
      problems = []
    // Test every pattern against a moving invulnerable target, then let shots and supers take the boss down.
    for (let i = 0; i < 60 * 230 && s.mode === 'play'; i++) {
      p.safe = 0.15
      if (i % 300 === 0) {
        k.release('move')
        k.press('move', p.x < 960 ? 'right' : 'left')
      }
      if (i % 300 === 89) k.release('move')
      if (i === 0) k.press('fire', 'fire')
      if (p.charge >= 100) {
        k.press('beam', 'super')
        k.release('beam')
      }
      if (i % 240 === 70) {
        k.press('jump', 'jump')
        k.release('jump')
      }
      s.tick()
      if (i % 8 === 0) s.renderFrame()
      if (!Number.isFinite(p.x + p.y + b.hp + b.mouth.x + b.mouth.y)) problems.push(i)
      if (!phases.includes(b.phase)) phases.push(b.phase)
      for (const item of s.shots.pool) if (item.image.visible) seen.add(item.kind)
      if (s.attacks.time >= 0) (attacks[b.phase] ??= new Set()).add(s.attacks.current)
    }
    const result = {
      phases,
      attacks: Object.values(attacks).map((a) => [...a]),
      seen: [...seen],
      problems,
      time: s.elapsed,
      mode: s.mode,
      damage: 1000 - b.hp,
    }
    for (let i = 0; i < 190 && s.mode === 'won'; i++) {
      s.tick()
      if (i % 4 === 0 && s.mode === 'won') s.renderFrame()
    }
    return result
  })
  console.log('Battle', summary)
  assert.deepEqual(summary.phases, [1, 2, 3])
  assert.equal(summary.mode, 'won')
  assert.equal(summary.problems.length, 0)
  for (const key of ['slam', 'sweep', 'notes', 'double', 'mic', 'stars', 'triple', 'combo'])
    assert.ok(summary.attacks.flat().includes(key), key)
  for (const key of ['shot', 'wave', 'star', 'note', 'pink']) assert.ok(summary.seen.includes(key), key)
  await page.waitForSelector('.results')
  await page.waitForTimeout(320)
  assert.match(await page.textContent('.results'), /KNOCKOUT!/)
  await shot(page, 'victory')
  await act(page, 'home')
  await page.waitForSelector('.main')
  await page.close()
  const mobile = await open(844, 390, true)
  await act(mobile, 'play')
  await battle(mobile)
  await mobile.evaluate(() => game.scene.getScene('Battle').begin())
  const client = await mobile.context().newCDPSession(mobile)
  const points = await mobile.evaluate(() =>
    ['right', 'fire', 'jump'].map((key, id) => {
      const r = document.querySelector('[data-key=' + key + ']').getBoundingClientRect()
      return { id: id + 1, x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }),
  )
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points })
  await mobile.waitForFunction(() => {
    const { p, keys } = game.scene.getScene('Battle')
    return p.y < 800 && p.x > 450 && ['jump', 'fire', 'right'].every((k) => keys.down(k))
  })
  console.log('3 touches', await read(mobile))
  await shot(mobile, 'mobile')
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await mobile.waitForFunction(() => !game.scene.getScene('Battle').keys.held.size)
  for (const [width, height] of [
    [568, 320],
    [1024, 768],
    [1600, 720],
  ]) {
    await mobile.setViewportSize({ width, height })
    await mobile.waitForTimeout(120)
    assert.ok(
      await mobile.evaluate(() =>
        [...document.querySelectorAll('.pad,.status,.gauge')].every((e) => {
          const b = e.getBoundingClientRect()
          return b.x >= 0 && b.y >= 0 && b.right <= innerWidth && b.bottom <= innerHeight
        }),
      ),
    )
  }
  await mobile.setViewportSize({ width: 390, height: 844 })
  await mobile.waitForSelector('#rotate')
  await mobile.setViewportSize({ width: 844, height: 390 })
  await act(mobile, 'resume')
  await mobile.close()
  assert.deepEqual(issues, [])
  console.log('PASS')
} finally {
  await browser.close()
  await server.close()
}
