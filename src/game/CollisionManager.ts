import type { PlayerController } from './PlayerController'
import { BALANCE as B } from './balance'
export type HandPose = {
  x: number
  y: number
  angle: number
  scale: number
  active: boolean
  sweep: boolean
  hit: boolean
}
export class CollisionManager {
  static projectile(p: PlayerController, x: number, y: number, r: number) {
    const dx = Math.max(0, Math.abs(p.x - x) - 30),
      dy = Math.max(0, Math.abs(p.y - 69 - y) - 55)
    return dx * dx + dy * dy <= r * r
  }
  static hand(p: PlayerController, h: HandPose) {
    if (!h.active || h.hit) return
    const width = h.sweep ? 148 : 188
    if (Math.abs(p.x - h.x) < width + 29 && p.y > h.y - (h.sweep ? 65 : 156) && p.y - 122 < h.y + 124) {
      h.hit = true
      p.damage()
    }
  }
  static parry(p: PlayerController, x: number, y: number) {
    return Math.hypot(p.x - x, p.y - 78 - y) < B.parryRange
  }
}
