export const BALANCE = {
  width: 1920,
  floor: 879,
  gravity: 2900,
  jump: 1225,
  speed: 665,
  dash: 1800,
  dashTime: 0.22,
  dashCooldown: 0.72,
  buffer: 0.14,
  coyote: 0.09,
  safe: 1.75,
  heroHP: 3,
  bossHP: 1000,
  cadence: 0.155,
  shotSpeed: 1680,
  damage: 1,
  superDamage: 48,
  charge: 0.65,
  parryCharge: 24,
  parryRange: 136,
  phase2: 0.7,
  phase3: 0.35,
}
export const dt = 1 / 60
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max))
export const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1)
export const ease = (t: number) => {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
export type Phase = 1 | 2 | 3
export type HeroState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'shoot'
  | 'runShoot'
  | 'jumpShoot'
  | 'dash'
  | 'parry'
  | 'hurt'
  | 'death'
  | 'victory'
export type Side = 0 | 1
export const titles = ['SHOWTIME!', 'BROKEN PERFORMANCE', 'MIDNIGHT MALFUNCTION']
