import { sound } from './systems/AudioManager'
export const ui = document.querySelector<HTMLElement>('#ui')!
export const panel = document.querySelector<HTMLElement>('#panel')!
const glyphs = {
  play: '<path d="M7 3L22 12L7 21Z"/>',
  settings:
    '<path fill-rule="evenodd" d="M10 1h4l1 3 2 1 3-1 2 4-2 2v4l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-4L2 8l2-4 3 1 2-1zM16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z"/>',
  star: '<path d="M12 1L15 8L23 9L17 14L19 22L12 18L5 22L7 14L1 9L9 8Z"/>',
  pause: '<rect x="5" y="3" width="5" height="18" rx="1"/><rect x="14" y="3" width="5" height="18" rx="1"/>',
  audio:
    '<path d="M2 9h4l6-6v18l-6-6H2z"/><path d="M16 8Q20 12 16 16M19 4Q26 12 19 20" fill="none" stroke="currentColor" stroke-width="2.4"/>',
  mute: '<path d="M2 9h4l6-6v18l-6-6H2z"/><path d="M15 8l7 8M22 8l-7 8" stroke="currentColor" stroke-width="2.6"/>',
  left: '<path d="M2 12L13 2V8H22V16H13V22Z"/>',
  right: '<path d="M22 12L11 2V8H2V16H11V22Z"/>',
  up: '<path d="M12 2L22 13H16V22H8V13H2Z"/>',
  jump: '<path d="M12 1L22 11H16V17H8V11H2ZM5 20H19V23H5Z"/>',
  dash: '<path d="M1 4H8L15 12L8 20H1L8 12ZM11 4H17L24 12L17 20H11L18 12Z"/>',
  fire: '<path d="M1 8H12A7 7 0 1 1 12 16H1L7 13H2L6 11ZM15 9Q22 12 15 15Q18 12 15 9" fill-rule="evenodd"/>',
  super: '<path d="M11 1H21L15 9H22L5 24L10 14H3Z"/>',
  heart: '<path d="M12 22L3 13C-4 4 6-2 12 5C18-2 28 4 21 13Z"/>',
  close: '<path d="M4 4L20 20M4 20L20 4" stroke="currentColor" stroke-width="5"/>',
  help: '<path d="M6 8 C6-1 20 0 18 8 C18 12 12 12 12 16M12 19v3" stroke="currentColor" fill="none" stroke-width="4"/>',
}
export type Icon = keyof typeof glyphs
export function icon(name: Icon) {
  return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + glyphs[name] + '</svg>'
}
export function btn(label: string, action: string, i?: Icon, hot = false) {
  return `<button class="btn ${hot ? 'hot' : ''}" data-action="${action}">${i ? icon(i) : ''}<span>${label}</span></button>`
}
export function round(action: string, i: Icon) {
  return `<button aria-label="${action}" data-action="${action}" class="round">${icon(i)}</button>`
}
export function card(title: string, html: string, style = '') {
  return `<div class="veil"><section class="card ${style}"><h1>${title}</h1>${html}</section></div>`
}
export function actions(root: HTMLElement, handlers: Record<string, () => void>) {
  root.onclick = (e) => {
    const id = (e.target as Element).closest('button')?.dataset.action
    if (id && handlers[id]) {
      sound.play('click')
      handlers[id]()
    }
  }
}
export const guide = `<div class="guide">
<div><b>MOVE</b> A / D &nbsp; or &nbsp; ← →</div>
<div><b>AIM UP</b> W &nbsp; or &nbsp; ↑</div>
<div><b>JUMP</b> Space / Z</div>
<div><b>SHOOT</b> Hold X / J</div>
<div><b>DASH</b> Shift / C</div>
<div><b>SUPER</b> V / K</div>
</div><p>Hold UP to fire at Freddy. Move to aim diagonally.<br>Jump again near a <em>pink note</em> to parry it.<br>Dash through danger. Press Esc to pause.</p>`
