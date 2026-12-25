// Source-space paths follow the ink lines on the three provided PNGs.
import sharp from 'sharp'
import fs from 'node:fs'
const root = 'public/art/'
const [freddy, stage, sheet] = fs
  .readdirSync('.')
  .filter((s) => s.startsWith('file_') && s.endsWith('.png'))
  .sort()
const cut = (source, [left, top, width, height]) =>
  sharp(source).extract({ left, top, width, height }).ensureAlpha()
const parts = {}
async function mask(key, source, box, d, extra = '') {
  const [x, y, w, h] = box
  const svg = Buffer.from(
    `<svg width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><path fill="white" fill-rule="evenodd" d="${d}"/>${extra}</svg>`,
  )
  const img = await cut(source, box)
    .composite([{ input: svg, blend: 'dest-in' }])
    .png()
    .toBuffer()
  if (source === freddy) parts[key] = box
  await sharp(img)
    .webp({ quality: 95, alphaQuality: 96 })
    .toFile(root + key + '.webp')
}
await sharp(stage)
  .webp({ quality: 92 })
  .toFile(root + 'stage.webp')
await mask(
  'left',
  stage,
  [0, 0, 320, 680],
  'M0 0 H315 Q258 174 72 255 L85 290 Q91 370 126 411 L124 440 L114 441 L149 635 Q84 678 0 679 Z',
)
await mask(
  'right',
  stage,
  [1354, 0, 318, 694],
  'M1357 0 H1672 V690 Q1590 677 1522 644 L1556 439 L1545 427 L1589 290 L1594 249 Q1446 215 1357 0Z',
)
await cut(stage, [160, 394, 1350, 17])
  .webp({ quality: 95 })
  .toFile(root + 'rail.webp')
await mask(
  'body',
  freddy,
  [547, 260, 538, 309],
  'M561 568 Q548 391 701 282 L770 268 L970 268 Q1084 334 1059 568Z',
)
await mask(
  'head',
  freddy,
  [651, 0, 491, 498],
  `M750 156 C698 194 622 131 676 54 C721 -3 813 26 813 87 L841 72 L980 99 L1045 114 C1141 81 1181 220 1080 244 Q1050 248 1020 230 L1017 276 C1083 310 1037 403 974 390 Q960 409 943 429 Q908 511 814 486 Q726 467 704 307 C639 282 666 182 740 179 Z`,
)
await mask(
  'hat',
  freddy,
  [787, 0, 270, 169],
  'M815 72 Q793 42 850 53 L853 0 H1011 Q1057 24 1051 40 Q1023 60 1002 101 Q1059 123 1033 158 Q1011 180 923 153 Q832 122 815 72Z',
)
await mask(
  'jaw',
  freddy,
  [738, 316, 230, 179],
  'M753 356 Q806 381 940 402 L925 441 Q902 503 810 485 Q755 456 753 356Z',
)
await mask(
  'eyes',
  freddy,
  [787, 128, 233, 174],
  'M809 155 Q816 123 844 139 Q863 149 887 216 Q899 238 913 209 Q913 238 926 225 C960 195 1006 161 1014 208 L982 216 Q1016 252 970 300 L919 284 Q864 263 803 254 Q774 199 833 169Z',
)
await mask(
  'armL',
  freddy,
  [334, 180, 359, 230],
  'M343 273 Q384 216 474 217 C530 166 633 175 659 220 Q683 248 654 320 Q583 342 558 405 Q440 418 361 364Z',
)
await mask(
  'armR',
  freddy,
  [1036, 230, 357, 228],
  'M1052 288 Q1149 204 1254 267 Q1307 268 1335 299 Q1370 315 1386 351 L1326 418 L1183 449 L1129 427 L1096 449 Q1067 312 1052 288Z',
)
await mask(
  'handL',
  freddy,
  [85, 225, 475, 408],
  `M173 432 Q171 315 253 311 C330 185 502 208 462 362 Q484 379 488 404 C566 409 588 545 514 548 Q465 545 432 493 L367 494 Q332 522 303 524 C303 562 273 616 210 578 C208 638 136 657 103 586 Q64 482 146 437Z`,
)
await mask(
  'handR',
  freddy,
  [1093, 289, 494, 358],
  `M1172 438 C1168 322 1304 245 1378 328 Q1438 337 1444 379 Q1520 377 1527 478 C1616 494 1588 642 1513 642 Q1486 643 1473 610 Q1410 650 1384 587 Q1342 584 1329 562 L1286 564 L1250 542 L1195 558 C1133 657 1033 515 1172 438Z`,
)
await mask(
  'fingerL',
  freddy,
  [302, 360, 127, 137],
  'M310 419 C321 335 427 352 426 424 C426 525 303 503 310 419Z',
)
await mask(
  'fingerR',
  freddy,
  [1278, 375, 144, 135],
  'M1280 453 C1289 368 1416 353 1418 436 C1371 552 1274 499 1280 453Z',
)
// Additional joint patches from the upper arm and eyelid patches from the cheek.
await mask(
  'shoulder',
  freddy,
  [465, 180, 203, 174],
  'M477 220 C542 146 672 189 655 285 Q648 333 568 344 Q535 269 477 220Z',
)
await mask(
  'lid',
  freddy,
  [540, 202, 108, 103],
  'M547 273 Q558 231 593 210 L633 279 L616 298 Q578 274 547 273Z',
)
fs.writeFileSync('src/game/parts.json', JSON.stringify(parts))
// Flood paper connected to the outside of each cell. The closed ink outline
// protects the cream features inside the character. Discard stray speed lines.
const rows = {
  idle: [568, 652, [44, 110, 183, 255, 328, 400, 473, 548, 625]],
  run: [570, 649, [733, 798, 863, 933, 991, 1054, 1117, 1187, 1252, 1316, 1383, 1445, 1510]],
  shoot: [691, 767, [41, 109, 173, 241, 308, 378, 444]],
  jump: [673, 765, [519, 587, 647, 709, 768, 830, 890]],
  dash: [697, 763, [965, 1030, 1060, 1132, 1162, 1227, 1308, 1376, 1436, 1506]],
  parry: [811, 891, [41, 105, 178, 263, 320, 392]],
  hurt: [812, 890, [442, 514, 590, 666, 731]],
  death: [804, 890, [766, 841, 918, 984, 1063, 1145, 1220, 1298]],
  ghost: [780, 862, [1304, 1355, 1426, 1513]],
  smoke: [932, 1006, [558, 587, 609, 651, 668, 731, 751, 832]],
  shot: [939, 994, [52, 89, 116, 188, 216, 304, 329, 437]],
}
const atlas = {},
  tiles = []
let n = 0
for (let [state, [y, end, edges]] of Object.entries(rows)) {
  let k = 0
  for (let i = 0; i < edges.length - 1; i++) {
    if ((state === 'dash' || state === 'smoke' || state === 'shot') && i % 2) continue
    let x = edges[i],
      w = edges[i + 1] - x,
      h = end - y
    if (state === 'jump' && i < 2) {
      y = 697
      h = end - y
    }
    if (state === 'jump' && i === 2) {
      y = 673
      h = end - y
    }
    if (state === 'smoke' && !i) {
      y = 952
      h = end - y
    }
    if (state === 'smoke' && i === 2) {
      y = 932
      h = end - y
    }
    if (state === 'parry' && i === 3) {
      x = 265
      w = 55
    }
    if (state === 'death' && i === 6) {
      y = 847
      h = end - y
    }
    let raw = await cut(sheet, [x, y, w, h]).raw().toBuffer()
    const repair = ['jump', 'hurt', 'death', 'ghost'].includes(state)
    const visit = new Uint8Array(w * h),
      bg = []
    function paper(j) {
      if (visit[j]) return
      const r = raw[j * 4],
        g = raw[j * 4 + 1],
        b = raw[j * 4 + 2]
      if (g > 155 && r > 182 && r > b && g >= b - 3) {
        visit[j] = 1
        bg.push(j)
      }
    }
    function adj(j, fn) {
      if (j % w) fn(j - 1)
      if (j % w < w - 1) fn(j + 1)
      if (j >= w) fn(j - w)
      if (j < w * (h - 1)) fn(j + w)
    }
    for (let j = 0; j < w * h; j++) if (j < w || j % w === 0 || j % w === w - 1 || j >= w * (h - 1)) paper(j)
    for (let j = 0; j < bg.length; j++) {
      const p = bg[j]
      if (
        repair &&
        p > w &&
        p < w * (h - 1) &&
        p % w > 0 &&
        p % w < w - 1 &&
        [p - 1, p + 1, p - w, p + w].some((t) => raw[t * 4 + 1] < 105)
      )
        continue
      adj(p, paper)
    }
    if (repair) {
      const len = bg.length
      for (let i = 0; i < len; i++) adj(bg[i], paper)
    }
    let blobs = []
    for (let j = 0; j < w * h; j++) {
      if (visit[j]) continue
      const blob = [j]
      visit[j] = 2
      for (let p = 0; p < blob.length; p++)
        adj(blob[p], (z) => {
          if (!visit[z]) {
            visit[z] = 2
            blob.push(z)
          }
        })
      blobs.push(blob)
    }
    blobs.sort((a, b) => b.length - a.length)
    visit.fill(0)
    for (const blob of blobs)
      if (blob.length >= (state === 'shot' ? 8 : blobs[0].length * 0.068)) for (const p of blob) visit[p] = 1

    if (state === 'shot' && i < 6) visit.fill(0, 0, w * 15)
    for (let j = 0; j < w * h; j++)
      if (!visit[j] || (state === 'jump' && i === 2 && j < 13 * w)) raw[j * 4 + 3] = 0
    const { data, info } = await sharp(raw, { raw: { width: w, height: h, channels: 4 } })
      .trim({ threshold: 8 })
      .png()
      .toBuffer({ resolveWithObject: true })
    const left = (n % 8) * 128 + 4,
      top = Math.floor(n / 8) * 112 + 4
    tiles.push({ input: data, left, top })
    atlas[state + k++] = { frame: { x: left, y: top, w: info.width, h: info.height } }
    n++
  }
}
await sharp({ create: { width: 1024, height: Math.ceil(n / 8) * 112, channels: 4, background: '#0000' } })
  .composite(tiles)
  .png()
  .toFile(root + 'actors.png')
fs.writeFileSync(root + 'actors.json', JSON.stringify({ frames: atlas }))
await mask(
  'glove',
  sheet,
  [214, 720, 26, 19],
  'M215 730 L222 729 Q231 718 237 725 Q240 730 234 731 Q233 740 224 735 L215 737Z',
)
const portrait = `M144 190 Q135 173 116 159 C100 144 157 93 201 105 Q207 139 215 157 Q225 149 232 156 C253 117 314 169 280 206 L287 225 C322 241 309 291 281 309 L270 323 L274 340 L295 353 Q292 327 312 327 C334 292 399 351 342 387 Q318 410 278 391 L263 419 L270 437 C301 429 318 455 308 481 Q252 471 208 466 Q211 453 224 447 L220 433 L207 432 L190 463 L186 466 Q142 465 100 471 C82 442 114 382 151 391 Q139 381 154 371 Q171 362 170 345 L140 345 Q133 358 121 357 L111 368 L91 370 C84 412 39 395 50 361 C12 371 24 318 62 311 C36 286 66 242 103 296 Q120 289 131 302 L152 302 Q134 281 143 257 C81 275 72 163 144 190 Z`
await mask('host', sheet, [21, 98, 355, 388], portrait)
await mask(
  'marks',
  sheet,
  [292, 117, 62, 85],
  'M296 159 L306 121 L327 129 L303 164Z M309 178 L340 146 L351 162 L316 183Z M321 195 L346 182 L349 200 Z',
)
await mask(
  'smile',
  sheet,
  [510, 382, 115, 126],
  'M550 420 L555 420 Q556 411 551 398 Q566 383 593 394 L587 419 L594 425 C620 406 638 448 609 456 Q620 492 590 501 C545 511 515 481 530 450 C502 447 520 395 550 420Z',
)
await mask(
  'face',
  sheet,
  [383, 383, 117, 125],
  'M425 419 L416 395 Q432 382 459 389 L458 411 L465 417 C491 394 512 438 490 449 Q506 503 449 503 Q392 500 405 452 C374 449 387 396 425 419Z',
)
// The nameplate masks the very bottom of both shoes in the model sheet.
// Carry the original leather and ink down to a rounded edge.
{
  const { data, info } = await sharp(root + 'host.webp')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const rows = Buffer.alloc(w * (h + 32) * 4)
  data.copy(rows)
  for (const [a, b] of [
    [99, 189],
    [208, 308],
  ])
    for (let x = a - 21; x < b - 21; x++) {
      let base = h - 1
      while (base > 0 && data[(base * w + x) * 4 + 3] < 170) base--
      const u = (x + 21 - a) / (b - a)
      if (base < 360) continue
      const len = Math.round((a === 99 ? 20 : 14) * Math.pow(Math.sin(Math.PI * u), 0.55))
      for (let j = 0; j <= len + 1; j++) {
        const i = ((base + j) * w + x) * 4
        const src = ((base - 3 - (j % 5)) * w + x) * 4
        const ink = len - j < 4
        for (let k = 0; k < 3; k++) rows[i + k] = ink ? [16, 10, 12][k] : data[src + k] * 0.96
        rows[i + 3] = j > len ? 80 : 255
      }
    }
  await sharp(rows, { raw: { width: w, height: h + 32, channels: 4 } })
    .webp({ quality: 96 })
    .toFile(root + 'host.webp')
}
