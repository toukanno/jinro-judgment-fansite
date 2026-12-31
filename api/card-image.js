// The picture that X and other services show for a card's link: /card/<code>.jpg
import { readFileSync } from 'node:fs'
import { createCanvas, GlobalFonts, loadImage, Path2D } from '@napi-rs/canvas'
import { cardContent } from '../js/profile-card-data.js'
import { drawCard, setCardFonts, CARD_WIDTH, CARD_HEIGHT } from '../js/profile-card-draw.js'
import { file, portraitFile, readRequest, roles, teams } from './_card.js'

const WIDTH = 1200
const HEIGHT = 630

globalThis.Path2D ??= Path2D
// One family per weight: the library keeps a single weight for a shared family name.
for (const weight of [500, 700, 800]) GlobalFonts.register(readFileSync(file(`api/_fonts/noto-sans-jp-${weight}.woff2`)), 'Card' + weight)
GlobalFonts.register(readFileSync(file('api/_fonts/noto-color-emoji.woff2')), 'CardEmoji')
setCardFonts(weight => `Card${weight}, CardEmoji`)

// The fonts here have no skin tones and no letters in the "math" styles, so both become the plain character.
const drawable = text => text.replace(/[\u{1f3fb}-\u{1f3ff}]/gu, '').replace(/[\u{1d400}-\u{1d7ff}]/gu, char => char.normalize('NFKC'))

async function draw(card) {
  const content = await cardContent({ ...card, name: drawable(card.name), comment: drawable(card.comment) }, {
    roles, teams,
    portrait: name => loadImage(readFileSync(portraitFile(name))),
    backdrop: () => loadImage(readFileSync(file('public/art/blood-moon.webp'))),
  })
  const canvas = createCanvas(WIDTH, HEIGHT)
  const ctx = canvas.getContext('2d')
  // Social pictures are a little lower than the card. Its margins are wide enough to trim.
  ctx.translate((WIDTH - CARD_WIDTH) / 2, (HEIGHT - CARD_HEIGHT) / 2)
  drawCard(ctx, content, { captionLift: 56 })
  return canvas.encode('jpeg', 88)
}

export async function GET(request) {
  const { card } = readRequest(request)
  const headers = { 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' }
  if (!card) return new Response('Not found', { status: 404, headers: { ...headers, 'Cache-Control': 'public, max-age=60', 'Content-Type': 'text/plain' } })
  // A code always gives the same picture, and a new deployment clears Vercel's cache.
  return new Response(await draw(card), {
    headers: { ...headers, 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=31536000' },
  })
}
