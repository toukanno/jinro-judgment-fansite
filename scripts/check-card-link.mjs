import assert from 'node:assert/strict';
import { CHOICES, cleanCard, decodeCard, emptyCard, encodeCard } from '../js/profile-card-data.js';
import { DESIGNS } from '../js/profile-card-draw.js';
import { GET as page } from '../api/card.js';
import { GET as image } from '../api/card-image.js';
import { roles } from '../api/_card.js';

// Usage: node scripts/check-card-link.mjs   (needs the installed packages)
const names = Array.from(roles, role => role.name);
const pack = data => Buffer.from(JSON.stringify(data)).toString('base64url');
const at = (handler, code, suffix = '') => handler(new Request(`https://jinro.toukanno.com/card/${code}${suffix}`));

// Every option and role survives the trip through a link.
for (const { options } of CHOICES) assert.ok(options.length <= 10);
for (const design of Object.keys(DESIGNS)) {
  for (let i = 0; i < names.length; i++) {
    const card = {
      ...emptyCard(), design, name: 'ルナ🐺', comment: 'よろしく "&<>\'',
      favorites: [names[i], names[(i + 1) % names.length]], weak: names[(i + 2) % names.length],
    };
    for (const { key, options, max } of CHOICES) card[key] = Array.from({ length: max }, (_, n) => options[(i + n) % options.length]);
    assert.deepEqual(decodeCard(encodeCard(card), names), card);
  }
}
assert.deepEqual(decodeCard(encodeCard(emptyCard()), names), emptyCard());

// The longest card still fits.
const long = [...names].sort((a, b) => b.length - a.length);
const full = { ...emptyCard(), design: 'dawn', name: '長'.repeat(20), comment: '文'.repeat(60), favorites: long.slice(0, 3), weak: long[3] };
for (const { key, options, max } of CHOICES) full[key] = options.slice(0, max);
const good = encodeCard(full);
assert.ok(good.length <= 1000, String(good.length));
assert.deepEqual(decodeCard(good, names), full);

// Broken links are refused. Unknown and oversized values are dropped.
const broken = ['', 'abc', good.slice(0, -7), good + '!', 'A'.repeat(1001), pack([2, 'moon', [], '', [], '', '']), pack({ name: 'a'.repeat(30) }), pack('a'.repeat(30))];
for (const code of broken) {
  assert.equal(decodeCard(code, names), null, code.slice(0, 30));
  assert.equal(page(new Request('https://jinro.toukanno.com/api/card?code=' + encodeURIComponent(code))).status, 404);
}
const odd = decodeCard(pack([1, '__proto__', ['占い師', '占い師', '知らない役職', 3], 7, ['99x', '000', null, '01234567'], '\u202e' + 'あ'.repeat(30), ['x']]), names);
assert.deepEqual(odd, cleanCard({ favorites: ['占い師'], style: ['論理派'], time: ['朝', '昼', '夕方'], name: 'あ'.repeat(20) }, names));

// What someone typed is text on the page, never markup.
const html = await at(page, encodeCard({ ...emptyCard(), name: '"><b>太字</b>', comment: '</title><b>' })).text();
assert.doesNotMatch(html, /<b>|"">/);
assert.match(html, /<meta name="twitter:image" content="https:\/\/jinro\.toukanno\.com\/card\/[\w-]+\.jpg">/);

for (const card of [full, emptyCard()]) {
  const response = await at(image, encodeCard(card), '.jpg');
  assert.equal(response.status, 200);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.ok(bytes.length > 20_000 && bytes.length < 1_000_000, String(bytes.length));
}
assert.equal((await at(image, 'broken', '.jpg')).status, 404);
console.log('OK card links. The longest is', good.length, 'characters');
