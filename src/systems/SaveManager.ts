const defaults = {
  music: 55,
  sfx: 68,
  shake: 55,
  film: 42,
  buttons: 100,
  vibration: true,
  seen: false,
  muted: false,
}
type Options = typeof defaults
class SaveManager {
  data: Options = { ...defaults }
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem('mayhem-v1') || '{}')
      for (const field of Object.keys(defaults) as (keyof Options)[]) {
        if (typeof data[field] === typeof defaults[field]) Object.assign(this.data, { [field]: data[field] })
      }
    } catch {}
    this.apply()
  }
  set<K extends keyof Options>(key: K, value: Options[K]) {
    this.data[key] = value
    try {
      localStorage.setItem('mayhem-v1', JSON.stringify(this.data))
    } catch {}
    this.apply()
  }
  apply() {
    document.body.style.setProperty('--grain', String(this.data.film / 500))
    document.body.style.setProperty('--size', String(this.data.buttons / 100))
  }
}
export const save = new SaveManager()
