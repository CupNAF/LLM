import Phaser from 'phaser'
import parts from './parts.json'
import type { FreddyBossController } from './FreddyBossController'
import { clamp, Side } from './balance'
const scale = 1.145
const X = (x: number) => 960 + (x - 836) * scale
const Y = (y: number) => 46 + y * scale
type Part = keyof typeof parts
export class BossAnimationController {
  torso: Phaser.GameObjects.Image
  head: Phaser.GameObjects.Container
  hat: Phaser.GameObjects.Image
  jaw: Phaser.GameObjects.Image
  eyes: Phaser.GameObjects.Image
  lids: Phaser.GameObjects.Image[] = []
  shoulders: Phaser.GameObjects.Image[] = []
  forearms: Phaser.GameObjects.Image[] = []
  arms: Phaser.GameObjects.Image[] = []
  palms: Phaser.GameObjects.Container[] = []
  fingers: Phaser.GameObjects.Image[] = []
  mic: Phaser.GameObjects.Image
  glint: Phaser.GameObjects.Image
  constructor(scene: Phaser.Scene) {
    const img = (k: Part, cx = 0, cy = 0) => {
      const [x, y, w, h] = parts[k]
      return scene.add.image(X(x + w / 2) - cx, Y(y + h / 2) - cy, k).setScale(scale)
    }
    this.torso = img('body').setDepth(-4)
    for (const i of [0, 1] as Side[]) {
      const k = i ? 'armR' : 'armL'
      const a = img(k).setDepth(-5)
      const [x, y, w, h] = parts[k]
      const x0 = i ? 1044 : 667,
        y0 = i ? 349 : 276
      a.setOrigin((x0 - x) / w, (y0 - y) / h).setPosition(X(x0), Y(y0))
      this.arms.push(a)
      this.shoulders.push(scene.add.image(0, 0, 'shoulder').setScale(1.53).setFlipX(!!i).setDepth(-6))
      this.forearms.push(scene.add.image(0, 0, k).setOrigin(0.5, 0.5).setDepth(5))
      const cx = X(i ? 1343 : 315),
        cy = Y(i ? 457 : 442)
      const palm = img(i ? 'handR' : 'handL', cx, cy)
      const finger = img(i ? 'fingerR' : 'fingerL', cx, cy)
      this.fingers.push(finger)
      this.palms.push(scene.add.container(cx, cy, [palm, finger]).setDepth(14 + i))
    }
    const cx = X(871),
      cy = Y(378)
    this.hat = img('hat', cx, cy)
    this.jaw = img('jaw', cx, cy)
    this.eyes = img('eyes', cx, cy)
    this.head = scene.add.container(cx, cy, [img('head', cx, cy), this.jaw, this.eyes, this.hat]).setDepth(-2)
    for (const i of [0, 1]) {
      const lid = scene.add.image(0, 0, 'lid').setFlipX(!!i)
      this.head.add(lid)
      this.lids.push(lid)
    }
    scene.add.image(960, 707, 'rail').setDisplaySize(1630, 23).setDepth(3)
    this.mic = scene.add.image(0, 0, 'mic').setDepth(6).setAngle(17).setScale(0.75)
    this.glint = scene.add.image(0, 0, 'glow').setBlendMode('ADD').setDepth(4)
  }
  draw(b: FreddyBossController, t: number, px: number, offset = 0, show = 0, broken = false) {
    const f = Math.floor(t * 20) / 20,
      look = clamp((px - 960) / 900, -1, 1)
    const breath = Math.sin(f * 3.1)
    const jitter = broken ? 16 : b.phase === 3 ? 4 : 0
    const y = offset + jitter * Math.sin(f * 31)
    this.torso
      .setY(Y(414) + y + breath * 3)
      .setScale(scale * (1.035 + breath * 0.007), scale * (1.03 - breath * 0.014))
    this.head
      .setPosition(X(871) + look * 28 + Math.sin(f * 2.7) * 7, Y(378) + y + breath * 8 - b.flash * 108)
      .setAngle(look * 4 + Math.sin(f * 2.3) * 2 + jitter * Math.cos(f * 27) * 0.62 - (b.phase - 1) * 3)
    this.hat.angle = breath * 1.65
    this.jaw.y = Y(405.5) - Y(378) + Math.abs(Math.sin(f * 6)) * 5 + show * 7 + (b.phase - 1) * 2
    this.eyes.setScale(scale * (1 + 0.013 * b.phase), scale * (1 + 0.026 * b.phase))
    this.eyes.x = X(903.5) - X(871) + look * 6
    this.eyes.y = Y(215) - Y(378) + Math.sin(f * 1.7) * 3
    this.lids.forEach((v, i) => {
      const blink = f % 3.8 < 0.12
      v.setPosition(this.eyes.x + (i ? 56 : -60), this.eyes.y + (i ? 39 : 1))
        .setAngle(i ? 8 : 6)
        .setScale(i ? 0.93 : 1.04, 1.08)
        .setVisible(blink)
    })
    this.glint
      .setPosition(this.head.x, this.head.y - 50)
      .setAlpha(b.flash * 7)
      .setScale(2.4)
    b.mouth.x = this.head.x - 37
    b.mouth.y = this.head.y + 17
    this.mic
      .setVisible(b.mic > 0)
      .setPosition(b.mouth.x + 122, b.mouth.y + 260 - b.mic * 199)
      .setAlpha(b.mic)
    for (const i of [0, 1] as Side[]) {
      const h = b.hands[i],
        dir = i ? 1 : -1
      const x = h.x + Math.sin(f * 2 + i) * 6,
        hy = h.y + y + Math.sin(f * 3 + i * 2) * 9 - show * 105
      this.palms[i]
        .setPosition(x, hy)
        .setAngle(h.angle + dir * (show * 15 + breath * 2))
        .setScale(h.scale * (1 + show * 0.12))
      const a = this.arms[i],
        ax = X(i ? 1010 : 703),
        ay = Y(i ? 352 : 300) + y
      const dx = x - ax,
        dy = hy - ay,
        dist = Math.hypot(dx, dy)
      this.shoulders[i].setPosition(ax + dir * 56, ay + 31).setAngle(i ? -16 : 16)
      const reach = clamp(dist * 0.59, 215, 470)
      const ex = ax + (dx / dist) * reach,
        ey = ay + (dy / dist) * reach
      const angle = Math.atan2(dy * dir, dx * dir)
      const foreground = h.sweep || hy > 647 + y
      const arm = this.forearms[i]
      arm.setDepth(foreground ? 5 : -5)
      arm.setPosition((ex + x) * 0.5, (ey + hy) * 0.5)
      arm.setRotation(angle - dir * 0.3)
      arm.setScale(clamp((dist - reach + 195) / 299, 0.76, 4), foreground ? 0.96 : 1.04)
      arm.visible = dist > 567 || foreground
      a.setPosition(ax, ay)
      a.rotation = Math.atan2(dy * dir, dx * dir) - dir * (i ? 0.337 : 0.44)
      a.setScale(scale * clamp(dist / (i ? 355 : 400), 0.91, 1.62), scale * 1.1)
      this.fingers[i].angle = 2 * Math.sin(5 * f + i)
      this.fingers[i].y = scale * (i ? -14.5 : -13.5) + 2 * Math.sin(4 * f + i)
    }
  }
}
