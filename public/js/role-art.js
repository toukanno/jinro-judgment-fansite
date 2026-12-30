// A player can choose the same Zombie Mania portrait on both games' pages.
const maniaArt = (() => {
  const key = 'jg-mania-art';
  const files = { black: 'art/roles/136.webp', red: 'art/roles/186.webp' };
  let current;
  function read() {
    try { current = localStorage.getItem(key); } catch { /* Keep the session choice. */ }
  }
  function source(id) {
    const preset = id === 'ゾンビマニア' ? 'black' : 'red';
    return files[current === 'black' || current === 'red' ? current : preset];
  }
  function refresh() {
    document.querySelectorAll('img[data-mania]').forEach(img => {
      img.hidden = false;
      img.src = source(img.dataset.mania);
    });
    document.querySelectorAll('[data-mania-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(files[button.dataset.maniaChoice] === source(button.dataset.role)));
    });
  }
  function select(choice) {
    current = choice;
    try { localStorage.setItem(key, choice); } catch { /* Still preview the selected portrait. */ }
    refresh();
  }
  if (typeof window !== 'undefined') {
    read();
    window.addEventListener('pageshow', () => { read(); refresh(); });
    window.addEventListener('storage', e => { if (e.key === key || !e.key) { read(); refresh(); } });
  }
  return { files, source, select };
})();
// Only use portraits drawn for the exact role, including when search returns related roles.
const rolePortrait = (() => {
  const files = new Map([
    ['占い師', 'seer'], ['人狼', 'wolf'], ['狩人', 'hunter'],
    ['霊能者', 'medium'], ['狂人', 'madman'], ['妖狐', 'fox'],
    ['市民', 'roles/001'],
    ['猫又', 'roles/005'],
    ['双子', 'roles/006'],
    ['パン屋', 'roles/007'],
    ['怪盗', 'roles/008'],
    ['狼憑き', 'roles/009'],
    ['罠師', 'roles/010'],
    ['逃亡者', 'roles/011'],
    ['賢者', 'roles/012'],
    ['市長', 'roles/013'],
    ['占い師の弟子', 'roles/014'],
    ['赤ずきん', 'roles/015'],
    ['貴族', 'roles/016'],
    ['奴隷', 'roles/017'],
    ['聖職者', 'roles/018'],
    ['神父', 'roles/019'],
    ['巫女', 'roles/020'],
    ['暗殺者', 'roles/021'],
    ['呪われし者', 'roles/022'],
    ['独裁者', 'roles/023'],
    ['わら人形', 'roles/024'],
    ['女王', 'roles/025'],
    ['病人', 'roles/026'],
    ['魔女', 'roles/027'],
    ['番犬', 'roles/028'],
    ['偽占い師', 'roles/029'],
    ['長老', 'roles/030'],
    ['生霊', 'roles/031'],
    ['医者', 'roles/032'],
    ['人狼キラー', 'roles/033'],
    ['狂信者', 'roles/036'],
    ['ささやく狂人', 'roles/037'],
    ['大狼', 'roles/038'],
    ['サイコ', 'roles/039'],
    ['妖術師', 'roles/040'],
    ['狼少年', 'roles/041'],
    ['黒猫', 'roles/042'],
    ['賢狼', 'roles/043'],
    ['饒舌な人狼', 'roles/044'],
    ['蘇る人狼', 'roles/045'],
    ['能ある人狼', 'roles/046'],
    ['強欲な人狼', 'roles/047'],
    ['悪徳政治家', 'roles/048'],
    ['子狐', 'roles/050'],
    ['背徳者', 'roles/051'],
    ['恋人', 'roles/052'],
    ['ゾンビ', 'roles/053'],
    ['サンタ', 'roles/054'],
    ['てるてる坊主', 'roles/055'],
    ['ぶた男', 'roles/056'],
    ['殉教者', 'roles/057'],
    ['コウモリ男', 'roles/058'],
    ['指導者', 'roles/059'],
    ['銀色の影', 'roles/060'],
    ['聖騎士', 'roles/061'],
    ['墓場の司祭', 'roles/062'],
    ['魔法少女', 'roles/063'],
    ['偽女王', 'roles/064'],
    ['マッチ売り', 'roles/065'],
    ['風来坊', 'roles/066'],
    ['光の使徒', 'roles/067'],
    ['新聞配達', 'roles/068'],
    ['詩人', 'roles/069'],
    ['イタコ', 'roles/070'],
    ['家政婦', 'roles/071'],
    ['ギャンブラー', 'roles/072'],
    ['心眼の人狼', 'roles/073'],
    ['ギャンブル狼', 'roles/074'],
    ['人狼王', 'roles/075'],
    ['窮地の人狼', 'roles/076'],
    ['黒い占い師', 'roles/077'],
    ['誘惑の狼信者', 'roles/078'],
    ['封魔の狼信者', 'roles/079'],
    ['女王騙り', 'roles/080'],
    ['闇の代身', 'roles/081'],
    ['饒舌な妖狐', 'roles/082'],
    ['ささやく背教者', 'roles/083'],
    ['騎士', 'roles/084'],
    ['名探偵', 'roles/085'],
    ['天文学者', 'roles/086'],
    ['預言者', 'roles/088'],
    ['花嫁', 'roles/089'],
    ['花婿', 'roles/090'],
    ['霊能者の弟子', 'roles/091'],
    ['大女優', 'roles/092'],
    ['絶対人狼', 'roles/093'],
    ['殺し屋', 'roles/094'],
    ['破局の使者', 'roles/095'],
    ['狂人（何者）', 'roles/096'],
    ['耐呪の狐', 'roles/097'],
    ['おおかみ男', 'roles/098'],
    ['復讐者', 'roles/099'],
    ['ハンター', 'roles/100'],
    ['覗き魔', 'roles/101'],
    ['疫病神', 'roles/102'],
    ['純愛者', 'roles/103'],
    ['キューピット', 'roles/104'],
    ['人狼見習い', 'roles/105'],
    ['呪い師', 'roles/106'],
    ['守護天使', 'roles/107'],
    ['影武者', 'roles/108'],
    ['密偵', 'roles/109'],
    ['白魔術師', 'roles/110'],
    ['結界師', 'roles/111'],
    ['黒魔術師', 'roles/112'],
    ['呪狼', 'roles/113'],
    ['影の人狼', 'roles/114'],
    ['月狐', 'roles/115'],
    ['悪魔', 'roles/116'],
    ['チキン', 'roles/117'],
    ['ささやく双子', 'roles/118'],
    ['鉄の女', 'roles/119'],
    ['幸福の梟', 'roles/120'],
    ['狼憑きの狩人', 'roles/121'],
    ['迷惑な狩人', 'roles/122'],
    ['二丁拳銃', 'roles/123'],
    ['貴族の息子', 'roles/124'],
    ['爆弾狂', 'roles/125'],
    ['狼少女', 'roles/126'],
    ['新種の人狼', 'roles/127'],
    ['ギャンブル狂', 'roles/128'],
    ['闇の化身', 'roles/129'],
    ['九尾の狐', 'roles/130'],
    ['囁くゾンビ博士', 'roles/131'],
    ['テレパシスト', 'roles/132'],
    ['ジキルとハイド', 'roles/133'],
    ['ねずみ娘', 'roles/134'],
    ['グール', 'roles/135'],
    ['ゾンビマニア', 'roles/136'],
    ['襲撃のゾンビ', 'roles/137'],
    ['悪女', 'roles/138'],
    ['饒舌な狩人', 'roles/139'],
    ['プリンセス', 'roles/140'],
    ['一途な人狼', 'roles/141'],
    ['一匹狼', 'roles/142'],
    ['反逆の狂人', 'roles/143'],
    ['人狼の末裔', 'roles/144'],
    ['背信者', 'roles/145'],
    ['変異狐', 'roles/146'],
    ['背徳の呪術師', 'roles/147'],
    ['狐憑き', 'roles/148'],
    ['赤鼻のトナカイ', 'roles/149'],
    ['天邪鬼', 'roles/150'],
    ['酔っぱらい', 'roles/151'],
    ['激愛女', 'roles/152'],
    ['道具屋', 'roles/153'],
    ['狼信のハイエナ', 'roles/154'],
    ['オウム', 'roles/155'],
    ['姿なき人狼', 'roles/156'],
    ['狼ジャンパー', 'roles/157'],
    ['蘇生術師', 'roles/158'],
    ['屍使いの人狼', 'roles/159'],
    ['鈴職人', 'roles/160'],
    ['透明人間', 'roles/161'],
    ['聖鈴の長老', 'roles/162'],
    ['放浪の僧侶', 'roles/163'],
    ['警察犬', 'roles/164'],
    ['虫', 'roles/165'],
    ['荒ぶる人狼', 'roles/166'],
    ['丸呑み人狼', 'roles/167'],
    ['わら人狼', 'roles/168'],
    ['猛追の人狼', 'roles/169'],
    ['狙撃の人狼', 'roles/170'],
    ['百面人狼', 'roles/171'],
    ['双頭の人狼', 'roles/172'],
    ['道化の人狼', 'roles/173'],
    ['狼信者', 'roles/174'],
    ['ささやく狼信者', 'roles/175'],
    ['狼信の毒グモ', 'roles/176'],
    ['闇ギャンブラー', 'roles/177'],
    ['地雷少女', 'roles/178'],
    ['票泥棒', 'roles/179'],
    ['盗賊', 'roles/180'],
    ['化け狐', 'roles/181'],
    ['妖狐王', 'roles/182'],
    ['スター', 'roles/183'],
    ['厄病神', 'roles/184'],
    ['ダンジョン版ゾンビ', 'roles/185'],
    ['ダンジョン版ゾンビマニア', 'roles/186'],
    ['ダンジョン版囁くゾンビ博士', 'roles/187'],
  ]);
  return (name, loading = 'lazy') => {
    if (name === 'ゾンビマニア' || name === 'ダンジョン版ゾンビマニア') {
      return `<img class="role-portrait" data-mania="${name}" src="${maniaArt.source(name)}" width="432" height="592" decoding="async" loading="${loading}" alt="">`;
    }
    const file = files.get(name);
    return file ? `<img class="role-portrait" src="art/${file}.webp" width="432" height="592" decoding="async" loading="${loading}" alt="">` : '';
  };
})();

document.addEventListener('error', event => {
  if (event.target.matches?.('img.role-portrait')) event.target.hidden = true;
}, true);
