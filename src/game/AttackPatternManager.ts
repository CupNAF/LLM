import Phaser from 'phaser'
import { BALANCE as B, clamp, ease, mix, Side } from './balance'
import type { ProjectileManager } from './ProjectileManager'
import type { FreddyBossController } from './FreddyBossController'
import type { PlayerController } from './PlayerController'
import { CollisionManager } from './CollisionManager'
import { sound } from '../systems/AudioManager'
import type { EffectsManager } from '../systems/EffectsManager'

export const patterns = {
  1: ['slam', 'notes', 'sweep', 'notes', 'slam', 'sweep'],
  2: ['double', 'stars', 'mic', 'notes', 'sweep', 'slam'],
  3: ['triple', 'mic', 'combo', 'sweep', 'double', 'notes', 'stars'],
} as const
type Move = (typeof patterns)[1 | 2 | 3][number]
type Mark = { x: number; width: number; level: number; side?: Side }
export class AttackPatternManager {
  current: Move = 'slam'
  time = 0
  index = 0
  duration = 0
  side: Side = 0
  private locks = new Map<number, number>()
  private done = new Set<number>()
  private marks: Mark[] = []
  private ink: Phaser.GameObjects.Graphics
  private warnings: Phaser.GameObjects.Image[] = []
  constructor(
    scene: Phaser.Scene,
    private b: FreddyBossController,
    private p: PlayerController,
    private shots: ProjectileManager,
    private fx: EffectsManager,
  ) {
    this.ink = scene.add.graphics().setDepth(17)
    for (let i = 0; i < 8; i++)
      this.warnings.push(scene.add.image(0, 0, 'warning').setVisible(false).setDepth(19))
    this.reset()
  }
  reset() {
    this.index = 0
    this.time = -1.24
    this.duration = 0
    this.b.mic = 0
    this.b.hands = [this.b.home(0), this.b.home(1)]
    this.ink.clear()
    this.warnings.forEach((o) => (o.visible = false))
    this.shots.clear(true)
  }
  start(move: Move) {
    this.current = move
    this.time = 0
    this.side = this.p.x < 960 ? 0 : 1
    this.done.clear()
    this.locks.clear()
    const rest = [0, 1.56, 1.04, 0.74][this.b.phase]
    this.duration =
      {
        slam: 1.9,
        double: 2.99,
        triple: 3.58,
        sweep: 3.28,
        notes: 3.78,
        stars: 3.89,
        mic: 5.38,
        combo: 4.19,
      }[move] + rest
  }
  private once(id: number, t: number, fn: () => void) {
    if (t >= 0 && !this.done.has(id)) {
      this.done.add(id)
      fn()
    }
  }
  private renderMarks() {
    this.ink.clear()
    this.warnings.forEach((v, i) => {
      const m = this.marks[i]
      if (!m) {
        v.visible = false
        return
      }
      const { x, width: w, level: q } = m
      const g = this.ink
      if (m.side === undefined) {
        g.fillStyle(0xdb161a, 0.29 + q * 0.32).fillRoundedRect(x - w / 2, B.floor - 38, w, 75, 30)
        g.lineStyle(6, 0xffd568, 0.91).strokeRoundedRect(x - w / 2, B.floor - 38, w, 75, 30)
        g.fillStyle(0xffe98b, 1).fillRoundedRect(x - (w * q) / 2, B.floor + 9, w * q, 12, 6)
      } else {
        const s = m.side ? -1 : 1
        for (let j = 0; j < 4; j++) {
          const a = x + s * (66 + j * 46)
          g.lineStyle(15, 0xffcd5a, 0.55 + 0.45 * q)
            .beginPath()
            .moveTo(a - s * 22, 779)
            .lineTo(a, 809)
            .lineTo(a - s * 22, 839)
            .strokePath()
        }
      }
      v.setVisible(true)
        .setPosition(x, 804)
        .setScale(0.72 + q * 0.17 + Math.sin(this.time * 25) * 0.052)
    })
  }
  private slam(t: number, i: Side, id: number) {
    const b = this.b,
      home = b.home(i),
      h = b.hands[i],
      wind = [0, 1.15, 0.94, 0.8][b.phase]
    if (t < 0 || t > wind + 0.72) return
    if (!this.locks.has(id)) {
      const prev = this.locks.get(id - 1)
      let x = clamp(this.p.x, 190, 1730)
      if (prev !== undefined && Math.abs(prev - x) < 330) x = clamp(x + (x < 960 ? 470 : -470), 190, 1730)
      this.locks.set(id, x)
      sound.play('warning')
    }
    const x = this.locks.get(id)!,
      a = t - wind
    const lift = ease(t / 0.45),
      drop = ease((a + 0.21) / 0.21),
      back = ease((a - 0.18) / 0.5)
    h.x = mix(home.x, x, lift * (1 - back))
    h.y = mix(mix(home.y, 282, lift) + drop * 488, home.y, back)
    h.angle = (i ? 1 : -1) * lift * (1 - back) * (17 - 32 * drop)
    h.scale = 1 + 0.09 * lift * (1 - back)
    h.active = a >= -0.09 && a < 0.18
    if (a < 0) this.marks.push({ x, width: 434, level: t / wind })
    this.once(id, a, () => {
      this.fx.shake(0.024)
      this.fx.burst(x, 861, 14, 1.75, 'smoke')
      this.fx.burst(x, 844, 7, 0.55, 'star')
      sound.play('smash')
    })
  }
  private sweep(t: number) {
    const i = this.side,
      d = i ? -1 : 1,
      h = this.b.hands[i],
      home = this.b.home(i)
    const wind = 0.98,
      duration = this.b.phase === 1 ? 1.84 : this.b.phase === 2 ? 1.56 : 1.41
    const a = t - wind,
      progress = clamp(a / duration, 0, 1),
      returning = ease((a - duration) / 0.53)
    if (t > wind + duration + 0.53) return
    this.once(1, t, () => sound.play('warning'))
    if (a < 0) this.marks.push({ x: i ? 1760 : 160, width: 260, level: t / wind, side: i })
    const lift = ease(t / 0.63)
    h.x = mix(mix(home.x, i ? 2050 : -130, lift) + d * 2180 * progress, home.x, returning)
    h.y = mix(home.y, 836, lift * (1 - returning)) - Math.sin(Math.PI * returning) * 410
    h.scale = 1 - 0.32 * lift * (1 - returning)
    h.angle = -d * 58 * lift * (1 - returning)
    h.sweep = true
    h.active = a >= 0 && progress < 1
    this.once(2, a, () => sound.play('dash'))
    if (h.active && Math.floor(t * 60) % 7 === 0) this.fx.burst(h.x, 854, 1, 0.75, 'smoke')
  }
  private notes(t: number) {
    const phase = this.b.phase
    const interval = phase === 1 ? 0.79 : 0.65
    for (let j = 0; j < (phase === 3 ? 4 : 3); j++) {
      const a = t - j * interval
      const { x, y } = this.b.mouth
      if (a >= 0 && a < 0.48) this.marks.push({ x: clamp(this.p.x, 95, 1825), width: 210, level: a / 0.48 })
      this.once(20 + j, a - 0.48, () => {
        const travel = phase === 1 ? 1.21 : 1
        this.shots.spawn(
          j % 2 === 0 ? 'pink' : 'note',
          x,
          y,
          (this.p.x - x) / travel,
          (806 - y) / travel - 260 * travel,
          520,
        )
        sound.play('wave')
      })
    }
  }
  private stars(t: number, combo: boolean) {
    const b = this.b
    const h = b.hands[this.side],
      home = b.home(this.side)
    h.y = home.y - Math.sin(Math.PI * clamp(t / 0.94, 0, 1)) * 366
    this.once(30, t - 0.45, () => {
      this.fx.shake(0.011)
      sound.play('smash')
    })
    for (let j = 0; j < 2; j++) {
      const a = t - 0.36 - j * 1.58
      const key = 31 + j
      const step = 480
      if (a < 0) continue
      if (!this.locks.has(key)) {
        this.locks.set(key, clamp(this.p.x % step, 97, step - 97))
        sound.play('warning')
      }
      const offset = this.locks.get(key)!
      for (let k = 0; k < 4; k++) {
        const x = step * k + offset
        if (a < 1.38) this.marks.push({ x, width: 174, level: a / 1.38 })
        this.once(40 + j * 4 + k, a - 0.73, () => this.shots.spawn('star', x, -75, 0, 790, 1350))
      }
      if (combo)
        this.once(60 + j, a + 0.01, () => {
          // Keep a gap beside each falling star for the player.
          const { x, y } = b.mouth
          const target = Math.round((this.p.x - offset) / step) * step + offset
          this.shots.spawn('pink', x, y, (target - x) / 1.44, -114, 475)
        })
    }
  }
  private mic(t: number) {
    this.b.mic = ease(t / 0.4) * (1 - ease((t - 4.19) / 0.5))
    const fast = this.b.phase === 3
    for (let j = 0; j < (fast ? 4 : 3); j++) {
      const a = t - j * (fast ? 1.11 : 1.44)
      const side = ((this.side + j) % 2) as Side
      if (a >= 0 && a < 0.87) this.marks.push({ x: side ? 1770 : 150, width: 0, level: a / 0.87, side })
      this.once(50 + j, a - 0.87, () => {
        const vx = (side ? -1 : 1) * (fast ? 1220 : 1050)
        this.shots.spawn('wave', side ? 1990 : -70, 806, vx, 0)
        if (fast) this.shots.spawn('wave', side ? 2100 : -180, 806, vx, 0)
        sound.play('wave')
      })
    }
  }
  tick(dt: number) {
    this.time += dt
    const list = patterns[this.b.phase]
    if (this.time >= this.duration) this.start(list[this.index++ % list.length])
    this.marks.length = 0
    if (this.time < 0) return
    const t = this.time
    for (const i of [0, 1] as Side[]) {
      const hand = this.b.hands[i],
        was = hand.active
      Object.assign(hand, this.b.home(i), { hit: was && hand.hit })
    }
    switch (this.current) {
      case 'slam':
        this.slam(t, this.side, 1)
        break
      case 'double':
      case 'triple':
        this.slam(t, this.side, 1)
        this.slam(t - (this.current === 'double' ? 1.09 : 0.93), this.side ? 0 : 1, 2)
        if (this.current === 'triple') this.slam(t - 1.86, this.side, 3)
        break
      case 'sweep':
        this.sweep(t)
        break
      case 'notes':
        this.notes(t)
        break
      case 'stars':
      case 'combo':
        this.stars(t, this.current === 'combo')
        break
      case 'mic':
        this.mic(t)
        break
    }
    for (const h of this.b.hands) CollisionManager.hand(this.p, h)
    this.renderMarks()
  }
}
