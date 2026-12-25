import { asset } from '../assets'
import { save } from './SaveManager'
// Short envelopes start on the input frame, independent of Phaser's scene clock.
const patches = {
  click: [470, 790, 0.07, 0.22],
  shot: [1000, 220, 0.09, 0.075],
  jump: [260, 840, 0.19, 0.19],
  dash: [480, 80, 0.15, 0.13],
  hurt: [250, 53, 0.34, 0.3],
  smash: [96, 30, 0.4, 0.5],
  parry: [670, 1700, 0.29, 0.26],
  hit: [185, 96, 0.07, 0.06],
  phase: [140, 42, 1, 0.28],
  charge: [270, 990, 0.38, 0.16],
  super: [890, 100, 1, 0.26],
  dead: [480, 68, 1.3, 0.33],
  win: [280, 960, 0.8, 0.2],
  creak: [67, 32, 0.65, 0.14],
  warning: [700, 450, 0.12, 0.17],
  wave: [155, 75, 0.38, 0.25],
}
class AudioManager {
  private ctx?: AudioContext
  private song = new Audio(asset('audio/show.mp3'))
  private noise?: AudioBuffer
  private bus?: GainNode
  private dimmed = false
  private pitch = 1
  constructor() {
    this.song.loop = true
    this.song.preload = 'auto'
    const unlock = () => {
      if (!this.ctx && window.AudioContext) {
        const c = (this.ctx = new AudioContext())
        this.bus = c.createGain()
        this.bus.connect(c.destination)
        this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
        const data = this.noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      this.refresh()
      this.ctx?.resume().catch(() => {})
      if (this.song.paused) this.song.play().catch(() => {})
    }
    for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, true)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.song.pause()
        this.ctx?.suspend()
      } else if (this.ctx) unlock()
    })
  }
  music(mode: 'pause' | 'menu' | 1 | 2 | 3) {
    this.dimmed = mode === 'pause'
    this.pitch = mode === 'menu' ? 0.94 : mode === 2 ? 1.06 : mode === 3 ? 1.14 : 1
    this.refresh()
  }
  refresh() {
    const { music, muted, sfx } = save.data
    this.song.volume = muted ? 0 : (music / 100) * (this.dimmed ? 0.23 : 0.77)
    this.song.muted = muted || music === 0
    if (this.song.playbackRate !== this.pitch) this.song.playbackRate = this.pitch
    if (this.bus) this.bus.gain.value = muted ? 0 : sfx / 100
  }
  play(key: keyof typeof patches) {
    const c = this.ctx
    if (!c || !this.bus || c.state !== 'running') return
    const [from, to, time, vol] = patches[key],
      t = c.currentTime
    const amp = c.createGain(),
      o = c.createOscillator()
    o.type = ['creak', 'hurt', 'dead', 'phase', 'super'].includes(key)
      ? 'sawtooth'
      : key === 'shot'
        ? 'sine'
        : 'triangle'
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(to, t + time)
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.linearRampToValueAtTime(vol, t + 0.006)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + time)
    o.connect(amp)
    amp.connect(this.bus)
    o.start()
    o.stop(t + time)
    if (['creak', 'smash', 'dash', 'hit', 'super', 'phase', 'win'].includes(key)) {
      const n = c.createBufferSource(),
        f = c.createBiquadFilter()
      n.buffer = this.noise!
      f.frequency.value = key === 'creak' ? 180 : key === 'smash' ? 510 : 1520
      n.connect(f)
      f.connect(amp)
      n.start()
      n.stop(t + time)
    }
  }
}
export const sound = new AudioManager()
