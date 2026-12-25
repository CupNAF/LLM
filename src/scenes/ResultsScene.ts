import Phaser from 'phaser'
import { actions, btn, card, ui } from '../ui'
import { sound } from '../systems/AudioManager'
export type Stats = {
  won: boolean
  seconds: number
  hp: number
  hits: number
  parries: number
  progress: number
}
export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('Results')
  }
  create(data: Stats) {
    sound.music('menu')
    const { won, seconds, hp, hits, parries, progress } = data
    const time = Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
    const grade =
      hp === 3 && parries >= 3 && seconds < 166
        ? 'S'
        : hp === 3 || (hp === 2 && parries > 1)
          ? 'A'
          : hp === 2 || parries > 2
            ? 'B'
            : 'C'
    ui.className = ''
    ui.innerHTML = card(
      won ? 'KNOCKOUT!' : 'YOU DIED',
      (won
        ? `<span class="grade">RANK &nbsp; ${grade}</span>`
        : `<span>FREDDY'S FINAL SHOW &nbsp; · &nbsp; ${progress}%</span><div class="progress"><i style="width:${progress}%"></i></div>`) +
        `<div class="guide"><div><b>TIME</b> ${time}</div><div><b>HP</b> ${hp} / 3</div>
      <div><b>PARRIES</b> ${parries}</div><div><b>HITS</b> ${hits}</div></div>
      <div class="row">${btn(won ? 'REPLAY' : 'RETRY', 'retry', undefined, true)}${btn('MAIN MENU', 'home')}</div>`,
      'results',
    )
    const end = (again: boolean) => {
      this.scene.stop('Battle')
      this.scene.start(again ? 'Battle' : 'MainMenu', again ? { quick: true } : {})
    }
    actions(ui, { retry: () => end(true), home: () => end(false) })
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) end(true)
      if (e.code === 'Escape') end(false)
    })
  }
}
