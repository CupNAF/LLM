import Phaser from 'phaser'
import { save } from '../systems/SaveManager'
import { sound } from '../systems/AudioManager'
import { actions, btn, card, icon, panel, ui } from '../ui'
type ScreenDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }
type ScreenEl = HTMLElement & { webkitRequestFullscreen?: () => void }
export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings')
  }
  create() {
    const sliders = {
      music: 'Music',
      sfx: 'Sound effects',
      shake: 'Screen shake',
      film: 'Film grain',
      buttons: 'Button size',
    }
    const d = document as ScreenDoc,
      el = d.documentElement as ScreenEl
    const full = () => d.fullscreenElement || d.webkitFullscreenElement
    panel.innerHTML = card(
      'SETTINGS',
      Object.entries(sliders)
        .map(
          ([key, title]) =>
            `<label>${title}<input type="range" min="${key === 'buttons' ? 75 : 0}" max="${key === 'buttons' ? 120 : 100}" value="${save.data[key as keyof typeof sliders]}" name="${key}"><output></output></label>`,
        )
        .join('') +
        `<label>Vibration<button class="toggle" data-action="vibration"></button></label>
   <label>Fullscreen<button class="toggle" data-action="fullscreen"></button></label>` +
        btn('BACK', 'back', undefined, true),
      'options',
    )
    const update = () => {
      panel.querySelector('[data-action=vibration]')!.textContent = save.data.vibration ? 'ON' : 'OFF'
      panel.querySelector('[data-action=fullscreen]')!.textContent = full()
        ? 'ON'
        : d.fullscreenEnabled || el.webkitRequestFullscreen
          ? 'OFF'
          : 'UNAVAILABLE'
    }
    update()
    d.addEventListener('fullscreenchange', update)
    d.addEventListener('webkitfullscreenchange', update)
    for (const input of panel.querySelectorAll('input')) {
      const name = input.name as keyof typeof sliders
      const draw = () => {
        input.style.setProperty(
          '--fill',
          (100 * (+input.value - +input.min)) / (+input.max - +input.min) + '%',
        )
        input.nextElementSibling!.textContent = input.value + '%'
      }
      draw()
      input.oninput = () => {
        draw()
        save.set(name, +input.value)
        if (name === 'music' || name === 'sfx') {
          save.set('muted', false)
          sound.refresh()
          const toggle = ui.querySelector('[data-action=sound]')
          if (toggle) toggle.innerHTML = icon('audio')
        }
      }
      input.onchange = () => sound.play('click')
    }
    const back = () => {
      d.removeEventListener('fullscreenchange', update)
      d.removeEventListener('webkitfullscreenchange', update)
      panel.innerHTML = ''
      if (this.scene.isActive('Battle')) this.scene.get('Battle').events.emit('settingsBack')
      this.scene.stop()
    }
    actions(panel, {
      back,
      vibration: () => {
        save.set('vibration', !save.data.vibration)
        update()
        if (save.data.vibration) navigator.vibrate?.(40)
      },
      fullscreen: async () => {
        try {
          if (full()) {
            if (d.exitFullscreen) await d.exitFullscreen()
            else d.webkitExitFullscreen?.()
          } else if (d.fullscreenEnabled) await el.requestFullscreen()
          else el.webkitRequestFullscreen?.()
        } catch {
          panel.querySelector('[data-action=fullscreen]')!.textContent = 'UNAVAILABLE'
        }
      },
    })
    this.input.keyboard?.once('keydown-ESC', back)
  }
}
