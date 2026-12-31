// What a self-introduction card can hold, and how it travels in a link.
// The maker page and the share link's functions (api/) both use this file, so it touches no DOM and no Node API.
import { DESIGNS } from './profile-card-draw.js'

export const MAX_FAVORITES = 3
export const NO_NAME = '名無しさん'
const NAME_LENGTH = 20
const COMMENT_LENGTH = 60

// Links store the position of an option: add new ones at the end only, ten at most, and never remove one.
export const CHOICES = [
  { key: 'career', label: 'プレイ歴', max: 1, options: ['始めたばかり', '半年くらい', '1年くらい', '2〜3年', '4年以上'] },
  { key: 'style', label: 'スタイル', title: 'プレイスタイル', max: 3, options: ['論理派', '直感派', 'まとめ役', '盛り上げ役', '聞き役', '騙りが好き', '潜伏が好き', '初心者', 'エンジョイ勢', 'ガチ勢'] },
  { key: 'rooms', label: 'よく遊ぶ', title: 'よく遊ぶ部屋', max: 2, options: ['少人数', '中人数', '大人数', '初心者部屋', '女王部屋', '身内部屋', 'なりきり部屋', 'なんでも'] },
  { key: 'time', label: '活動時間', max: 3, options: ['朝', '昼', '夕方', '夜', '深夜', '平日', '休日', '不定期'] },
  { key: 'social', label: '交流', max: 1, options: ['フレンド募集中', '一緒に遊ぶ人募集中', '気軽に話しかけて', 'まったり遊びたい'] },
]

export const emptyCard = () => ({ name: '', favorites: [], weak: '', comment: '', design: 'moon', ...Object.fromEntries(CHOICES.map(c => [c.key, []])) })

// Keeps known values only. Data can come from an older version of the page, or from a link that anyone wrote by hand.
export function cleanCard(data, roleNames) {
  const card = emptyCard()
  if (!data || typeof data !== 'object') return card
  const known = (list, options, max) => Array.isArray(list) ? [...new Set(list)].filter(item => options.includes(item)).slice(0, max) : []
  if (typeof data.name === 'string') card.name = data.name.slice(0, NAME_LENGTH)
  if (typeof data.comment === 'string') card.comment = data.comment.slice(0, COMMENT_LENGTH)
  if (Object.hasOwn(DESIGNS, data.design)) card.design = data.design
  if (roleNames.includes(data.weak)) card.weak = data.weak
  card.favorites = known(data.favorites, roleNames, MAX_FAVORITES)
  for (const { key, options, max } of CHOICES) card[key] = known(data[key], options, max)
  return card
}

export const cardName = card => card.name.trim() || NO_NAME
export const cardComment = card => card.comment.replace(/\s+/g, ' ').trim()

const VERSION = 1

// The whole card goes into the link, so nothing has to be stored for it.
export function encodeCard(card) {
  const picks = CHOICES.map(({ key, options }) => card[key].map(item => options.indexOf(item)).join(''))
  const bytes = new TextEncoder().encode(JSON.stringify([VERSION, card.design, card.favorites, card.weak, picks, card.name.trim(), cardComment(card)]))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

// Returns null for anything that is not a card.
export function decodeCard(code, roleNames) {
  if (typeof code !== 'string' || !/^[\w-]{20,1000}$/.test(code)) return null
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0))
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!Array.isArray(data) || data[0] !== VERSION) return null
    const [, design, favorites, weak, picks, name, comment] = data
    const lists = CHOICES.map(({ key, options }, index) => [key, Array.from(String(picks?.[index] ?? ''), digit => options[digit])])
    // Control and text direction marks could break the page or disguise the text.
    const plain = text => typeof text === 'string' ? text.replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2028\u2029\u2066-\u2069]/gu, '') : ''
    return cleanCard({ design, favorites, weak, name: plain(name), comment: plain(comment), ...Object.fromEntries(lists) }, roleNames)
  } catch {
    return null
  }
}

// Everything drawCard needs. portrait(roleName) and backdrop() load a picture, or give null.
export async function cardContent(card, { roles, teams, portrait, backdrop }) {
  const favorites = card.favorites.map(name => roles.find(role => role.name === name))
  const rows = CHOICES.filter(({ key }) => card[key].length)
    .map(({ key, label }) => ({ label, items: card[key].map(text => ({ text })) }))
  const [background, weakImage, portraits] = await Promise.all([
    card.design === 'moon' ? backdrop() : null,
    card.weak ? portrait(card.weak) : null,
    Promise.all(card.favorites.map(portrait)),
  ])
  if (card.weak) rows.unshift({ label: '苦手な役職', items: [{ text: card.weak, image: weakImage }] })
  if (favorites.length) {
    rows.unshift({ label: '好きな役職', items: favorites.map((role, index) => ({ text: role.name, image: portraits[index] })) })
  }
  return {
    name: cardName(card), comment: cardComment(card), rows, backdrop: background, design: card.design,
    favorites: favorites.map((role, index) => ({
      name: role.name, team: teams[role.team].name, color: teams[role.team].color, image: portraits[index],
    })),
  }
}
