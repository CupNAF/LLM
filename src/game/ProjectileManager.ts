import Phaser from 'phaser'
import { CollisionManager } from './CollisionManager'
import { BALANCE as B, clamp } from './balance'
import type { PlayerController } from './PlayerController'
import type { EffectsManager } from '../systems/EffectsManager'
import { sound } from '../systems/AudioManager'
type Kind = 'shot' | 'note' | 'pink' | 'star' | 'wave'
type Shot = {
  image: Phaser.GameObjects.Image
  kind: Kind
  t: number
  vx: number
  vy: number
  gravity: number
  radius: number
}
export class ProjectileManager {
  pool: Shot[] = []
  private rays: Phaser.GameObjects.Graphics
  private flash: Phaser.GameObjects.Image
  constructor(
    scene: Phaser.Scene,
    private fx: EffectsManager,
  ) {
    this.rays = scene.add.graphics().setDepth(27)
    this.flash = scene.add.image(0, 0, 'spark').setVisible(false).setDepth(30)
    for (let i = 0; i < 64; i++) {
      const image = scene.add.image(0, 0, 'note').setVisible(false)
      this.pool.push({ image, kind: 'note', t: 0, vx: 0, vy: 0, gravity: 0, radius: 0 })
    }
  }
  spawn(kind: Kind, x: number, y: number, vx: number, vy: number, gravity = 0) {
    const s = this.pool.find((v) => !v.image.visible)
    if (!s) return
    const scale = { shot: 1.04, note: 0.82, pink: 0.89, star: 1, wave: 0.85 }[kind]
    const radius = { shot: 13, note: 35, pink: 39, star: 42, wave: 51 }[kind]
    Object.assign(s, { kind, t: 0, vx, vy, gravity, radius })
    s.image
      .setVisible(true)
      .setPosition(x, y)
      .setDepth(kind === 'shot' ? 26 : 28)
      .setTexture(kind === 'shot' ? 'actors' : kind, kind === 'shot' ? 'shot2' : undefined)
      .setScale(scale)
      .setAngle(0)
      .setFlipX(kind === 'wave' && vx < 0)
  }
  shoot(p: PlayerController, a: number) {
    const x = p.x + Math.cos(a) * 58 + (p.aim > 1 ? 29 * p.face : 0),
      y = p.y - 71 + Math.sin(a) * 54
    this.spawn('shot', x, y, Math.cos(a) * B.shotSpeed, Math.sin(a) * B.shotSpeed)
    this.flash.setPosition(x, y)
    sound.play('shot')
  }
  parry(p: PlayerController) {
    for (const s of this.pool) {
      const o = s.image
      if (o.visible && s.kind === 'pink' && CollisionManager.parry(p, o.x, o.y)) {
        o.visible = false
        this.fx.burst(o.x, o.y, 8, 0.7)
        return true
      }
    }
    return false
  }
  clear(enemyOnly = false) {
    for (const s of this.pool) if (!enemyOnly || s.kind !== 'shot') s.image.visible = false
    if (!enemyOnly) {
      this.rays.clear()
      this.flash.visible = false
    }
  }
  tick(dt: number, p: PlayerController, target: { x: number; y: number }, hit: (n: number) => void) {
    this.flash.setVisible(p.recoil > 0).setScale(p.recoil * 9)
    this.rays.clear()
    if (p.beam > 0) {
      const w = Math.min(1, p.beam * 5) * (0.87 + Math.random() * 0.2)
      for (const [size, color, alpha] of [
        [152, 0xff2075, 0.4],
        [102, 0xff50a1, 0.87],
        [63, 0xffe994, 1],
        [38, 0xffffff, 1],
      ]) {
        this.rays.lineStyle(size * w, color, alpha).lineBetween(p.x, p.y - 94, target.x, target.y)
      }
      hit((B.superDamage * dt) / 1.04)
    }
    for (const s of this.pool) {
      const o = s.image
      if (!o.visible) continue
      s.t += dt
      s.vy += s.gravity * dt
      if (s.kind === 'shot') {
        // Initial direction is manual. Bend the shot into the background plane.
        const dx = target.x - o.x,
          dy = target.y - o.y,
          d = Math.hypot(dx, dy)
        if (d < 112) {
          o.visible = false
          hit(B.damage)
          p.gain(B.charge)
          sound.play('hit')
          this.fx.burst(o.x, o.y, 3, 0.36)
          continue
        }
        const blend = clamp((s.t - 0.063) * 2, 0, 0.24)
        s.vx += ((B.shotSpeed * dx) / d - s.vx) * blend
        s.vy += ((B.shotSpeed * dy) / d - s.vy) * blend
        o.rotation = Math.atan2(s.vy, s.vx)
      } else {
        if (s.kind === 'star') o.rotation = s.t * 4
        if (s.kind === 'note' || s.kind === 'pink') o.rotation = Math.sin(s.t * 9) * 0.26
        if (CollisionManager.projectile(p, o.x, o.y, s.radius)) {
          if (p.damage()) this.fx.burst(o.x, o.y, 4, 0.5)
          o.visible = false
          continue
        }
      }
      o.x += s.vx * dt
      o.y += s.vy * dt
      if (o.y > 1180 || o.y < -320 || o.x < -370 || o.x > 2290 || s.t > 5) o.visible = false
    }
  }
}
