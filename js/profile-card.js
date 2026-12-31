/* global ROLES_DATA, TEAM_INFO, rolePortrait, roleSearchText, normalizeRoleText */
import { drawCard, DESIGNS, CARD_WIDTH, CARD_HEIGHT, CARD_FONTS } from './profile-card-draw.js'

const $ = selector => document.querySelector(selector)
const STORAGE_KEY = 'jg-profile-card'
const IMAGE_SCALE = 4 / 3 // 1600 x 900
const MAX_FAVORITES = 3
const NO_NAME = '名無しさん'

const CHOICES = [
  { key: 'career', label: 'プレイ歴', max: 1, options: ['始めたばかり', '半年くらい', '1年くらい', '2〜3年', '4年以上'] },
  { key: 'style', label: 'スタイル', title: 'プレイスタイル', max: 3, options: ['論理派', '直感派', 'まとめ役', '盛り上げ役', '聞き役', '騙りが好き', '潜伏が好き', '初心者', 'エンジョイ勢', 'ガチ勢'] },
  { key: 'rooms', label: 'よく遊ぶ', title: 'よく遊ぶ部屋', max: 2, options: ['少人数', '中人数', '大人数', '初心者部屋', '女王部屋', '身内部屋', 'なりきり部屋', 'なんでも'] },
  { key: 'time', label: '活動時間', max: 3, options: ['朝', '昼', '夕方', '夜', '深夜', '平日', '休日', '不定期'] },
  { key: 'social', label: '交流', max: 1, options: ['フレンド募集中', '一緒に遊ぶ人募集中', '気軽に話しかけて', 'まったり遊びたい'] },
]

const emptyState = () => ({ name: '', favorites: [], weak: '', comment: '', design: 'moon', ...Object.fromEntries(CHOICES.map(c => [c.key, []])) })
const rolesByName = new Map(ROLES_DATA.map(role => [role.name, role]))

// Saved data can come from an older version of this page, so only known values are kept.
function restore() {
  const state = emptyState()
  let saved
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) } catch { /* Start empty. */ }
  if (!saved || typeof saved !== 'object') return state
  const known = (list, options, max) => Array.isArray(list) ? [...new Set(list)].filter(item => options.includes(item)).slice(0, max) : []
  if (typeof saved.name === 'string') state.name = saved.name.slice(0, 20)
  if (typeof saved.comment === 'string') state.comment = saved.comment.slice(0, 60)
  if (Object.hasOwn(DESIGNS, saved.design)) state.design = saved.design
  if (rolesByName.has(saved.weak)) state.weak = saved.weak
  state.favorites = known(saved.favorites, [...rolesByName.keys()], MAX_FAVORITES)
  for (const { key, options, max } of CHOICES) state[key] = known(saved[key], options, max)
  return state
}

let state = restore()
const status = $('#pc-status')
let statusTimer
function say(message, keep = false) {
  status.textContent = message
  clearTimeout(statusTimer)
  if (keep) return
  statusTimer = setTimeout(() => { status.textContent = '' }, 6000)
}

// ----- Card image -----
const images = new Map()
function loadImage(src) {
  if (!images.has(src)) {
    images.set(src, new Promise(resolve => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => { images.delete(src); resolve(null) } // Draw without it, and try again next time.
      image.src = src
    }))
  }
  return images.get(src)
}

function portraitSource(name) {
  const template = document.createElement('template')
  template.innerHTML = rolePortrait(name)
  return template.content.querySelector('img')?.getAttribute('src')
}

function loadPortrait(name) {
  const src = portraitSource(name)
  return src ? loadImage(src) : null
}

// The web font arrives in pieces by character. Slow networks fall back to the device's own font.
function loadFonts(text) {
  if (!document.fonts?.load) return
  const wait = new Promise(resolve => setTimeout(resolve, 3000))
  return Promise.race([Promise.allSettled(CARD_FONTS.map(font => document.fonts.load(font, text))), wait])
}

async function makeImage(card) {
  const favorites = card.favorites.map(name => rolesByName.get(name))
  const rows = CHOICES.filter(({ key }) => card[key].length)
    .map(({ key, label }) => ({ label, items: card[key].map(text => ({ text })) }))
  const name = card.name.trim() || NO_NAME
  const comment = card.comment.replace(/\s+/g, ' ').trim()
  const text = [name, comment, card.weak, ...favorites.flatMap(role => [role.name, TEAM_INFO[role.team].name]),
    ...rows.flatMap(row => [row.label, ...row.items.map(item => item.text)]),
    '人狼ジャッジメント自己紹介カード好きな苦手役職で作成（非公式ファンサイト）jinro.toukanno.com…◆'].join('')
  const [backdrop, weakImage, portraits] = await Promise.all([
    card.design === 'moon' ? loadImage('art/blood-moon.webp') : null,
    card.weak ? loadPortrait(card.weak) : null,
    Promise.all(card.favorites.map(loadPortrait)),
    loadFonts(text),
  ])
  if (card.weak) rows.unshift({ label: '苦手な役職', items: [{ text: card.weak, image: weakImage }] })
  if (favorites.length) {
    rows.unshift({ label: '好きな役職', items: favorites.map((role, index) => ({ text: role.name, image: portraits[index] })) })
  }

  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH * IMAGE_SCALE
  canvas.height = CARD_HEIGHT * IMAGE_SCALE
  const ctx = canvas.getContext('2d')
  ctx.scale(IMAGE_SCALE, IMAGE_SCALE)
  drawCard(ctx, {
    name, comment, rows, backdrop, design: card.design,
    favorites: favorites.map((role, index) => ({
      name: role.name, team: TEAM_INFO[role.team].name, color: TEAM_INFO[role.team].color, image: portraits[index],
    })),
  })
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Canvas export failed')
  return blob
}

const preview = $('#pc-image')
let latest = null
let timer
let previewUrl
function render() {
  clearTimeout(timer)
  timer = undefined
  const job = makeImage(structuredClone(state))
  latest = job
  job.then(blob => {
    if (latest !== job) return
    const old = previewUrl
    previewUrl = URL.createObjectURL(blob)
    preview.src = previewUrl
    preview.alt = describe()
    preview.hidden = false
    $('#pc-loading').hidden = true
    if (old) URL.revokeObjectURL(old)
  }).catch(error => {
    console.warn('Card image failed:', error)
    if (latest !== job) return
    latest = null // The next button press tries again.
    say('カードを作れませんでした。ページを読み込み直してください。')
  })
  return job
}

// Whatever was typed last is always in the image that leaves this page.
const currentImage = () => timer || !latest ? render() : latest

function describe() {
  const parts = [(state.name.trim() || NO_NAME) + 'の自己紹介カード']
  if (state.favorites.length) parts.push('好きな役職は' + state.favorites.join('、'))
  return parts.join('。')
}

function changed() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* The card still works without saving. */ }
  clearTimeout(timer)
  timer = setTimeout(render, 200)
}

// ----- Form -----
const nameInput = $('#pc-name')
const commentInput = $('#pc-comment')
nameInput.addEventListener('input', () => { state.name = nameInput.value; changed() })
commentInput.addEventListener('input', () => {
  state.comment = commentInput.value
  $('#pc-count').textContent = commentInput.value.length
  changed()
})
$('#pc-form').addEventListener('submit', event => { event.preventDefault(); document.activeElement?.blur() })

const roleList = $('#pc-roles')
const roleButtons = new Map()
for (const role of ROLES_DATA) {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.team = role.team
  button.dataset.search = roleSearchText(role)
  button.innerHTML = rolePortrait(role.name)
  button.append(role.name)
  button.addEventListener('click', () => toggleFavorite(role.name))
  roleButtons.set(role.name, button)
  roleList.append(button)
}

function toggleFavorite(name) {
  if (state.favorites.includes(name)) {
    state.favorites = state.favorites.filter(item => item !== name)
  } else if (state.favorites.length < MAX_FAVORITES) {
    state.favorites = [...state.favorites, name]
  } else {
    pickedNote.textContent = `${MAX_FAVORITES}つまで選べます。どれかを外してください。`
    return
  }
  syncFavorites()
  changed()
}

const picked = $('#pc-picked')
const pickedNote = document.createElement('p')
pickedNote.className = 'pc-note pc-picked-note'
pickedNote.setAttribute('role', 'status')
picked.after(pickedNote)
function syncFavorites() {
  pickedNote.textContent = ''
  for (const [name, button] of roleButtons) {
    const order = state.favorites.indexOf(name) + 1
    button.setAttribute('aria-pressed', String(order > 0))
    if (order) button.dataset.order = order
    else delete button.dataset.order
  }
  picked.replaceChildren(...state.favorites.map((name, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = `${index + 1}. ${name} ×`
    button.setAttribute('aria-label', name + 'を外す')
    button.addEventListener('click', () => {
      toggleFavorite(name)
      const rest = picked.querySelectorAll('button')
      ;(rest[index] || rest[index - 1] || roleSearch).focus({ preventScroll: true })
    })
    return button
  }))
}

const roleSearch = $('#pc-search')
const teamSelect = $('#pc-team')
const weakSelect = $('#pc-weak')
function filterRoles() {
  const words = normalizeRoleText(roleSearch.value).split(/\s+/)
  let found = 0
  for (const button of roleButtons.values()) {
    const show = (!teamSelect.value || button.dataset.team === teamSelect.value) && words.every(word => button.dataset.search.includes(word))
    button.hidden = !show
    if (show) found += 1
  }
  roleList.hidden = !found
  $('#pc-roles-empty').hidden = found > 0
  roleList.scrollTop = 0
}
for (const [team, info] of Object.entries(TEAM_INFO)) {
  const roles = ROLES_DATA.filter(role => role.team === team)
  if (!roles.length) continue
  teamSelect.add(new Option(info.name, team))
  const group = document.createElement('optgroup')
  group.label = info.name
  group.append(...roles.map(role => new Option(role.name, role.name)))
  weakSelect.append(group)
}
roleSearch.addEventListener('input', filterRoles)
teamSelect.addEventListener('change', filterRoles)
// Enter in the search box must not leave the field.
roleSearch.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault() })
weakSelect.addEventListener('change', () => { state.weak = weakSelect.value; changed() })

const syncChoices = []
function addChoice({ key, title, label, max, options }, extra) {
  const field = document.createElement('fieldset')
  field.className = 'pc-field'
  const legend = document.createElement('legend')
  legend.textContent = title || label
  if (max > 1) {
    const hint = document.createElement('small')
    hint.textContent = max + 'つまで'
    legend.append(' ', hint)
  }
  const list = document.createElement('div')
  list.className = 'pc-options'
  const inputs = options.map(({ value, text, swatch }) => {
    const item = document.createElement('label')
    const input = document.createElement('input')
    input.type = extra?.required ? 'radio' : 'checkbox'
    input.name = 'pc-' + key
    input.value = value
    const face = document.createElement('span')
    if (swatch) {
      const dot = document.createElement('i')
      dot.className = 'pc-swatch'
      dot.style.background = swatch
      face.append(dot)
    }
    face.append(text)
    item.append(input, face)
    list.append(item)
    input.addEventListener('change', () => {
      if (extra?.required) state[key] = value
      else if (!input.checked) state[key] = state[key].filter(item => item !== value)
      else state[key] = max === 1 ? [value] : [...state[key], value]
      sync()
      changed()
    })
    return input
  })
  function sync() {
    const chosen = [state[key]].flat()
    for (const input of inputs) {
      input.checked = chosen.includes(input.value)
      // With a single choice, picking another one replaces it.
      input.disabled = max > 1 && chosen.length >= max && !input.checked
    }
  }
  syncChoices.push(sync)
  field.append(legend, list)
  $('#pc-choices').append(field)
}
for (const choice of CHOICES) addChoice({ ...choice, options: choice.options.map(value => ({ value, text: value })) })
addChoice({
  key: 'design', label: 'カードの色', max: 1,
  options: Object.entries(DESIGNS).map(([value, design]) => ({ value, text: design.label, swatch: `linear-gradient(135deg, ${design.from} 45%, ${design.accent} 55%)` })),
}, { required: true })

function fillForm() {
  nameInput.value = state.name
  commentInput.value = state.comment
  $('#pc-count').textContent = state.comment.length
  weakSelect.value = state.weak
  syncFavorites()
  for (const sync of syncChoices) sync()
}

// ----- Buttons -----
const FILE_NAME = 'jinro-profile-card.png'
const toFile = blob => new File([blob], FILE_NAME, { type: 'image/png' })

$('#pc-save').addEventListener('click', async () => {
  try {
    const url = URL.createObjectURL(await currentImage())
    const link = document.createElement('a')
    link.href = url
    link.download = FILE_NAME
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    say('画像の保存を始めました。')
  } catch {
    say('画像を保存できませんでした。カードを長押しか右クリックして保存してください。')
  }
})

const shareButton = $('#pc-share')
try {
  shareButton.hidden = !navigator.canShare?.({ files: [toFile(new Blob([''], { type: 'image/png' }))] })
} catch { /* Sharing files is not supported. */ }
shareButton.addEventListener('click', async () => {
  try {
    await navigator.share({ files: [toFile(await currentImage())] })
  } catch (error) {
    if (error.name !== 'AbortError') say('共有できませんでした。「画像を保存」を使ってください。')
  }
})

const copyButton = $('#pc-copy')
copyButton.hidden = !(navigator.clipboard?.write && window.ClipboardItem)
copyButton.addEventListener('click', async () => {
  say(await copyImage() ? '画像をコピーしました。投稿画面に貼り付けられます。' : 'コピーできませんでした。「画像を保存」を使ってください。')
})

// ----- Post on X -----
const POST_TEXT = '人狼ジャッジメントの自己紹介カードを作りました！\n#人狼ジャッジメント'
const PAGE_URL = 'https://jinro.toukanno.com/profile-card.html'
const POST_URL = 'https://x.com/intent/post?' + new URLSearchParams({ text: POST_TEXT, url: PAGE_URL })
// X's web form takes no image, so it is copied for pasting. Sharing the file itself stays a separate button:
// desktop browsers offer it too, and their share sheet often has no X in it.
const touch = matchMedia('(pointer: coarse)').matches
const PASTE = touch ? '投稿の欄を長押しして貼り付けてください。' : '投稿の欄に貼り付けてください（Ctrl+V、Macは⌘V）。'
$('#pc-post-help').textContent = '「Xでつぶやく」を押すと、カードの画像をコピーしてXの投稿画面を開きます。画像は自動では付かないので、' + PASTE

async function copyImage() {
  if (copyButton.hidden) return false
  const giveUp = new Promise(resolve => setTimeout(resolve, 3000, false))
  try {
    // Safari only accepts the write while the tap is being handled, so it gets the promise itself.
    const write = navigator.clipboard.write([new ClipboardItem({ 'image/png': currentImage() })])
    return await Promise.race([write.then(() => true), giveUp])
  } catch {
    return false
  }
}

// Returns true only when the new tab is known to be open. Some extensions that stop pop-ups remove window.open.
function openX() {
  if (typeof window.open === 'function') {
    const opened = window.open(POST_URL, '_blank')
    if (opened) opened.opener = null
    return Boolean(opened)
  }
  const link = document.createElement('a')
  link.href = POST_URL
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  document.body.append(link)
  link.click()
  link.remove()
  return false
}

async function copyAndOpenX() {
  // The copy goes first: a page that has lost focus to the new tab may not write to the clipboard.
  const copied = await copyImage()
  const opened = openX()
  say(copied
    ? '画像をコピーしました。Xの' + PASTE
    : '画像をコピーできませんでした。「画像を保存」をして、Xの投稿に付けてください。', true)
  if (opened) return
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.textContent = 'Xが開かないときはここを押す'
  retry.addEventListener('click', openX)
  status.append(' ', retry)
}

for (const button of document.querySelectorAll('.pc-go')) button.addEventListener('click', copyAndOpenX)

$('#pc-reset').addEventListener('click', () => {
  if (!confirm('入力した内容を全部消しますか？')) return
  state = emptyState()
  roleSearch.value = teamSelect.value = ''
  filterRoles()
  fillForm()
  changed()
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* Nothing was saved. */ }
  say('入力を消しました。')
})

fillForm()
render()
