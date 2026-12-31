/* global ROLES_DATA, TEAM_INFO, rolePortrait, roleSearchText, normalizeRoleText */
import { drawCard, DESIGNS, CARD_WIDTH, CARD_HEIGHT, CARD_FONTS } from './profile-card-draw.js'
import { CHOICES, MAX_FAVORITES, cardContent, cardName, cleanCard, emptyCard, encodeCard } from './profile-card-data.js'

const $ = selector => document.querySelector(selector)
const STORAGE_KEY = 'jg-profile-card'
const IMAGE_SCALE = 4 / 3 // 1600 x 900
const roleNames = ROLES_DATA.map(role => role.name)

function restore() {
  try { return cleanCard(JSON.parse(localStorage.getItem(STORAGE_KEY)), roleNames) } catch { return emptyCard() }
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
  const [content] = await Promise.all([
    cardContent(card, { roles: ROLES_DATA, teams: TEAM_INFO, portrait: loadPortrait, backdrop: () => loadImage('art/blood-moon.webp') }),
    loadFonts([cardName(card), card.comment, card.weak, ...card.favorites, ...CHOICES.flatMap(({ key, label }) => [label, ...card[key]]),
      ...Object.values(TEAM_INFO).map(team => team.name),
      '人狼ジャッジメント自己紹介カード好きな苦手役職で作成（非公式ファンサイト）jinro.toukanno.com…◆'].join('')),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH * IMAGE_SCALE
  canvas.height = CARD_HEIGHT * IMAGE_SCALE
  const ctx = canvas.getContext('2d')
  ctx.scale(IMAGE_SCALE, IMAGE_SCALE)
  drawCard(ctx, content)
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
  const parts = [cardName(state) + 'の自己紹介カード']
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
  try {
    // Safari only accepts the write while the tap is being handled, so it gets the promise itself.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': currentImage() })])
    say('画像をコピーしました。投稿画面に貼り付けられます。')
  } catch {
    say('コピーできませんでした。「画像を保存」を使ってください。')
  }
})

// ----- Post on X -----
// X's web form takes no picture, but it shows the one that belongs to a link. So the link holds the card itself,
// and /card/ (the api folder) draws it. Copies of this site elsewhere have no functions: always use the public address.
const cardUrl = () => 'https://jinro.toukanno.com/card/' + encodeCard(state)

// X refuses the same text twice, so the text says whose card it is.
function postUrl() {
  const name = state.name.trim()
  const text = [
    name ? name + 'の人狼ジャッジメント自己紹介カードです！' : '人狼ジャッジメントの自己紹介カードを作りました！',
    state.favorites.length ? '好きな役職は' + state.favorites.join('、') : '',
    '#人狼ジャッジメント',
  ].filter(Boolean).join('\n')
  return 'https://x.com/intent/post?' + new URLSearchParams({ text, url: cardUrl() })
}

// Returns true only when the new tab is known to be open. Some extensions that stop pop-ups remove window.open.
function openX() {
  const url = postUrl()
  if (typeof window.open === 'function') {
    const opened = window.open(url, '_blank')
    if (opened) opened.opener = null
    return Boolean(opened)
  }
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  document.body.append(link)
  link.click()
  link.remove()
  return false
}

function postOnX() {
  // The page and the picture take longest the first time. Asking for both now has them ready when X comes.
  for (const url of [cardUrl(), cardUrl() + '.jpg']) {
    fetch(url, { mode: 'no-cors', keepalive: true }).catch(() => { /* X asks for it again. */ })
  }
  const opened = openX()
  // X looks at a link it has never seen in its own time, and its form does not always show the result by itself.
  say('Xの投稿画面を開きました。カードの絵が出ないときは、Xの画面を読み込み直すか、もう一度「Xでつぶやく」を押してください。', true)
  if (opened) return
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.textContent = 'Xが開かないときはここを押す'
  retry.addEventListener('click', openX)
  status.append(' ', retry)
}

for (const button of document.querySelectorAll('.pc-go')) button.addEventListener('click', postOnX)

$('#pc-reset').addEventListener('click', () => {
  if (!confirm('入力した内容を全部消しますか？')) return
  state = emptyCard()
  roleSearch.value = teamSelect.value = ''
  filterRoles()
  fillForm()
  changed()
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* Nothing was saved. */ }
  say('入力を消しました。')
})

fillForm()
render()
