// The page behind a card's link: /card/<code>. Its tags make X show the card itself.
import { cardComment, cardName } from '../js/profile-card-data.js'
import { readRequest } from './_card.js'

const SITE = 'https://jinro.toukanno.com'
const escape = text => text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)

const STYLE = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;padding:20px 16px 40px;background:#0a0e17;color:#f4f0ea;font-family:"Hiragino Sans","Noto Sans JP","Yu Gothic",Meiryo,sans-serif;line-height:1.7}
main{max-width:860px;margin:0 auto}
.site{display:inline-block;padding:10px 0;color:#d9c6bd;font-weight:700;text-decoration:none}
h1{margin:8px 0 16px;font-size:clamp(1.2rem,4.5vw,1.6rem);line-height:1.4;overflow-wrap:anywhere}
img{display:block;width:100%;height:auto;aspect-ratio:1200/630;border-radius:10px;background:#160a12}
.make{display:block;margin:24px auto 0;max-width:420px;padding:14px 20px;border-radius:10px;background:#c92f3c;color:#fff;font-weight:800;font-size:1.05rem;text-align:center;text-decoration:none}
.make:hover{background:#b02733}
a:focus-visible{outline:3px solid #ffcf70;outline-offset:3px}
p{margin:20px 0 0;color:#c9beb8;font-size:.88rem}`

function page({ title, head = '', body }) {
  return `<!DOCTYPE html>
<html lang="ja" prefix="og: https://ogp.me/ns#">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0a0e17">
<title>${title}</title>
${head}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>${STYLE}</style>
</head>
<body>
<main>
<a class="site" href="/">人狼J 攻略DB</a>
${body}
<a class="make" href="/profile-card.html">自分のカードを作る</a>
<p>カードの内容は、作った人が入力したものです。このサイトは人狼ジャッジメントの非公式ファンサイトです。</p>
</main>
</body>
</html>
`
}

function cardPage(code, card) {
  const title = escape(cardName(card) + 'の自己紹介カード')
  const about = escape([
    card.favorites.length ? '好きな役職は' + card.favorites.join('、') + '。' : '',
    cardComment(card),
  ].filter(Boolean).join(' ') || '人狼ジャッジメントの自己紹介カードです。')
  const url = `${SITE}/card/${code}`
  // X puts the title over the lower left of the picture, so it gets a short one that hides nothing.
  return page({
    title: title + ' - 人狼ジャッジメント攻略',
    head: `<meta name="description" content="${about}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ja_JP">
<meta property="og:site_name" content="人狼ジャッジメント攻略データベース">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${url}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="自己紹介カード">
<meta name="twitter:description" content="${about}">
<meta name="twitter:image" content="${url}.jpg">
<meta name="twitter:image:alt" content="${title}">
`,
    body: `<h1>${title}</h1>
<img src="/card/${code}.jpg" width="1200" height="630" alt="${title}。${about}">`,
  })
}

export function GET(request) {
  const { code, card } = readRequest(request)
  const html = card
    ? cardPage(code, card)
    : page({ title: 'カードが見つかりません - 人狼ジャッジメント攻略', body: '<h1>カードを読み取れませんでした</h1>\n<p>リンクが途中で切れているかもしれません。もう一度、元のリンクを開いてみてください。</p>' })
  return new Response(html, {
    status: card ? 200 : 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': card ? 'public, max-age=0, s-maxage=86400' : 'public, max-age=60',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
      // The address holds what the person typed, so it is not passed on to other pages.
      'Referrer-Policy': 'origin',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    },
  })
}
