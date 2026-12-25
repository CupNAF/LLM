import { BALANCE as B, clamp, HeroState } from './balance'
import type { MobileInputManager } from '../systems/MobileInputManager'
import type { EffectsManager } from '../systems/EffectsManager'
import { sound } from '../systems/AudioManager'
import { save } from '../systems/SaveManager'
export class PlayerController {
  x = 415
  y = B.floor
  vy = 0
  face = 1
  state: HeroState = 'idle'
  stateTime = 0
  hp = B.heroHP
  charge = 0
  parries = 0
  hits = 0
  grounded = true
  aim = 0
  dash = 0
  cooldown = 0
  safe = 0
  hurt = 0
  land = 0
  parry = 0
  beam = 0
  recoil = 0
  private buffer = 0
  private coyote = B.coyote
  private shootCD = 0
  constructor(private fx: EffectsManager) {}
  setState(state: HeroState) {
    if (this.state !== state) {
      this.state = state
      this.stateTime = 0
    }
  }
  gain(amount: number) {
    if (this.charge < 100 && this.charge + amount >= 100) sound.play('charge')
    this.charge = Math.min(100, this.charge + amount)
  }
  damage() {
    if (this.safe > 0 || this.dash > 0 || this.beam > 0 || this.hp <= 0) return false
    this.hp--
    this.hits++
    this.safe = B.safe
    this.hurt = 0.31
    this.setState(this.hp ? 'hurt' : 'death')
    this.fx.shake(0.012)
    this.fx.burst(this.x, this.y - 87, 8, 0.56, 'star')
    sound.play(this.hp ? 'hurt' : 'dead')
    if (save.data.vibration) navigator.vibrate?.(65)
    return true
  }
  tick(dt: number, input: MobileInputManager, tryParry: () => boolean, fire: (angle: number) => void) {
    this.stateTime += dt
    for (const k of ['safe', 'hurt', 'dash', 'cooldown', 'parry', 'beam', 'recoil', 'land'] as const)
      this[k] = Math.max(0, this[k] - dt)
    this.buffer -= dt
    this.coyote -= dt
    this.shootCD -= dt
    const move = Number(input.down('right')) - Number(input.down('left'))
    if (move && this.dash <= 0) this.face = move
    if (this.grounded) this.coyote = B.coyote
    if (input.tap('super') && this.charge >= 100) {
      this.beam = 1.04
      this.charge = 0
      this.dash = 0
      this.safe = Math.max(this.safe, 1.3)
      this.fx.shake(0.008)
      sound.play('super')
    }
    if (input.tap('dash') && !this.cooldown && !this.beam) {
      this.cooldown = B.dashCooldown
      this.dash = B.dashTime
      this.vy = 0
      this.fx.burst(this.x, this.y - 19, 4, 1.2, 'smoke')
      sound.play('dash')
    }
    if (input.tap('jump')) {
      if (!this.grounded && tryParry()) {
        this.parries++
        this.parry = 0.34
        this.dash = 0
        this.vy = -1080
        this.safe = Math.max(this.safe, 0.48)
        this.fx.burst(this.x, this.y - 80, 6, 0.45, 'pink')
        this.gain(B.parryCharge)
        sound.play('parry')
        this.buffer = 0
      } else this.buffer = B.buffer
    }
    if (this.buffer > 0 && this.coyote > 0 && !this.dash) {
      this.vy = -B.jump
      this.buffer = 0
      this.coyote = 0
      this.grounded = false
      this.land = 0
      sound.play('jump')
      this.fx.burst(this.x, this.y - 11, 3, 0.75, 'smoke')
    }
    this.x = clamp(this.x + (this.dash ? B.dash * this.face : B.speed * move) * dt, 65, 1855)
    if (!this.dash) {
      this.vy += B.gravity * dt
      this.y += this.vy * dt
      if (this.y >= B.floor) {
        if (!this.grounded) {
          this.land = 0.095
          this.fx.burst(this.x, this.y - 12, 3, 0.63, 'smoke')
        }
        this.y = B.floor
        this.vy = 0
        this.grounded = true
      }
    }
    const firing = (input.down('fire') || input.tap('fire')) && !this.dash && !this.beam
    this.aim = input.down('up') ? (move ? Math.PI / 4 : Math.PI / 2) : 0
    if (firing && this.shootCD <= 0) {
      this.shootCD = B.cadence + Math.max(-dt, this.shootCD)
      this.recoil = 0.086
      fire(this.face > 0 ? -this.aim : Math.PI + this.aim)
    }
    this.setState(
      this.hurt
        ? 'hurt'
        : this.dash
          ? 'dash'
          : this.parry
            ? 'parry'
            : this.beam
              ? 'shoot'
              : !this.grounded
                ? firing
                  ? 'jumpShoot'
                  : this.vy < 0
                    ? 'jump'
                    : 'fall'
                : this.land
                  ? 'land'
                  : move
                    ? firing
                      ? 'runShoot'
                      : 'run'
                    : firing
                      ? 'shoot'
                      : 'idle',
    )
  }
}
