// Draws the self-introduction card. No DOM access, so the layout can be checked outside a browser.
export const CARD_WIDTH = 1200
export const CARD_HEIGHT = 675

export const DESIGNS = {
  moon: { label: '赤い月', from: '#160a12', to: '#07080f', ink: '#fff7ef', sub: '#d9c6bd', accent: '#ff6b74', chip: '#ffffff1f', line: '#ffffff33', moon: '#e2323f' },
  village: { label: '月夜の村', from: '#10254a', to: '#080f22', ink: '#f4f8ff', sub: '#b9cbe8', accent: '#8ecbff', chip: '#ffffff1f', line: '#ffffff33', moon: '#f6e7b4' },
  fox: { label: '妖狐の夜', from: '#3a1d4f', to: '#150b22', ink: '#fff8ee', sub: '#dcc7e6', accent: '#ffcf70', chip: '#ffffff1f', line: '#ffffff33', moon: '#ffb657' },
  forest: { label: '深い森', from: '#12382c', to: '#071712', ink: '#f3fff8', sub: '#b4d6c5', accent: '#86e8ae', chip: '#ffffff1f', line: '#ffffff33', moon: '#d8f5c8' },
  dawn: { label: '夜明け', from: '#fff3e4', to: '#f6d5c8', ink: '#40202a', sub: '#7b4f54', accent: '#b8324a', chip: '#ffffffb3', line: '#40202a33', moon: '#ff9d76' },
}

const FONT = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", Meiryo, sans-serif'
let family = () => FONT
const font = (size, weight = 700) => `${weight} ${size}px ${family(weight)}`
// Outside a browser there is no page font: takes a function that names the family for a weight.
export function setCardFonts(choose) { family = choose }
// Every size and weight used below, for loading the web font before drawing.
export const CARD_FONTS = [font(32, 500), font(32, 700), font(32, 800)]

const WOLF_MARK = [
  ['#e83b48', 'M4 2 21 12l7-4 7 4L52 2l-3 21 6 10-11-4 5 10-11-3-10 18-10-18-11 3 5-10-11 4 6-10z'],
  ['#0c0c15', 'm9 9 10 6-8 5zm38 0-10 6 8 5zM9 24l14 3 3 13-7-9zM47 24l-14 3-3 13 7-9zM24 43h8l-4 5z'],
  ['#fff1d5', 'm14 25 8 3 1 3zm28 0-8 3-1 3z'],
]

// Split on what a reader sees as one character, so emoji are never cut in half.
export function characters(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    return Array.from(new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(text), part => part.segment)
  }
  return Array.from(text)
}

export function wrapText(ctx, text, width) {
  const lines = []
  let line = ''
  for (const char of characters(text)) {
    if (line && ctx.measureText(line + char).width > width) {
      // Closing marks stay with the character before them.
      if (/^[、。，．！？!?」』）)ー〜…ぁぃぅぇぉっゃゅょァィゥェォッャュョ]$/.test(char)) {
        const all = characters(line)
        const last = all.pop()
        if (all.length) {
          lines.push(all.join(''))
          line = last + char
          continue
        }
      }
      lines.push(line)
      line = char.trim() ? char : ''
    } else {
      line += char
    }
  }
  if (line) lines.push(line)
  return lines
}

function fitLine(ctx, text, width, max, min, weight) {
  let size = max
  ctx.font = font(size, weight)
  while (size > min && ctx.measureText(text).width > width) {
    size -= 1
    ctx.font = font(size, weight)
  }
  if (ctx.measureText(text).width <= width) return { text, size }
  const chars = characters(text)
  while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > width) chars.pop()
  return { text: chars.join('') + '…', size }
}

function box(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Fills the box like object-fit: cover. The top of a portrait matters most, so it is kept.
function cover(ctx, image, x, y, w, h, vertical = 0) {
  const scale = Math.max(w / image.width, h / image.height)
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) * vertical, sw, sh, x, y, w, h)
}

function drawBackground(ctx, design, backdrop) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT)
  gradient.addColorStop(0, design.from)
  gradient.addColorStop(1, design.to)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  if (backdrop) {
    ctx.save()
    ctx.globalAlpha = .5
    cover(ctx, backdrop, 0, 0, CARD_WIDTH, CARD_HEIGHT, .5)
    ctx.restore()
    ctx.fillStyle = '#0a070d99'
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
    return
  }
  ctx.save()
  const glow = ctx.createRadialGradient(1080, 80, 60, 1080, 80, 420)
  glow.addColorStop(0, design.moon + '55')
  glow.addColorStop(1, design.moon + '00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  ctx.globalAlpha = .3
  ctx.fillStyle = design.moon
  ctx.beginPath()
  ctx.arc(1080, 80, 110, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = .22
  ctx.fillStyle = design.ink === '#40202a' ? '#d98f86' : '#000000'
  ctx.beginPath()
  ctx.moveTo(0, 560)
  ctx.bezierCurveTo(260, 470, 420, 640, 700, 560)
  ctx.bezierCurveTo(900, 500, 1040, 610, 1200, 540)
  ctx.lineTo(1200, 675)
  ctx.lineTo(0, 675)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawPortrait(ctx, design, role, lift) {
  const x = 40, y = 40, w = 390, h = CARD_HEIGHT - 80
  ctx.save()
  box(ctx, x, y, w, h, 20)
  ctx.clip()
  ctx.fillStyle = '#12101a'
  ctx.fillRect(x, y, w, h)
  if (role?.image) {
    cover(ctx, role.image, x, y, w, h)
  } else {
    ctx.save()
    ctx.translate(x + w / 2 - 126, y + 150)
    ctx.scale(4.5, 4.5)
    for (const [color, path] of WOLF_MARK) {
      ctx.fillStyle = color
      ctx.fill(new Path2D(path))
    }
    ctx.restore()
  }
  if (role) {
    const top = y + h - 210 - lift
    const shade = ctx.createLinearGradient(0, top, 0, y + h)
    shade.addColorStop(0, '#07091000')
    shade.addColorStop(.6, '#070910cc')
    shade.addColorStop(1, '#070910f5')
    ctx.fillStyle = shade
    ctx.fillRect(x, top, w, 210 + lift)
    ctx.fillStyle = role.color
    ctx.font = font(22)
    ctx.fillText('◆ ' + role.team, x + 26, y + h - 80 - lift)
    ctx.fillStyle = '#ffffff'
    const name = fitLine(ctx, role.name, w - 52, 46, 24, 800)
    ctx.fillText(name.text, x + 26, y + h - 28 - lift)
  }
  ctx.restore()
  ctx.strokeStyle = design.accent
  ctx.lineWidth = 3
  box(ctx, x, y, w, h, 20)
  ctx.stroke()
}

// Lays every row out at one text size. Returns the drawing steps and the height they need.
// pack puts two neighbouring rows on one line when each fits in half the width.
function layoutRows(ctx, design, rows, comment, x, width, { size, rowGap, pack }) {
  const steps = []
  const labelWidth = size * 4.7
  const chipHeight = Math.round(size * 1.6)
  const gap = Math.round(size * .36)
  const half = width / 2

  ctx.font = font(size * .92)
  const chips = rows.map(row => row.items.map(item => {
    const face = item.image ? chipHeight : 0
    return { ...item, face, w: ctx.measureText(item.text).width + size * (face ? .95 : 1.1) + face }
  }))
  const narrow = items => labelWidth + items.reduce((sum, chip) => sum + chip.w + gap, 0) <= half

  function drawChip(chip, cx, cy) {
    ctx.fillStyle = design.chip
    box(ctx, cx, cy, chip.w, chipHeight, chipHeight / 2)
    ctx.fill()
    if (chip.face) {
      const { image, face } = chip
      const side = image.width * .62
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx + face / 2, cy + face / 2, face / 2 - 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(image, image.width * .19, image.height * .1, side, side, cx, cy, face, face)
      ctx.restore()
    }
    ctx.fillStyle = design.ink
    ctx.font = font(size * .92)
    ctx.fillText(chip.text, cx + chip.face + size * (chip.face ? .35 : .55), cy + chipHeight * .69)
  }

  // Adds one row and returns the y below its last line of chips.
  function addRow(index, left, right, top) {
    let cx = left + labelWidth
    let cy = top
    for (const chip of chips[index]) {
      if (cx > left + labelWidth && cx + chip.w > right) {
        cx = left + labelWidth
        cy += chipHeight + gap
      }
      const at = [cx, cy]
      steps.push(offset => drawChip(chip, at[0], at[1] + offset))
      cx += chip.w + gap
    }
    steps.push(offset => {
      ctx.fillStyle = design.accent
      ctx.font = font(size * .8)
      ctx.fillText(rows[index].label, left, top + offset + chipHeight * .67)
    })
    return cy + chipHeight
  }

  let y = 0
  for (let i = 0; i < rows.length; i++) {
    const top = y
    y = addRow(i, x, x + width, top)
    if (pack && i + 1 < rows.length && narrow(chips[i]) && narrow(chips[i + 1])) {
      i += 1
      addRow(i, x + half, x + width, top)
    }
    y += size * rowGap
  }
  if (!comment) return { steps, height: rows.length ? y - size * rowGap : 0 }

  ctx.font = font(size, 500)
  const pad = size * .7
  const lines = wrapText(ctx, comment, width - pad * 2)
  const lineHeight = size * 1.5
  const top = y + size * .1
  const height = lines.length * lineHeight + pad * 1.2
  steps.push(offset => {
    ctx.fillStyle = design.chip
    box(ctx, x, top + offset, width, height, 14)
    ctx.fill()
    ctx.fillStyle = design.accent
    ctx.fillRect(x, top + offset + 12, 5, height - 24)
    ctx.fillStyle = design.ink
    ctx.font = font(size, 500)
    lines.forEach((line, index) => ctx.fillText(line, x + pad, top + offset + pad * .6 + lineHeight * (index + .72)))
  })
  return { steps, height: top + height }
}

// The largest text that fits, then the widest spacing that still fits at that size.
function fitRows(ctx, design, rows, comment, x, width, height) {
  const attempt = options => layoutRows(ctx, design, rows, comment, x, width, options)
  for (let size = 38; size >= 14; size--) {
    for (const pack of [false, true]) {
      if (attempt({ size, rowGap: .45, pack }).height > height) continue
      let rowGap = 1
      while (rowGap > .45 && attempt({ size, rowGap, pack }).height > height) rowGap -= .05
      return { size, ...attempt({ size, rowGap: Math.max(rowGap, .45), pack }) }
    }
  }
  return { size: 14, ...attempt({ size: 14, rowGap: .3, pack: true }) }
}

/**
 * card: { name, design, favorites: [{ name, team, color, image }], rows: [{ label, items: [{ text, image }] }], comment, backdrop }
 * The caller sets the scale of the context. captionLift moves the big role's name up, for services that print over the lower edge.
 */
export function drawCard(ctx, card, { captionLift = 0 } = {}) {
  const design = DESIGNS[card.design] || DESIGNS.moon
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  drawBackground(ctx, design, card.backdrop)
  drawPortrait(ctx, design, card.favorites[0], captionLift)

  const x = 470
  const width = CARD_WIDTH - 44 - x
  ctx.fillStyle = design.sub
  ctx.font = font(21)
  ctx.fillText('人狼ジャッジメント 自己紹介カード', x, 62)
  ctx.fillStyle = design.ink
  const name = fitLine(ctx, card.name, width, 60, 30, 800)
  ctx.fillText(name.text, x, 132)
  ctx.fillStyle = design.accent
  ctx.fillRect(x, 154, 72, 4)
  ctx.fillStyle = design.line
  ctx.fillRect(x + 72, 155, width - 72, 2)

  const top = 182
  const bottom = 610
  const layout = fitRows(ctx, design, card.rows, card.comment, x, width, bottom - top)
  for (const step of layout.steps) step(top)

  ctx.fillStyle = design.sub
  ctx.font = font(18, 500)
  ctx.textAlign = 'right'
  ctx.fillText('jinro.toukanno.com で作成（非公式ファンサイト）', x + width, 640)
  ctx.textAlign = 'left'
  return { size: layout.size, height: layout.height }
}
