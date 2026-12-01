// 공식 외국어 이름이 없는 장소 이름의 음역. 뜻을 번역하지 않는다.
//  en, zh-CN, zh-TW: 국립국어원 로마자 표기법 (고유명사라 된소리되기는 적지 않고, ㅎ 은 남긴다)
//  ja: 가타카나
// 이름 끝의 일반명사(카페, 식당, 해변·해수욕장, 오름, 시장)만 그 언어의 낱말로 바꾼다.

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

const GENERIC = [
  ['해수욕장', { en: 'Beach', ja: 'ビーチ', 'zh-CN': '海滩', 'zh-TW': '海灘' }],
  ['해변', { en: 'Beach', ja: 'ビーチ', 'zh-CN': '海滩', 'zh-TW': '海灘' }],
  ['카페', { en: 'Café', ja: 'カフェ', 'zh-CN': '咖啡馆', 'zh-TW': '咖啡館' }],
  ['식당', { en: 'Restaurant', ja: '食堂', 'zh-CN': '餐厅', 'zh-TW': '餐廳' }],
  ['오름', { en: 'Oreum', ja: 'オルム', 'zh-CN': '寄生火山', 'zh-TW': '寄生火山' }],
  ['시장', { en: 'Market', ja: '市場', 'zh-CN': '市场', 'zh-TW': '市場' }],
];

// ── 소리 바뀜 (낱말 안의 글자 사이)
const SPLIT = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅄ: 'ㅂㅅ' };
const FINAL = { ㄳ: 'ㄱ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄺ: 'ㄱ', ㄻ: 'ㅁ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㄿ: 'ㅂ', ㅀ: 'ㄹ', ㅄ: 'ㅂ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ', ㅍ: 'ㅂ' };
const ASPIRATE = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅈ: 'ㅊ' };
const NASAL = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' };

// 한글 낱말 → [{ cho, jung, jong }] (발음에 맞게 바꾼 것)
export function pronounce(word) {
  const syllables = [...word].map((char) => {
    const code = char.charCodeAt(0) - 0xac00;
    return { cho: CHO[Math.floor(code / 588)], jung: JUNG[Math.floor((code % 588) / 28)], jong: JONG[code % 28] };
  });
  for (let i = 0; i < syllables.length; i += 1) {
    const now = syllables[i];
    const next = syllables[i + 1];
    if (!now.jong) continue;
    if (next?.cho === 'ㅇ') {
      // 연음: 받침이 다음 첫소리로
      if (now.jong === 'ㅇ') continue;
      if (now.jong === 'ㅎ') now.jong = '';
      else if (now.jong === 'ㄶ' || now.jong === 'ㅀ') {
        next.cho = now.jong === 'ㄶ' ? 'ㄴ' : 'ㄹ';
        now.jong = '';
      } else if (SPLIT[now.jong]) [now.jong, next.cho] = SPLIT[now.jong];
      else {
        next.cho = next.jung === 'ㅣ' && now.jong === 'ㄷ' ? 'ㅈ' : next.jung === 'ㅣ' && now.jong === 'ㅌ' ? 'ㅊ' : now.jong;
        now.jong = '';
      }
      continue;
    }
    if (next && ['ㅎ', 'ㄶ', 'ㅀ'].includes(now.jong) && ASPIRATE[next.cho]) {
      next.cho = ASPIRATE[next.cho];
      now.jong = now.jong === 'ㄶ' ? 'ㄴ' : now.jong === 'ㅀ' ? 'ㄹ' : '';
      if (!now.jong) continue;
    }
    now.jong = FINAL[now.jong] ?? now.jong;
    if (!next) continue;
    if (next.cho === 'ㄹ') {
      if (['ㅁ', 'ㅇ'].includes(now.jong)) next.cho = 'ㄴ';
      else if (now.jong === 'ㄱ' || now.jong === 'ㅂ') {
        next.cho = 'ㄴ';
        now.jong = NASAL[now.jong];
      } else if (now.jong === 'ㄴ') now.jong = 'ㄹ';
    } else if (next.cho === 'ㄴ' && now.jong === 'ㄹ') next.cho = 'ㄹ';
    else if ((next.cho === 'ㄴ' || next.cho === 'ㅁ') && NASAL[now.jong]) now.jong = NASAL[now.jong];
  }
  return syllables;
}

// ── 로마자
const R_CHO = { ㄱ: 'g', ㄲ: 'kk', ㄴ: 'n', ㄷ: 'd', ㄸ: 'tt', ㄹ: 'r', ㅁ: 'm', ㅂ: 'b', ㅃ: 'pp', ㅅ: 's', ㅆ: 'ss', ㅇ: '', ㅈ: 'j', ㅉ: 'jj', ㅊ: 'ch', ㅋ: 'k', ㅌ: 't', ㅍ: 'p', ㅎ: 'h' };
const R_JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const R_JONG = { ㄱ: 'k', ㄴ: 'n', ㄷ: 't', ㄹ: 'l', ㅁ: 'm', ㅂ: 'p', ㅇ: 'ng' };

function roman(word) {
  let previous = '';
  return pronounce(word)
    .map(({ cho, jung, jong }) => {
      const onset = cho === 'ㄹ' && previous === 'ㄹ' ? 'l' : R_CHO[cho];
      previous = jong;
      return onset + R_JUNG[JUNG.indexOf(jung)] + (R_JONG[jong] ?? '');
    })
    .join('');
}

// ── 가타카나
const ROWS = {
  ㅇ: ['ア', 'イ', 'ウ', 'エ', 'オ'],
  k: ['カ', 'キ', 'ク', 'ケ', 'コ'],
  g: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'],
  n: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'],
  t: ['タ', 'ティ', 'トゥ', 'テ', 'ト'],
  d: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド'],
  r: ['ラ', 'リ', 'ル', 'レ', 'ロ'],
  m: ['マ', 'ミ', 'ム', 'メ', 'モ'],
  p: ['パ', 'ピ', 'プ', 'ペ', 'ポ'],
  b: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'],
  s: ['サ', 'シ', 'ス', 'セ', 'ソ'],
  ch: ['チャ', 'チ', 'チュ', 'チェ', 'チョ'],
  j: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'],
  h: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'],
};
// [첫소리, 유성음(말 가운데)]
const K_CHO = { ㄱ: ['k', 'g'], ㄲ: ['k'], ㅋ: ['k'], ㄴ: ['n'], ㄷ: ['t', 'd'], ㄸ: ['t'], ㅌ: ['t'], ㄹ: ['r'], ㅁ: ['m'], ㅂ: ['p', 'b'], ㅃ: ['p'], ㅍ: ['p'], ㅅ: ['s'], ㅆ: ['s'], ㅇ: ['ㅇ'], ㅈ: ['ch', 'j'], ㅉ: ['ch'], ㅊ: ['ch'], ㅎ: ['h'] };
// 모음 → [반모음, 단(0=a 1=i 2=u 3=e 4=o)]
const K_JUNG = [['', 0], ['', 3], ['y', 0], ['y', 3], ['', 4], ['', 3], ['y', 4], ['y', 3], ['', 4], ['w', 0], ['w', 3], ['w', 3], ['y', 4], ['', 2], ['w', 4], ['w', 3], ['w', 1], ['y', 2], ['', 2], ['u', 1], ['', 1]];
const K_JONG = { ㄱ: 'ク', ㄴ: 'ン', ㄷ: 'ッ', ㄹ: 'ル', ㅁ: 'ム', ㅂ: 'プ', ㅇ: 'ン' };

function kana(row, [glide, column]) {
  const vowel = row === 'ㅇ';
  if (glide === 'u') return vowel ? 'ウィ' : ROWS[row][1];
  if (glide === 'y') {
    const small = { 0: 'ャ', 2: 'ュ', 3: 'ェ', 4: 'ョ' }[column];
    if (vowel) return { 0: 'ヤ', 2: 'ユ', 3: 'イェ', 4: 'ヨ' }[column];
    if (row === 'ch' || row === 'j') return ROWS[row][column];
    return ROWS[row][1].slice(0, 1) + small;
  }
  if (glide === 'w') {
    if (vowel) return { 0: 'ワ', 1: 'ウィ', 3: 'ウェ', 4: 'ウォ' }[column];
    return ROWS[row][2].slice(0, 1) + { 0: 'ァ', 1: 'ィ', 3: 'ェ', 4: 'ォ' }[column];
  }
  return ROWS[row][column];
}

function katakana(word) {
  let previous = null;
  return pronounce(word)
    .map(({ cho, jung, jong }) => {
      const voiced = previous !== null && ['', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅇ'].includes(previous);
      const [plain, soft] = K_CHO[cho];
      const tense = previous === '' && 'ㄲㄸㅃㅉ'.includes(cho) ? 'ッ' : '';
      previous = jong;
      return tense + kana(voiced && soft ? soft : plain, K_JUNG[JUNG.indexOf(jung)]) + (K_JONG[jong] ?? '');
    })
    .join('');
}

const HANGUL = /[가-힣]+/g;
const capitalize = (text) => text.replace(/(^|[\s(\-/·,&])([a-z])/g, (all, before, letter) => before + letter.toUpperCase());

// name: 한국어 이름, lang: 'en' | 'ja' | 'zh-CN' | 'zh-TW'. 'ko' 는 그대로
export function transliterate(name, lang) {
  if (!name || lang === 'ko') return name;
  let stem = name.trim();
  let suffix = '';
  const generic = GENERIC.find(([word]) => stem.endsWith(word));
  if (generic) {
    suffix = generic[1][lang] ?? generic[1].en;
    stem = stem.slice(0, -generic[0].length).trim();
  }
  const body = lang === 'ja' ? stem.replace(HANGUL, katakana) : capitalize(stem.replace(HANGUL, roman));
  return [body, suffix].filter(Boolean).join(' ');
}
