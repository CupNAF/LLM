// Inline only final production assets. This file runs without a server or a network.
import fs from 'node:fs'
import path from 'node:path'
const types = {
  png: 'image/png',
  webp: 'image/webp',
  json: 'application/json',
  mp3: 'audio/mpeg',
  woff: 'font/woff',
  woff2: 'font/woff2',
}
const mime = (f) => types[f.split('.').at(-1)]
const base64 = (f) => fs.readFileSync(path.join('dist', f)).toString('base64')
const asData = (f) => 'data:' + mime(f) + ';base64,' + base64(f)
const files = {}
for (const folder of ['art', 'audio'])
  for (const name of fs.readdirSync('dist/' + folder)) {
    const f = folder + '/' + name
    files[f] = [mime(f), base64(f)]
  }
let html = fs.readFileSync('dist/index.html', 'utf8')
const style = fs
  .readFileSync(path.join('dist', html.match(/href="([^"]+\.css)"/)[1]), 'utf8')
  .replace(/url\(([^)]+)\)/g, (_, p) => 'url(' + asData(path.join('assets', p)) + ')')
const script = fs.readFileSync(path.join('dist', html.match(/src="([^"]+\.js)"/)[1]), 'utf8')
const credits = fs
  .readdirSync('dist/fonts')
  .map((f) => fs.readFileSync('dist/fonts/' + f, 'utf8'))
  .join('\n')
const payload = `<script>
window.mayhemFiles={}
for(const [path,[mime,data]] of Object.entries(${JSON.stringify(files)})){
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 window.mayhemFiles[path]=URL.createObjectURL(new Blob([bytes],{type:mime}))
}
</script><script type="module">${script.replaceAll('</script', '<\\/script')}</script>`
html = html
  .replace(/<link[^>]*>|<script[^>]*><\/script>/g, '')
  .replace(
    '</head>',
    () => '<link rel="icon" href="' + asData('icon-192.png') + '"><style>' + style + '</style></head>',
  )
  .replace('</body>', () => payload + '\n<!--\n' + credits + '\n-->\n</body>')
fs.mkdirSync('release', { recursive: true })
fs.writeFileSync('release/Midnight-Mayhem.html', html)
