import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Check the same static scripts the browser loads, without running any page or advertising code.
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
assert.equal(read('js/roles-data.js'), read('public/js/roles-data.js'));
const scripts = ['roles-data', 'role-art', 'exclusion-data'].map(name => read('public/js/' + name + '.js'));
const { official, dungeon, all, lookup, search, normalize, portrait, teams, exclusions } = runInNewContext(
  scripts.join('\n') + `
  ({ official: ROLES_DATA, dungeon: DUNGEON_ROLES, all: ALL_ROLES, lookup: findCatalogRole, search: roleSearchText, normalize: normalizeRoleText,
     portrait: rolePortrait, teams: TEAM_INFO, exclusions: EXCLUSION_DATA })`,
  { document: { addEventListener() {} } },
);
assert.equal(official.length, 124);
assert.equal(dungeon.length, 36);
const names = new Set(official.map(role => role.name));
assert.equal(names.size, official.length);
for (const [query, expected] of Object.entries({
  '洋子王': '妖狐王', 'そせいし': '蘇生術師', '狼ジャンパー': '狼ジャンパー',
  '狼付き': '狼憑き', 'おおかみつき': '狼憑き', 'あくじょ': '悪女', '襲撃ゾンビ': '襲撃のゾンビ',
  'キューピッド': 'キューピット', '幸運の梟': '幸福の梟', '探偵': '名探偵', 'ハイエナ': '狼信のハイエナ',
})) assert.equal(lookup(query)?.name, expected);
assert.equal(lookup('狼飼い'), undefined);
const files = new Set();
for (const role of all) {
  assert.equal(lookup(role.name, role.game), role);
  if (role.id) assert.ok(search(role).includes(normalize(role.id)), role.id);
  assert.ok(teams[role.team] && role.description && role.strategy && role.ability, role.name);
  const file = portrait(role.id || role.name).match(/src="([^"]+)"/)?.[1];
  assert.ok(file && !files.has(file) && existsSync(new URL('../public/' + file, import.meta.url)), role.name);
  files.add(file);
}
for (const [name, partners] of Object.entries(exclusions)) {
  assert.ok(names.has(name), name);
  for (const partner of partners) {
    assert.ok(exclusions[partner]?.includes(name), name + ' × ' + partner);
  }
}
console.log('OK', official.length, 'Jinro,', dungeon.length, 'Dungeon,', files.size, 'portraits including archive');
