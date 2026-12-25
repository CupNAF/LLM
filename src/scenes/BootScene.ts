import { asset } from '../assets'
import Phaser from 'phaser'
import parts from '../game/parts.json'
import { ui } from '../ui'
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }
  create() {
    this.scene.start('Preload')
  }
}
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload')
  }
  preload() {
    const bar = ui.querySelector('progress')!
    this.load.on('progress', (n: number) => (bar.value = n))
    this.load.on('loaderror', (file: Phaser.Loader.File) => console.error('Load error', file.key))
    for (const name of [
      ...Object.keys(parts),
      'stage',
      'left',
      'right',
      'rail',
      'host',
      'smile',
      'face',
      'marks',
      'glove',
    ])
      this.load.image(name, asset('art/' + name + '.webp'))
    for (const name of ['spark', 'star', 'wave', 'mic', 'glow', 'shade', 'warning', 'note', 'pink'])
      this.load.image(name, asset('art/' + name + '.png'))
    this.load.atlas('actors', asset('art/actors.png'), asset('art/actors.json'))
  }
  create() {
    this.scene.start('MainMenu')
  }
}
