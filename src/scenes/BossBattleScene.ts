import { asset } from '../assets'
import Phaser from 'phaser'
import { Stage } from './Stage'
import { BALANCE as B, clamp, dt, ease, mix, titles } from '../game/balance'
import { PlayerController } from '../game/PlayerController'
import { PlayerAnimationController } from '../game/PlayerAnimationController'
import { FreddyBossController } from '../game/FreddyBossController'
import { BossAnimationController } from '../game/BossAnimationController'
import { AttackPatternManager } from '../game/AttackPatternManager'
import { ProjectileManager } from '../game/ProjectileManager'
import { EffectsManager } from '../systems/EffectsManager'
import { MobileInputManager } from '../systems/MobileInputManager'
import { sound } from '../systems/AudioManager'
import { save } from '../systems/SaveManager'
import { actions, btn, card, icon, panel, round, ui } from '../ui'

type Mode = 'intro' | 'play' | 'pause' | 'won' | 'lost' | 'result'
export class BossBattleScene extends Phaser.Scene {
  constructor() {
    super('Battle')
  }
  mode: Mode = 'intro'
  stage!: Stage
  p!: PlayerController
  b!: FreddyBossController
  hero!: PlayerAnimationController
  boss!: BossAnimationController
  fx!: EffectsManager
  shots!: ProjectileManager
  keys!: MobileInputManager
  attacks!: AttackPatternManager
  clock = 0
  elapsed = 0
  age = 0
  acc = 0
  banner = 0
  private lastHP = -1
  private lastCharge = -1
  private lastBoss = -1
  private hp!: HTMLElement
  private bar!: HTMLElement
  private call!: HTMLElement
  private hint!: HTMLElement
  private lastHint = ''
  create(data: { quick?: boolean }) {
    this.clock = this.elapsed = this.age = this.acc = this.banner = 0
    this.lastHP = this.lastCharge = this.lastBoss = -1
    this.lastHint = ''
    this.stage = new Stage(this)
    this.fx = new EffectsManager(this)
    this.p = new PlayerController(this.fx)
    this.b = new FreddyBossController()
    this.boss = new BossAnimationController(this)
    this.hero = new PlayerAnimationController(this)
    this.shots = new ProjectileManager(this, this.fx)
    this.keys = new MobileInputManager(() => this.pauseGame())
    this.attacks = new AttackPatternManager(this, this.b, this.p, this.shots, this.fx)
    this.mode = 'intro'
    this.p.x = -129
    ui.className = this.keys.touch ? 'touch' : ''
    ui.innerHTML =
      `<div class="drapes"><div></div><div></div></div><div class="callout"></div>` +
      (save.data.seen ? `<button data-action="skip" class="skip">SKIP ${icon('dash')}</button>` : '')
    this.call = ui.querySelector('.callout')!
    actions(ui, { skip: () => this.begin() })
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat || this.scene.isActive('Settings')) return
      if (this.mode === 'intro' && save.data.seen && ['Escape', 'Enter', 'Space'].includes(e.code)) {
        this.begin()
        return
      }
      if (e.code === 'Escape' || e.code === 'KeyP')
        this.mode === 'pause' ? this.resumeGame() : this.pauseGame()
    })
    sound.music(1)
    this.events.once('shutdown', () => {
      this.keys.destroy()
      panel.innerHTML = ''
      ui.className = ''
    })
    if (data.quick && save.data.seen) this.begin()
    this.renderFrame()
  }
  begin() {
    if (this.mode !== 'intro') return
    save.set('seen', true)
    this.mode = 'play'
    this.age = 0
    this.p.x = 415
    this.p.setState('idle')
    this.keys.clear()
    ui.innerHTML = `<div class="gauge"><span>FREDDY'S FINAL SHOW</span><i></i></div>${round('pause', 'pause')}
     <div class="status"><img alt="" src="${asset('art/face.webp')}">${icon('heart').repeat(3)}<span class="bolt">${icon('super')}</span><span class="power"><i></i></span></div>
     <div class="hint"></div><div class="callout"></div>${this.keys.markup()}`
    this.hp = ui.querySelector('.power i')!
    this.bar = ui.querySelector('.gauge i')!
    this.hint = ui.querySelector('.hint')!
    this.call = ui.querySelector('.callout')!
    actions(ui, { pause: () => this.pauseGame() })
    this.hud()
  }
  pauseGame() {
    if (this.mode !== 'play') return
    this.mode = 'pause'
    this.keys.clear()
    this.cameras.main.resetFX()
    sound.music('pause')
    panel.innerHTML = card(
      'PAUSED',
      btn('RESUME', 'resume', 'play', true) +
        btn('RESTART', 'restart') +
        btn('SETTINGS', 'settings') +
        btn('MAIN MENU', 'home'),
    )
    actions(panel, {
      resume: () => this.resumeGame(),
      restart: () => {
        this.scene.restart({ quick: true })
      },
      settings: () => {
        this.scene.launch('Settings')
        this.events.once('settingsBack', () => {
          this.mode = 'play'
          this.pauseGame()
        })
      },
      home: () => {
        this.scene.start('MainMenu')
      },
    })
  }
  resumeGame() {
    if (this.mode !== 'pause' || this.scene.isActive('Settings')) return
    this.mode = 'play'
    this.keys.clear()
    panel.innerHTML = ''
    sound.music(this.b.phase)
  }
  private shout(label = '') {
    if (this.call.textContent === label) return
    this.call.textContent = label
    this.call.className = 'callout' + (label.length > 11 ? ' long' : '')
    this.call.hidden = !label
  }
  private hud() {
    const { p, b } = this
    if (p.hp !== this.lastHP) {
      this.lastHP = p.hp
      ui.querySelectorAll('.status>svg').forEach((el, i) => el.classList.toggle('empty', i >= p.hp))
    }
    if (this.lastCharge !== p.charge) {
      this.lastCharge = p.charge
      this.hp.style.transform = 'scaleX(' + p.charge / 100 + ')'
      for (const el of ui.querySelectorAll('.status,.pad.super'))
        el.classList.toggle('ready', p.charge >= 100)
    }
    if (this.lastBoss !== b.hp) {
      this.lastBoss = b.hp
      this.bar.style.transform = 'scaleX(' + b.hp / B.bossHP + ')'
    }
    const help = this.keys.touch
    const hint =
      p.charge >= 100
        ? help
          ? 'TAP ⚡ FOR SUPER'
          : 'SUPER READY   ·   V / K'
        : this.elapsed < 4
          ? help
            ? 'HOLD FIRE TO SHOOT'
            : 'HOLD X TO SHOOT   ·   ↑ AIM UP'
          : this.elapsed < 8.5
            ? help
              ? 'JUMP TWICE NEAR PINK NOTES'
              : 'SPACE TWICE NEAR PINK NOTES'
            : this.elapsed < 13
              ? help
                ? 'JUMP OR DASH OVER THE HAND'
                : 'SPACE  JUMP    ·    SHIFT  DASH'
              : ''
    if (this.lastHint !== hint) {
      this.hint.hidden = !hint
      this.hint.textContent = hint
      this.lastHint = hint
    }
    this.shout(this.banner > 0 ? titles[b.phase - 1] : '')
  }
  private finish(won: boolean) {
    this.mode = won ? 'won' : 'lost'
    this.age = 0
    this.attacks.reset()
    this.shots.clear()
    this.keys.clear()
    this.p.safe = this.p.hurt = this.p.beam = this.p.aim = 0
    this.p.setState(won ? 'victory' : 'death')
    if (!won) this.p.stateTime = 0
    if (won) {
      this.fx.shake(0.025)
      sound.play('win')
    }
    ui.innerHTML = '<div class="callout"></div>'
    this.call = ui.querySelector('.callout')!
    this.shout(won ? 'KNOCKOUT!' : 'YOU DIED')
  }
  private tick() {
    const { p, b } = this
    this.clock += dt
    this.age += dt
    this.fx.tick(dt)
    b.flash = Math.max(0, b.flash - dt)
    if (this.mode === 'intro') {
      p.stateTime += dt
      p.x = mix(-140, 415, ease((this.age - 0.27) / 1.01))
      p.setState(this.age < 1.32 ? 'run' : 'idle')
      if (this.age >= 4.86) this.begin()
    } else if (this.mode === 'play') {
      this.elapsed += dt
      this.banner = Math.max(0, this.banner - dt)
      p.tick(
        dt,
        this.keys,
        () => this.shots.parry(p),
        (a) => this.shots.shoot(p, a),
      )
      this.keys.frame()
      this.attacks.tick(dt)
      this.shots.tick(dt, p, b.mouth, (n) => b.hit(n))
      if (p.hp <= 0 || b.hp <= 0) {
        this.finish(p.hp > 0)
        return
      }
      if (b.phaseChange()) {
        this.attacks.reset()
        this.banner = 1.18
        sound.play('phase')
        sound.music(b.phase)
        this.fx.shake(0.016)
        this.fx.burst(b.mouth.x, b.mouth.y, 12, 0.84)
      }
      if (b.phase === 3 && Math.random() < 0.095)
        this.fx.burst(530 + Math.random() * 885, 210 + Math.random() * 394, 2, 0.48)
    } else if (this.mode === 'won' || this.mode === 'lost') {
      const won = this.mode === 'won'
      p.stateTime += dt
      p.y = Math.min(B.floor, p.y + 16)
      if (won && this.age < 1.65 && Math.random() < 0.55)
        this.fx.burst(
          384 + Math.random() * 1130,
          230 + Math.random() * 427,
          4,
          1.14,
          Math.random() < 0.44 ? 'smoke' : 'spark',
        )
      if (this.age > (won ? 2.94 : 2.26)) {
        this.mode = 'result'
        this.scene.launch('Results', {
          won,
          hp: p.hp,
          seconds: this.elapsed,
          hits: p.hits,
          parries: p.parries,
          progress: Math.floor(100 * (1 - b.hp / B.bossHP)),
        })
        this.scene.pause()
      }
    }
  }
  private renderFrame() {
    const a = this.age
    let rise = 0,
      show = 0
    if (this.mode === 'intro') {
      rise = 1085 * (1 - ease((a - 1.11) / 1.22))
      show = Math.sin(Math.PI * clamp((a - 2.27) / 0.93, 0, 1))
      const q = ease(a / 1.03)
      ui.querySelectorAll<HTMLElement>('.drapes div').forEach(
        (v, i) => (v.style.transform = 'translateX(' + (i ? 1 : -1) * q * 105 + '%)'),
      )
      this.shout(a < 3.12 ? '' : a < 3.96 ? 'READY?' : 'SHOWTIME!')
    } else if (this.mode === 'play') this.hud()
    else if (this.mode === 'won') rise = ease((a - 1.05) / 1.2) * 1200
    this.stage.tick(this.clock, this.b.phase)
    if (this.mode === 'play' && this.b.phase === 3 && Math.random() < 0.013) sound.play('creak')
    this.hero.draw(this.p, this.clock)
    this.boss.draw(this.b, this.clock, this.p.x, rise, show, this.mode === 'won')
  }
  update(_time: number, delta: number) {
    if (this.mode === 'pause' || this.mode === 'result') return
    this.acc += Math.min(0.15, delta / 1000)
    while (this.acc >= dt) {
      this.acc -= dt
      this.tick()
      if ((this.mode as Mode) === 'result') return
    }
    this.renderFrame()
  }
}
