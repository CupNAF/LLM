import { BALANCE as B, Phase, Side } from './balance'
import type { HandPose } from './CollisionManager'
export class FreddyBossController {
  hp = B.bossHP
  phase: Phase = 1
  flash = 0
  mouth = { x: 964, y: 485 }
  hands: HandPose[] = [this.home(0), this.home(1)]
  mic = 0
  home(i: Side): HandPose {
    return {
      x: i ? 1540 : 365,
      y: i ? 569 : 552,
      scale: 1,
      angle: 0,
      active: false,
      sweep: false,
      hit: false,
    }
  }
  hit(n: number) {
    this.hp = Math.max(0, this.hp - n)
    this.flash = 0.075
  }
  phaseChange() {
    const ratio = this.hp / B.bossHP
    const next = ratio <= B.phase3 ? 3 : ratio <= B.phase2 ? 2 : 1
    if (this.phase === next) return false
    this.phase = next
    return true
  }
}
