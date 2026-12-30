/* global TEAM_INFO, rolePortrait, ALL_ROLES, CATALOG_ROLES, roleSearchText, findCatalogRole, normalizeRoleText */
const $ = selector => document.querySelector(selector)
const menu = $('#toggle')
const nav = $('#navigation')
function showMenu(open) {
  nav.classList.toggle('expanded', open)
  menu.setAttribute('aria-expanded', String(open))
  if (open) nav.querySelector('a').focus({preventScroll: true})
}
menu.hidden = false
menu.addEventListener('click', () => showMenu(!nav.classList.contains('expanded')))
document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false) })
document.addEventListener('focusin', e => { if (!e.target.closest('.bar')) showMenu(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('expanded')) {
    showMenu(false)
    menu.focus()
  }
})

const search = $('#role-search')
const side = $('#role-side')
const favorites = $('#favorites')
const clear = $('#clear')
const grid = $('#role-grid')
const results = $('#results')
const matches = $('#role-matches')
const pages = [...document.querySelectorAll('#directory .links a')]
const storageKey = 'jg-favorite-roles'
const saved = new Set()
let onlyFavorites = false
let allRoles = false
let noticeTimeout
let memoryOnly = false

function readBookmarks() {
  if (memoryOnly) return
  try {
    const names = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (Array.isArray(names)) {
      saved.clear()
      for (const name of names) {
        const role = typeof name === 'string' && findCatalogRole(name)
        if (role) saved.add(role.name)
      }
    }
  } catch { /* Keep the last usable state if storage is unavailable. */ }
}

function refreshBookmarks() {
  readBookmarks()
  grid.querySelectorAll('.save').forEach(syncButton)
  render()
}

function notify(message) {
  const notice = $('#notice')
  notice.textContent = message
  clearTimeout(noticeTimeout)
  noticeTimeout = setTimeout(() => { notice.textContent = '' }, 2400)
}

function syncButton(btn) {
  const name = btn.dataset.name
  const active = saved.has(name)
  btn.setAttribute('aria-pressed', String(active))
  btn.setAttribute('aria-label', name + (active ? 'をお気に入りから外す' : 'をお気に入りに追加'))
  btn.title = btn.getAttribute('aria-label')
}

function saveButton(name) {
  const btn = $('#save-template').content.firstElementChild.cloneNode(true)
  btn.dataset.name = name
  syncButton(btn)
  btn.addEventListener('click', () => {
    const remove = btn.getAttribute('aria-pressed') === 'true'
    readBookmarks()
    if (remove) saved.delete(name)
    else saved.add(name)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]))
      notify(name + (saved.has(name) ? 'をお気に入りに追加しました' : 'をお気に入りから外しました'))
    } catch {
      memoryOnly = true
      notify('端末に保存できないため、このページを開いている間だけ反映します。')
    }
    for (const button of document.querySelectorAll('.save')) syncButton(button)
    if (onlyFavorites) {
      const index = [...matches.querySelectorAll('.save')].indexOf(btn)
      render()
      const others = matches.querySelectorAll('.save')
      const next = others[index] || others[index - 1] || clear
      next.focus({preventScroll: true})
    }
  })
  return btn
}

function renderRole(role) {
  const row = document.createElement('article')
  row.className = 'match ' + role.team
  const link = document.createElement('a')
  link.href = 'character.html?role=' + encodeURIComponent(role.name)
  const tag = document.createElement('span')
  tag.className = 'faction'
  tag.textContent = (role.game === 'dungeon' ? 'ダンジョン人狼 · ' : role.game === 'extra' ? '公式一覧外 · ' : '') + TEAM_INFO[role.team].name
  const name = document.createElement('h3')
  name.textContent = role.name
  const ability = document.createElement('p')
  ability.textContent = role.description
  if (typeof rolePortrait === 'function') link.insertAdjacentHTML('afterbegin', rolePortrait(role.name))
  link.append(tag, name, ability)
  row.append(link, saveButton(role.name))
  return row
}

function normalize(value) { return normalizeRoleText(value) }

function render() {
  const query = normalize(search.value)
  const filtered = Boolean(query || side.value || onlyFavorites || allRoles)
  $('#roles-title span').textContent = onlyFavorites ? 'お気に入り' : query ? '検索結果' : filtered ? '役職一覧' : '注目の役職'
  favorites.setAttribute('aria-pressed', String(onlyFavorites))
  results.hidden = clear.hidden = !filtered
  grid.hidden = filtered
  if (!filtered) return

  const words = query.split(/\s+/)
  const hits = (onlyFavorites ? ALL_ROLES : CATALOG_ROLES).filter(role => {
    if (onlyFavorites && !saved.has(role.name)) return false
    if (side.value === 'dungeon' ? role.game !== 'dungeon' : side.value && side.value !== role.team) return false
    const index = roleSearchText(role) + ' ' + normalize(role.rarity)
    return words.every(word => index.includes(word))
  })
  // Name matches precede matches on the faction or ability.
  const exact = query && findCatalogRole(query)
  function rank(role) {
    const name = normalize(role.name)
    return role === exact ? 0 : name.includes(query) ? 1 : 2
  }
  hits.sort((a,b) => rank(a) - rank(b))
  const articles = query && !onlyFavorites && !side.value
    ? pages.filter(a => words.every(word => normalize(a.textContent).includes(word))) : []
  $('#page-matches').replaceChildren(...articles.map(link => link.cloneNode(true)))
  matches.replaceChildren(...hits.map(renderRole))
  let message = '役職 ' + hits.length + '件'
  if (articles.length) message += ' ・ 関連ページ ' + articles.length + '件'
  if (!hits.length && !articles.length) {
    message = onlyFavorites && !saved.size
      ? 'お気に入りはまだありません。役職カードのしおりを押すと、ここから開けます。'
      : '該当する情報がありません。検索語や陣営を変えてみてください。'
  }
  $('#role-status').textContent = message
}

function focusResults() {
  const roles = $('#roles')
  roles.focus({preventScroll: true})
  roles.scrollIntoView({block:'start'})
}
function reset() {
  search.value = side.value = ''
  onlyFavorites = allRoles = false
  render()
}

if (typeof CATALOG_ROLES !== 'undefined' && typeof TEAM_INFO !== 'undefined') {
  readBookmarks()
  window.addEventListener('storage', event => {
    if (!event.key || event.key === storageKey) refreshBookmarks()
  })
  for (const [id, team] of Object.entries(TEAM_INFO)) side.add(new Option(team.name, id))
  side.add(new Option('ダンジョン人狼', 'dungeon'))
  for (const card of grid.children) card.append(saveButton(card.dataset.role))
  search.addEventListener('input', () => {
    allRoles = false
    render()
  })
  side.addEventListener('change', render)
  $('#search-box').addEventListener('submit', event => {
    event.preventDefault()
    allRoles = !normalize(search.value)
    render()
    focusResults()
  })
  favorites.addEventListener('click', () => {
    onlyFavorites = !onlyFavorites
    search.value = side.value = ''
    allRoles = false
    render()
    focusResults()
  })
  clear.addEventListener('click', () => { reset(); focusResults() })
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest('input,select,textarea,[contenteditable]')) {
      event.preventDefault()
      search.focus()
    }
    if (event.key === 'Escape' && document.activeElement === search && !event.isComposing) reset()
  })
  $('#search-box').hidden = $('.select').hidden = favorites.hidden = false
  window.addEventListener('pageshow', refreshBookmarks)
  render()
}
