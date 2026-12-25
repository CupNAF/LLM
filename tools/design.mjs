import sharp from 'sharp'
import ot from 'opentype.js'
import fs from 'node:fs'
const root = 'public/art/',
  ink = '#211116'
const font = (name) =>
  ot.loadSync('node_modules/@fontsource/' + name + '/files/' + name + '-latin-400-normal.woff')
const title = font('caprasimo'),
  display = font('lilita-one')
const svg = (w, h, body) =>
  Buffer.from(
    `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><g stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`,
  )
const write = (k, w, h, body) =>
  sharp(svg(w, h, body))
    .png()
    .toFile(root + k + '.png')
const grad = (id, c) =>
  `<linearGradient id="${id}" x2="0" y2="1">${c.map((v, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${v}"/>`).join('')}</linearGradient>`
function type(f, text, x, y, w, h, bend, tracking = 0) {
  const path = f.getPath(text, 0, 0, 150, { letterSpacing: tracking })
  const { x1, x2, y1, y2 } = path.getBoundingBox()
  for (const c of path.commands)
    for (const i of ['', '1', '2']) {
      if (!('x' + i in c)) continue
      const u = (c['x' + i] - x1) / (x2 - x1) - 0.5
      c['x' + i] = x + w * u
      c['y' + i] = y + (h * (c['y' + i] - y1)) / (y2 - y1) + 4 * u * u * bend
    }
  return path.toPathData(1)
}
const star = (x, y, r, angle = 0, col = '#ffcd51', s = 7) =>
  `<polygon transform="translate(${x},${y}) rotate(${angle})" points="${Array.from({ length: 10 }, (_, i) => [Math.sin(i * 0.6283) * r * (i % 2 ? 0.52 : 1), -Math.cos(i * 0.6283) * r * (i % 2 ? 0.52 : 1)].join(',')).join(' ')}" fill="${col}" stroke="${ink}" stroke-width="${s}"/>`
const letters = (path, face, deep) =>
  [
    [49, 15, ink],
    [45, 7, '#ffce70'],
    [38, 4, ink],
    [21, 14, deep],
    [16, 5, deep],
    [10, 0, ink],
    [4, 0, '#ffecb4'],
    [0, 0, face],
  ]
    .map(
      ([stroke, dy, fill]) =>
        `<path d="${path}" transform="translate(0 ${dy})" fill="${fill}" stroke="${fill}" stroke-width="${stroke}"/>`,
    )
    .join('')
const logo =
  grad('ivory', ['#fffad9', '#ffdc80', '#ffad35']) +
  grad('coral', ['#ffac49', '#ff653c', '#e9352b']) +
  [1, -1]
    .map(
      (s) =>
        `<g transform="translate(575,60) scale(${s},1)"><path d="M137 8 L265 -5 L255 19 L285 32 L152 58Z" stroke="${ink}" fill="#b22b25" stroke-width="10"/><path d="M175 15 L250 7" stroke="#f5914b" stroke-width="4"/>${star(330, 25, 32, 14)}${star(406, 36, 19, -14, '#ffe193', 5)}</g>`,
    )
    .join('') +
  `<path d="M399 49 Q575 -18 751 49 L722 132 H428Z" stroke="${ink}" fill="#9d2226" stroke-width="14"/><path d="M400 48 Q575 -12 750 48 L728 125 H420 Z" stroke="#ffcc5e" fill="#c93629" stroke-width="5"/><path d="${type(display, 'FNAF:', 575, 41, 227, 61, 8, 0.03)}" stroke="${ink}" stroke-width="8" fill="${ink}" transform="translate(0 4)"/><path d="${type(display, 'FNAF:', 575, 41, 227, 61, 8, 0.03)}" fill="#fff2b0"/>` +
  letters(type(title, 'MIDNIGHT', 575, 131, 1067, 148, 53, 0.006), 'url(#ivory)', '#a74419') +
  letters(type(title, 'MAYHEM', 575, 297, 962, 169, 36, 0.01), 'url(#coral)', '#861e22') +
  star(41, 404, 34, -18) +
  star(1109, 404, 34, 18)
await write('logo', 1150, 551, logo)
await write(
  'star',
  120,
  120,
  grad('sun', ['#fffab9', '#ffdf46', '#ff8222']) +
    star(60, 62, 54, 0, 'url(#sun)', 8) +
    '<path d="M52 50 L60 28 L63 37" stroke="#fff9cd" stroke-width="6" fill="none"/>',
)
for (const [k, c] of [
  ['pink', '#ff5698'],
  ['note', '#62e6ec'],
]) {
  const d =
    'M41 83 L34 20 L96 4 L104 72 C108 94 67 107 62 89 C56 74 75 60 89 65 L85 33 L51 43 L56 90 C58 111 19 124 12 105 C6 88 30 78 41 83Z'
  await write(
    k,
    118,
    123,
    [20, 13, 0]
      .map(
        (s, i) =>
          `<path d="${d}" transform="translate(0 ${s / 5})" stroke-width="${s}" fill="${c}" stroke="${[ink, '#fff9ce', ink][i]}"/>`,
      )
      .join('') +
      '<path d="M23 97 L28 94 M73 80 L79 76 M47 26 L71 20" fill="none" stroke="#fff5ed" stroke-width="5"/>',
  )
}
await write(
  'wave',
  99,
  186,
  [58, 37, 15]
    .map(
      (s, i) =>
        `<path d="M35 32 Q95 93 35 154" stroke="${[ink, '#fff7cd', '#ff8045'][i]}" stroke-width="${s}" fill="none"/>`,
    )
    .join(''),
)
await write(
  'mic',
  200,
  290,
  grad('m', ['#ffefb5', '#bd8876', '#56333b']) +
    `<g stroke="${ink}" stroke-width="12"><path d="M84 190 V258 H130 V275 H36 V258 H76 V190" fill="url(#m)"/><path d="M14 110 V129 C14 245 184 245 184 129 V110" stroke-width="19" fill="none"/><rect x="34" y="12" width="130" height="174" rx="60" fill="url(#m)"/><path d="M58 48H140 M46 74H155 M46 100H155 M46 126H155 M61 150H136"/><path d="M98 22 V174" stroke-width="21" stroke="#f9ce87"/></g>`,
)
await write(
  'glow',
  256,
  256,
  '<radialGradient id="l"><stop stop-color="#fffad1"/><stop offset=".35" stop-color="#ffbb50" stop-opacity=".5"/><stop offset="1" stop-color="#ffab42" stop-opacity="0"/></radialGradient><circle cx="128" cy="128" r="128" fill="url(#l)"/>',
)
await write(
  'shade',
  320,
  100,
  '<radialGradient id="s"><stop stop-color="#1b0709" stop-opacity=".92"/><stop offset=".8" stop-color="#280910" stop-opacity=".73"/><stop offset="1" stop-opacity="0"/></radialGradient><ellipse cx="160" cy="50" rx="160" ry="50" fill="url(#s)"/>',
)
await write(
  'spark',
  96,
  112,
  '<path d="M48 4 Q51 52 92 56 Q51 60 48 108 Q45 60 4 56 Q45 52 48 4Z" fill="#fffde7" stroke="#ffbc5f" stroke-width="5"/>',
)
await write(
  'warning',
  110,
  103,
  '<path d="M8 92 L55 9 L102 92 Z" stroke="' +
    ink +
    '" stroke-width="15" /><path d="M8 92 L55 9 L102 92 Z" stroke="#ffdf92" fill="#cb2d20" stroke-width="7"/><path stroke="#fff4c2" stroke-width="11" d="M55 39V58 M55 76v1"/>',
)
let seed = 12345678
const grain = Buffer.alloc(400 * 400)
for (let i = 0; i < grain.length; i++) {
  seed = (seed * 16807) % 2147483647
  grain[i] = seed % 256
}
await sharp(grain, { raw: { width: 400, height: 400, channels: 1 } })
  .webp({ quality: 76 })
  .toFile(root + 'grain.webp')
for (const s of [192, 512]) {
  const b = await sharp(root + 'host.webp')
    .resize(Math.round(s * 0.79))
    .png()
    .toBuffer()
  await sharp(
    svg(
      s,
      s,
      `<rect width="${s}" height="${s}" fill="#3c1524"/><circle cx="50%" cy="50%" r="46%" fill="#d13b29" stroke="#ffce69" stroke-width="${s * 0.035}"/>`,
    ),
  )
    .composite([{ input: b }])
    .png()
    .toFile('public/icon-' + s + '.png')
}
