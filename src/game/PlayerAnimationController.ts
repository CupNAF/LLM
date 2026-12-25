import Phaser from 'phaser'
import { PlayerController } from './PlayerController'
import { BALANCE as B, clamp } from './balance'
export class PlayerAnimationController {
  view: Phaser.GameObjects.Image
  shade: Phaser.GameObjects.Image
  glove: Phaser.GameObjects.Image
  ghost: Phaser.GameObjects.Image
  constructor(scene: Phaser.Scene) {
    this.shade = scene.add.image(0, B.floor, 'shade').setDisplaySize(146, 32).setDepth(24)
    this.view = scene.add.image(0, 0, 'actors', 'idle0').setOrigin(0.5, 1).setDepth(29)
    this.glove = scene.add.image(0, 0, 'glove').setOrigin(0.11, 0.62).setDepth(30)
    this.ghost = scene.add.image(0, 0, 'actors', 'ghost2').setDepth(31).setScale(2).setVisible(false)
  }
  draw(p: PlayerController, t: number) {
    const a = p.stateTime,
      n = Math.floor(a * 16),
      running = 'run' + (n % 12),
      shoot = 'shoot' + ((n % 5) + 1)
    let key = 'idle' + (Math.floor(a * 9) % 8),
      angle = 0,
      s = 1.94,
      dy = 0,
      squash = 0
    switch (p.state) {
      case 'run':
        key = running
        dy = -Math.abs(Math.sin(a * 8)) * 5
        break
      case 'shoot':
        key = p.aim ? 'idle5' : shoot
        angle = -p.aim * 6
        break
      case 'runShoot':
        key = running
        angle = -p.aim * 5
        break
      case 'jumpShoot':
        key = p.vy < 0 ? 'jump2' : 'jump4'
        angle = -4 - p.aim * 4
        break
      case 'jump':
        key = p.vy < -640 ? 'jump2' : 'jump3'
        angle = a * 40
        break
      case 'fall':
        key = 'jump4'
        angle = 10
        break
      case 'land':
        key = 'jump5'
        squash = 0.13
        break
      case 'dash':
        key = 'dash' + (n % 5)
        s = 2.24
        dy = -16
        break
      case 'hurt':
        key = 'hurt' + Math.min(n, 3)
        dy = -18 * Math.sin(a * 10)
        break
      case 'parry':
        key = 'parry' + Math.min(4, n)
        angle = n * 11 - 24
        break
      case 'death':
        key = 'death' + Math.min(6, Math.floor(a * 8))
        dy = -Math.sin(Math.min(1, a * 1.65) * Math.PI) * 117
        break
      case 'victory':
        key = n % 12 < 5 ? 'parry1' : 'jump3'
        dy = -Math.abs(Math.sin(a * 5)) * 132
        break
      default:
        squash = Math.sin(t * 5) * 0.021
    }
    const inv = p.safe > 0 && p.hurt <= 0 && !p.beam
    this.view
      .setFrame(key)
      .setPosition(p.x, p.y + dy)
      .setFlipX(p.face < 0)
      .setAngle(angle * p.face)
      .setScale(s * (1 + squash), s * (1 - squash))
      .setAlpha(inv && Math.floor(t * 14) % 2 ? 0.46 : 1)
    const extend = (p.state === 'shoot' && p.aim > 0) || p.state === 'runShoot' || p.state === 'jumpShoot'
    this.glove
      .setVisible(extend)
      .setScale(p.face * (p.recoil > 0 ? 2.45 : 2.2), 2.15)
      .setAlpha(this.view.alpha)
      .setPosition(p.x + p.face * (p.aim > 1 ? 31 : 12), p.y - 64 + dy)
      .setRotation(-p.face * p.aim)
    this.shade.x = p.x
    this.shade.alpha = clamp(1 - (B.floor - p.y) / 400, 0.25, 0.91)
    if (p.state === 'death' && a > 0.66)
      this.ghost
        .setVisible(true)
        .setFrame('ghost' + Math.min(2, Math.floor((a - 0.66) * 5)))
        .setPosition(p.x + Math.sin(a * 7) * 35, p.y - 52 - (a - 0.66) * 285)
        .setAlpha(clamp(2.4 - a, 0, 1))
  }
}
