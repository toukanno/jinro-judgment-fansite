# 人狼ジャッジメント 攻略データベース

人狼ジャッジメントの役職、立ち回り、編成を調べられる、非公式の攻略ファンサイトです。

[![人狼ジャッジメント 攻略データベース](public/share/roles.jpg)](https://jinro.toukanno.com/)

**[jinro.toukanno.com を開く](https://jinro.toukanno.com/)**　無料、登録不要。スマホでもパソコンでも使えます。

## できること

### 調べる

- **[役職一覧](https://jinro.toukanno.com/roles.html)**：124役職と、ダンジョン人狼の一部の役職。名前、陣営、能力で探せます
- **[初心者ガイド](https://jinro.toukanno.com/guide.html)**：基本のルール、進み方、マナー
- **[立ち回り](https://jinro.toukanno.com/strategy.html)**：陣営ごと、役職ごとの考え方
- **[用語集](https://jinro.toukanno.com/glossary.html)**と**[FAQ](https://jinro.toukanno.com/faq.html)**：対戦中に出てくる言葉と、よくある疑問
- **[同村しない役職](https://jinro.toukanno.com/exclusion.html)**：同じ部屋に入れられない組み合わせと、その理由

### 対戦で使う

- **[編成シミュレーター](https://jinro.toukanno.com/composition.html)**：人数と役職を選んでバランスを確かめる。7人から20人までのテンプレート付き
- **[縄計算](https://jinro.toukanno.com/rope-calc.html)**：残りの処刑回数と、あと何回まちがえられるか
- **[人狼メモ帳](https://jinro.toukanno.com/notepad.html)**：名乗り出た役職、占いの結果、投票先の記録
- **[議論タイマー](https://jinro.toukanno.com/timer.html)**：話し合いの残り時間
- **[部屋テンプレ](https://jinro.toukanno.com/templates.html)**と**[コピペ集](https://jinro.toukanno.com/copipe.html)**：部屋の説明やセリフをコピーして使う
- **[自己紹介カード](https://jinro.toukanno.com/profile-card.html)**：好きな役職や遊び方を選んで、Xに貼れる画像を作る

### 力だめし

- **[人狼クイズ](https://jinro.toukanno.com/quiz.html)**：初級、中級、上級の各10問

ほかのページは、サイトの[全コンテンツ](https://jinro.toukanno.com/#directory)から開けます。

## アプリのように使う

スマホではブラウザの「ホーム画面に追加」、パソコンでは Chrome や Edge の「インストール」で、アプリのように開けます。一度開いたページは、オフラインでも見られます。手順は [PCアプリ版の案内](https://jinro.toukanno.com/pc-app.html)にあります。

## 非公式のファンサイトです

個人が作っているサイトで、ゲームの運営会社とは関係ありません。「人狼ジャッジメント」はそらいろ株式会社の登録商標で、ゲームの名前と画像の権利は権利者にあります。ゲームの仕様は変わることがあるので、アプリ内のヘルプもあわせて見てください。

公開中のサイトには広告（PR）と、作者のKo-fiへのリンクがあります。

## 開発

Vite、React 19、TypeScript、Tailwind CSS と、素の HTML、CSS、JavaScript で作った、複数ページのサイトです。Node.js は 20.19 以上か 22.12 以上を使ってください。

```bash
npm ci
npm run dev
```

| コマンド | 内容 |
|:--|:--|
| `npm run dev` | 開発用サーバーを起動 |
| `npm run lint` | ESLint |
| `npm run build` | 型の検査と本番用のビルド（`dist/`） |
| `npm run preview` | ビルドした結果を手元で表示 |

| 場所 | 中身 |
|:--|:--|
| `*.html` | 各ページ。`vite.config.ts` の `input` に書いたものがビルドされる |
| `js/`、`css/` | 各ページで共通のスクリプトと見た目。役職のデータは `js/roles-data.js` |
| `public/` | そのまま配信するファイル。オフライン対応の `sw.js`、アイコン、共有用の画像 |
| `ios/`、`android/` | Capacitor で包んだアプリのプロジェクト |

`main` に入った変更は、Vercel から jinro.toukanno.com に公開されます。まちがいの指摘や要望は [Issues](https://github.com/toukanno/jinro-judgment-fansite/issues) へどうぞ。

## ライセンス

コードは [MIT](LICENSE) です。ゲームの名前と画像は、このライセンスの対象外です。

---

作った人：[toukanno](https://toukanno.com/)。ほかのゲームとツールも公開しています。
