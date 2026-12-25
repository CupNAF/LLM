import Phaser from 'phaser'
import { save } from '../systems/SaveManager'
export class Stage {
  left: Phaser.GameObjects.Image
  right: Phaser.GameObjects.Image
  bulbs: Phaser.GameObjects.Image[]
  red: Phaser.GameObjects.Rectangle
  constructor(scene: Phaser.Scene, menu = false) {
    scene.cameras.main.setZoom(scene.scale.height / 1080).centerOn(960, 540)
    scene.add.image(960, 540, 'stage').setDisplaySize(1920, 1080).setDepth(-10)
    if (menu) scene.add.rectangle(960, 540, 1920, 1080, 0x220914, 0.32).setDepth(-9)
    this.red = scene.add.rectangle(960, 540, 1920, 1080, 0xca130f, 0).setDepth(10)
    this.left = scene.add
      .image(0, 0, 'left')
      .setOrigin(0)
      .setScale(1920 / 1672)
      .setDepth(9)
    this.right = scene.add
      .image(1920, 0, 'right')
      .setOrigin(1, 0)
      .setScale(1920 / 1672)
      .setDepth(9)
    this.bulbs = [
      [15, 831],
      [151, 850],
      [328, 865],
      [529, 876],
      [733, 884],
      [944, 883],
      [1148, 877],
      [1337, 866],
      [1514, 848],
      [1656, 830],
    ].map(([x, y]) =>
      scene.add
        .image(x * 1.148, y * 1.148, 'glow')
        .setScale(0.9)
        .setDepth(12)
        .setBlendMode(Phaser.BlendModes.ADD),
    )
  }
  tick(t: number, phase = 1) {
    this.left.angle = 0.38 * Math.sin(t * 1.24) - 0.26
    this.right.angle = 0.37 * Math.sin(t * 1.24 + 0.4) + 0.26
    this.bulbs.forEach(
      (v, i) => (v.alpha = 0.58 + 0.27 * Math.sin(t * 4 + i * 0.9) + Math.random() * 0.003 * save.data.film),
    )
    const flicker = save.data.film * 0.00027 * Math.random()
    this.red.fillAlpha = (phase === 3 ? 0.17 + Math.sin(t * 7) * 0.035 : 0) + flicker
  }
}
