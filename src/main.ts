import { BossBattleScene } from './scenes/BossBattleScene'
import { ResultsScene } from './scenes/ResultsScene'
import Phaser from 'phaser'
import './style.css'
import { BootScene, PreloadScene } from './scenes/BootScene'
import { MainMenuScene } from './scenes/MainMenuScene'
import { SettingsScene } from './scenes/SettingsScene'
const resize = () =>
  document.body.style.setProperty('--fit', String(Math.min(innerWidth / 1920, innerHeight / 1080)))
resize()
window.addEventListener('resize', resize)
window.addEventListener('contextmenu', (e) => e.preventDefault())
// Keep 1920 × 1080 world coordinates at every backing resolution.
const query = new URLSearchParams(location.search)
function renderer() {
  if (query.has('canvas')) return Phaser.CANVAS
  if (query.has('webgl')) return Phaser.AUTO
  const test = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })
  if (!test) return Phaser.CANVAS
  // Software WebGL can be much slower than Canvas on low-power devices.
  const info = test.getExtension('WEBGL_debug_renderer_info')
  const software =
    info &&
    /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(test.getParameter(info.UNMASKED_RENDERER_WEBGL))
  test.getExtension('WEBGL_lose_context')?.loseContext()
  return software ? Phaser.CANVAS : Phaser.AUTO
}
const type = renderer()
const pixels = Math.max(innerWidth, innerHeight) * devicePixelRatio
const lines = pixels <= 1024 ? 540 : pixels <= 1350 ? 720 : pixels <= 1600 ? 900 : 1080
const game = new Phaser.Game({
  type,
  parent: 'game',
  width: (lines * 16) / 9,
  height: lines,
  backgroundColor: '#221115',
  render: { antialias: true, powerPreference: 'high-performance' },
  input: { touch: false, mouse: false },
  audio: { noAudio: true },
  fps: { target: 60, smoothStep: false },
  scene: [BootScene, PreloadScene, MainMenuScene, SettingsScene, BossBattleScene, ResultsScene],
})
if (import.meta.env.DEV) Object.assign(window, { game })
if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(console.warn)
