import Phaser from 'phaser'
import { save } from './SaveManager'
type Puff = {
  view: Phaser.GameObjects.Image
  life: number
  span: number
  scale: number
  vx: number
  vy: number
  smoke: boolean
}
export class EffectsManager {
  pool: Puff[] = []
  private cursor = 0
  constructor(private scene: Phaser.Scene) {
    for (let i = 0; i < 80; i++)
      this.pool.push({
        view: scene.add.image(0, 0, 'spark').setVisible(false).setDepth(37),
        life: 0,
        span: 0,
        vx: 0,
        vy: 0,
        scale: 1,
        smoke: false,
      })
  }
  shake(n: number) {
    const intensity = save.data.shake / 100
    if (intensity) this.scene.cameras.main.shake(170, n * intensity, true)
  }
  burst(x: number, y: number, n: number, s = 0.5, key = 'spark') {
    for (let i = 0; i < n; i++) {
      const p = this.pool[this.cursor++ % this.pool.length]
      p.smoke = key === 'smoke'
      p.life = p.span = p.smoke ? 0.64 : Math.random() * 0.32 + 0.14
      p.scale = s * (0.65 + Math.random() * 0.7)
      p.vx = (Math.random() - 0.5) * 760
      p.vy = -80 - Math.random() * 420
      p.view
        .setTexture(p.smoke ? 'actors' : key, p.smoke ? 'smoke1' : undefined)
        .setPosition(x, y)
        .setAngle(0)
        .setAlpha(1)
        .setVisible(true)
        .setScale(p.scale)
    }
  }
  tick(dt: number) {
    for (const p of this.pool) {
      if (p.life <= 0) continue
      p.life -= dt
      const t = 1 - p.life / p.span,
        v = p.view
      if (p.life <= 0) {
        v.visible = false
        continue
      }
      v.x += p.vx * dt
      v.y += p.vy * dt
      p.vy += (p.smoke ? 180 : 890) * dt
      v.rotation += dt * (p.smoke ? 1 : 6)
      v.setScale(p.scale * (p.smoke ? 0.8 + t : 1 - t * 0.65)).setAlpha(Math.min(1, (1 - t) * 2.7))
      if (p.smoke) v.setFrame('smoke' + Math.min(3, Math.floor(t * 4)))
    }
  }
}
