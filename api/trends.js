// /api/trends : 구글 시트의 "게시" 탭을 읽어 "요즘 뜨는 곳" 목록을 보낸다. (Vercel 함수, 개발 서버도 이 파일을 쓴다)
//
// 환경 변수 TRENDS_SHEET_ID: 시트 주소의 /d/ 와 /edit 사이 글자.
// 시트는 "링크가 있는 모든 사용자: 뷰어"로 공유되어 있어야 한다.
//
// "게시" 탭의 첫 줄은 열 이름. 순서는 상관없고, '이름'만 필수.
//   이름, 지역, 주소, 분류, 위도, 경도, 사진, 장소ID, 뜨는곳, 이유, 끝나는날
//   이유: 카드에 나올 한 줄. 비우면 지역을 보여준다
//   이름_en, 이름_ja, 이름_zh: 그 언어 화면의 이름 (zh 는 간체, 번체에 같이). 비우면 공식 이름이나 음역
//   끝나는날: YYYY-MM-DD. 이 날까지 보여주고 지나면 뺀다 (한국 시간). 비우면 계속 보여준다
//   장소ID: 비짓제주 contentsid 나 식당·카페 목록의 id (tour:...). 적으면 그 장소의 사진과 상세를 쓴다 (비우면 이름으로 찾는다)
//   뜨는곳: 아무 글자나 적으면 "뜨는 곳" 표시, 비우면 "요즘 언급"
//   지난 줄을 뺀 뒤 위에서부터 16줄까지 보여준다.
import places from '../public/api-data/ko/places.json' with { type: 'json' };
import gourmet from '../public/api-data/ko/gourmet.json' with { type: 'json' };

// 비짓제주 장소를 먼저, 없으면 식당·카페 목록(TourAPI)에서 찾는다
const saved = [...places, ...gourmet];

const TAB = '게시';
const COUNT = 16;

// 따옴표 안의 쉼표와 줄바꿈까지 읽는 CSV
export function parseCsv(text) {
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      rows.at(-1).push(cell);
      cell = '';
    } else if (c === '\n') {
      rows.at(-1).push(cell);
      rows.push([]);
      cell = '';
    } else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell);
  return rows.filter((row) => row.some((value) => value.trim()));
}

const plainName = (name) => name.toLowerCase().replace(/\(.*?\)|[^0-9a-z가-힣]|제주|서귀포|본점|점$/g, '');

export function findPlace({ placeId, name, lat, lng }) {
  if (placeId) return saved.find((p) => p.id === placeId);
  const mine = plainName(name);
  return saved.find(
    (p) =>
      p.photo &&
      plainName(p.title) === mine &&
      (!p.lat || !lat || Math.hypot((p.lat - lat) * 111000, (p.lng - lng) * 93000) < 500),
  );
}

const todayInKorea = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

// "2026-12-31" 모양으로. 시트가 "2026. 12. 31" 처럼 바꿔 보내도 읽는다. 날짜가 아니면 빈 글자
function toDate(value = '') {
  const found = value.match(/^\s*(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/);
  return found ? `${found[1]}-${found[2].padStart(2, '0')}-${found[3].padStart(2, '0')}` : '';
}

export function toTrends(rows, today = todayInKorea()) {
  const [header = [], ...body] = rows;
  const columns = header.map((value) => value.replace(/\s/g, ''));
  // 탭 이름이 틀리면 구글이 첫 번째 탭을 돌려주므로 열 이름으로 확인한다
  if (!columns.includes('이름')) throw new Error(`"${TAB}" 탭의 첫 줄에 '이름' 열이 없습니다`);
  return body
    .map((row) => Object.fromEntries(columns.map((column, i) => [column, (row[i] ?? '').trim()])))
    .filter((row) => row['이름'])
    .filter((row) => {
      const end = toDate(row['끝나는날']);
      if (row['끝나는날'] && !end) console.error(`/api/trends: '${row['이름']}'의 끝나는날을 읽지 못해 계속 보여줍니다: ${row['끝나는날']}`);
      return !end || end >= today;
    })
    .slice(0, COUNT)
    .map((row) => {
      const trend = {
        name: row['이름'],
        region: row['지역'] ?? '',
        address: row['주소'] ?? '',
        category: row['분류'] ?? '',
        rising: Boolean(row['뜨는곳']),
        reason: row['이유'] ?? '',
        names: { en: row['이름_en'] ?? '', ja: row['이름_ja'] ?? '', zh: row['이름_zh'] ?? '' },
        lat: Number(row['위도']) || null,
        lng: Number(row['경도']) || null,
        // https 주소나 이 사이트의 파일(/...)만
        photo: /^(https:\/\/|\/)/.test(row['사진'] ?? '') ? row['사진'] : null,
      };
      const place = findPlace({ ...trend, placeId: row['장소ID'] }) ?? null;
      return { ...trend, lat: trend.lat ?? place?.lat ?? null, lng: trend.lng ?? place?.lng ?? null, place };
    });
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  // 시트를 고치면 5분 안에 반영된다
  if (status === 200) res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.end(JSON.stringify(data));
}

export default async function handler(req, res) {
  const id = process.env.TRENDS_SHEET_ID;
  if (!id) {
    console.error('환경 변수 TRENDS_SHEET_ID 가 없습니다.');
    return send(res, 503, { error: 'no sheet' });
  }
  try {
    const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(TAB)}`;
    const reply = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    // 공유되지 않은 시트는 로그인 화면(HTML)이 온다
    if (!reply.ok || !String(reply.headers.get('content-type')).includes('csv')) {
      throw new Error(`시트를 읽지 못했습니다 (HTTP ${reply.status}). 공유 설정과 ID 를 확인하세요`);
    }
    return send(res, 200, toTrends(parseCsv(await reply.text())));
  } catch (err) {
    console.error(`/api/trends: ${err.message}`);
    return send(res, 502, { error: 'trends failed' });
  }
}
