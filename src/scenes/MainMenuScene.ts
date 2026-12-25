import { asset } from '../assets'
import Phaser from 'phaser'
import { Stage } from './Stage'
import { save } from '../systems/SaveManager'
import { sound } from '../systems/AudioManager'
import { actions, btn, card, guide, icon, panel, round, ui } from '../ui'
export class MainMenuScene extends Phaser.Scene {
  stage!: Stage
  hero!: Phaser.GameObjects.Image
  constructor() {
    super('MainMenu')
  }
  create() {
    this.stage = new Stage(this, true)
    sound.music('menu')
    this.add.image(475, 883, 'shade').setDisplaySize(521, 86)
    this.add.image(496, 590, 'glow').setScale(4.2).setAlpha(0.43).setBlendMode('ADD')
    this.hero = this.add.image(464, 938, 'host').setOrigin(0.5, 1).setScale(1.71)
    const marks = this.add.image(705, 326, 'marks').setScale(1.6)
    this.tweens.add({
      targets: marks,
      scale: 1.85,
      duration: 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
    for (const [x, y, s] of [
      [225, 407, 0.64],
      [694, 700, 0.48],
      [276, 733, 0.42],
      [614, 215, 0.3],
      [781, 493, 0.38],
      [1597, 807, 0.44],
      [824, 700, 0.48],
    ]) {
      const o = this.add.image(x, y, 'spark').setScale(s)
      this.tweens.add({
        targets: o,
        scale: s * 0.3,
        angle: 16,
        alpha: 0.4,
        yoyo: true,
        duration: ((x * 3) % 700) + 550,
        ease: 'Sine.easeInOut',
        repeat: -1,
      })
    }
    ui.innerHTML = `<img class="logo" src="${asset('art/logo.png')}" alt="FNAF: Midnight Mayhem"><nav class="main">
     ${btn('PLAY', 'play', 'play', true)}${btn('SETTINGS', 'settings', 'settings')}${btn('CREDITS', 'credits', 'star')}</nav>
     <div class="corner">${round('help', 'help')}${round('sound', save.data.muted ? 'mute' : 'audio')}</div><span class="version">DEMO v0.1</span>`
    const close = () => {
      panel.innerHTML = ''
    }
    const info = (title: string, html: string) => {
      panel.innerHTML = card(title, html + btn('BACK', 'back', undefined, true))
      actions(panel, { back: close })
    }
    const play = () => {
      ui.innerHTML = ''
      this.scene.start('Battle', { quick: false })
    }
    actions(ui, {
      play,
      settings: () => this.scene.launch('Settings'),
      credits: () =>
        info(
          'CREDITS',
          `<p><strong>MIDNIGHT MAYHEM</strong><br>A fan game by CupNAF &amp; Codex</p><p>Art direction &amp; reference art supplied by CupNAF<br>Original music by OpenAI Sound<br>Built with Phaser</p><p>Five Nights at Freddy’s © Scott Cawthon<br>Unofficial fan project</p>`,
        ),
      help: () => info('HOW TO PLAY', guide),
      sound: () => {
        save.set('muted', !save.data.muted)
        sound.refresh()
        ui.querySelector('[data-action=sound]')!.innerHTML = icon(save.data.muted ? 'mute' : 'audio')
      },
    })
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat || this.scene.isActive('Settings')) return
      if (e.code === 'Escape') close()
      if (e.code === 'Enter' && !panel.firstChild && !(e.target instanceof HTMLButtonElement)) play()
    })
  }
  update(time: number) {
    const t = Math.floor(time * 0.016) / 16
    this.stage.tick(t)
    const b = Math.sin(3.9 * t)
    this.hero.setScale(1.71 - 0.017 * b, 1.71 + 0.033 * b).setAngle(b * 1.4)
  }
}
