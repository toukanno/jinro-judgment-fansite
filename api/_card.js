// Shared by the two share link functions. Vercel does not publish files that start with an underscore.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { decodeCard } from '../js/profile-card-data.js'

const file = path => new URL('../' + path, import.meta.url)

// The same static scripts the browser loads.
const { roles, teams, portrait } = runInNewContext(
  ['roles-data', 'role-art'].map(name => readFileSync(file('public/js/' + name + '.js'), 'utf8')).join('\n')
    + '\n;({ roles: ROLES_DATA, teams: TEAM_INFO, portrait: rolePortrait })',
  { document: { addEventListener() {} } },
)
export { roles, teams, file }
export const portraitFile = name => file('public/' + portrait(name).match(/src="([\w/]+\.webp)"/)[1])

const roleNames = Array.from(roles, role => role.name)

// The code arrives through the rewrites in vercel.json. Returns { code, card }, where card is null for a broken link.
export function readRequest(request) {
  const url = new URL(request.url, 'https://jinro.toukanno.com')
  const code = url.searchParams.get('code') ?? url.pathname.match(/^\/card\/([\w-]+)/)?.[1] ?? ''
  return { code, card: decodeCard(code, roleNames) }
}
