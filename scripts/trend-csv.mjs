// 검색 후보(data/trend-candidates.json)를 구글 시트 "후보" 탭이 읽을 public/trend-candidates.csv 로 만든다.
// trend-candidates.mjs 가 검색을 마치면 부른다. 검색 없이 다시 만들기만: node scripts/trend-csv.mjs
//
// 앞 14열은 "게시" 탭과 같은 순서라 골라서 그대로 붙여 넣으면 된다. 뒤의 열은 고를 때 참고용.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { findPlace } from '../api/trends.js';

const ROOT = new URL('../', import.meta.url);
const SKIP_CATEGORY = /해수욕장/; // 트렌드로 보기엔 뜬금없는 분류
const SKIP_NAME = /스타벅스/; // 어디에나 있는 체인점
const HEADER = ['이름', '지역', '주소', '분류', '위도', '경도', '사진', '장소ID', '뜨는곳', '이유', '끝나는날', '이름_en', '이름_ja', '이름_zh', '언급수', '8주추세', '근거글', '검색한날'];

// 밖에서 모은 글자가 시트에서 수식이 되지 않게
const cell = (value) => {
  const text = String(value ?? '').replace(/^[=+\-@]+(?=\D)/, '');
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export async function writeTrendCsv() {
  const { generatedAt, places } = JSON.parse(await readFile(new URL('data/trend-candidates.json', ROOT), 'utf8'));
  const searched = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date(generatedAt));
  const rows = places
    .filter((p) => !SKIP_CATEGORY.test(p.category) && !SKIP_NAME.test(p.placeName))
    .map((p) => {
      const [, city, town] = p.address.split(' ');
      const saved = findPlace({ name: p.placeName, lat: p.lat, lng: p.lng });
      return [
        p.placeName,
        [city, /[읍면]$/.test(town) ? town : null].filter(Boolean).join(' '),
        p.address,
        p.category,
        p.lat,
        p.lng,
        '', // 사진: 장소ID 가 있으면 앱이 저장 데이터의 사진을 쓴다
        saved && !saved.id.startsWith('tour:') ? saved.id : '',
        p.trend?.status === '증가' ? 'Y' : '',
        '', // 이유, 끝나는날, 이름_*: 사람이 적는다
        '',
        '',
        '',
        '',
        p.mentions,
        p.trend ? p.trend.status : '',
        p.links?.[0] ?? '',
        searched,
      ];
    });
  const file = new URL('public/trend-candidates.csv', ROOT);
  await writeFile(file, [HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\n') + '\n', 'utf8');
  console.log(`저장: public/trend-candidates.csv (${rows.length}곳, 검색한 날 ${searched})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await writeTrendCsv();
