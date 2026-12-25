import { ui, icon } from '../ui'
type Key = 'left' | 'right' | 'up' | 'jump' | 'fire' | 'dash' | 'super'
const bindings: Record<string, Key> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  Space: 'jump',
  KeyZ: 'jump',
  KeyX: 'fire',
  KeyJ: 'fire',
  KeyC: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyV: 'super',
  KeyK: 'super',
}
export class MobileInputManager {
  private held = new Map<string, Key>()
  private pressed = new Set<Key>()
  private scope = new AbortController()
  touch =
    matchMedia('(pointer:coarse)').matches ||
    navigator.maxTouchPoints > 0 ||
    location.search.includes('touch')
  constructor(private pause: () => void) {
    const signal = this.scope.signal
    window.addEventListener(
      'keydown',
      (e) => {
        const k = bindings[e.code]
        if (k) {
          e.preventDefault()
          if (!e.repeat) this.press(e.code, k)
        }
      },
      { signal },
    )
    window.addEventListener('keyup', (e) => this.release(e.code), { signal })
    const clear = () => {
      this.clear()
      this.pause()
    }
    window.addEventListener('blur', clear, { signal })
    window.addEventListener(
      'resize',
      () => {
        if (innerWidth < innerHeight) clear()
      },
      { signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) clear()
      },
      { signal },
    )
    window.addEventListener(
      'pointerdown',
      (e) => {
        const target = (e.target as Element).closest<HTMLElement>('[data-key]')
        if (target) {
          e.preventDefault()
          target.setPointerCapture(e.pointerId)
          this.press(String(e.pointerId), target.dataset.key as Key)
        }
      },
      { signal },
    )
    for (const ev of ['pointercancel', 'lostpointercapture', 'pointerup'] as const) {
      window.addEventListener(ev, (e) => this.release(String(e.pointerId)), { signal })
    }
  }
  markup() {
    if (!this.touch) return ''
    return (
      '<div class="controls">' +
      (['left', 'right', 'up', 'jump', 'dash', 'fire', 'super'] as Key[])
        .map((k) => `<button class="pad ${k}" aria-label="${k}" data-key="${k}">${icon(k)}</button>`)
        .join('') +
      '</div>'
    )
  }
  private press(id: string, k: Key) {
    if (!this.down(k)) this.pressed.add(k)
    this.held.set(id, k)
    ui.querySelector('[data-key=' + k + ']')?.classList.add('down')
  }
  private release(id: string) {
    const k = this.held.get(id)
    this.held.delete(id)
    if (k && !this.down(k)) ui.querySelector('[data-key=' + k + ']')?.classList.remove('down')
  }
  down(k: Key) {
    for (const v of this.held.values()) if (v === k) return true
    return false
  }
  tap(k: Key) {
    return this.pressed.has(k)
  }
  frame() {
    this.pressed.clear()
  }
  clear() {
    this.held.clear()
    this.frame()
    ui.querySelectorAll('.down').forEach((el) => el.classList.remove('down'))
  }
  destroy() {
    this.scope.abort()
    this.clear()
  }
}
