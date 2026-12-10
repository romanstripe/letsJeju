// /api/search?q= : 카카오 로컬 검색을 대신 부른다. (Vercel 함수, 개발 서버도 이 파일을 쓴다)
// 장소 이름(공항, 호텔 등)이나 주소로 찾는다. 제주 안의 결과만.
// 키는 여기(서버)에서만 쓴다. 환경 변수 KAKAO_REST_KEY.
// 응답 [{ name, address, lat, lng }]  (최대 5곳)
import { guard } from './_guard.js';

const MAX_QUERY = 100;
const COUNT = 5;
const JEJU_RECT = '126.0,33.0,127.1,34.1';

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (status === 200) res.setHeader('Cache-Control', 'public, s-maxage=86400');
  res.end(JSON.stringify(data));
}

const inJeju = (p) => p.lat > 33 && p.lat < 34.1 && p.lng > 126 && p.lng < 127.1;

async function kakao(key, kind, params) {
  const reply = await fetch(`https://dapi.kakao.com/v2/local/search/${kind}.json?${new URLSearchParams(params)}`, {
    headers: { Authorization: `KakaoAK ${key}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!reply.ok) throw new Error(`HTTP ${reply.status} (${kind})`);
  return (await reply.json()).documents;
}

export default async function handler(req, res) {
  if (!guard(req, res)) return; // 우리 화면에서 온 요청만, IP 마다 1분에 30번까지 (api/_guard.js)
  const query = new URL(req.url, 'http://localhost').searchParams.get('q')?.trim();
  if (!query || query.length > MAX_QUERY) return send(res, 400, { error: 'bad query' });
  const key = process.env.KAKAO_REST_KEY;
  if (!key) {
    console.error('환경 변수 KAKAO_REST_KEY 가 없습니다.');
    return send(res, 503, { error: 'no key' });
  }
  try {
    const keyword = async () =>
      (await kakao(key, 'keyword', { query, rect: JEJU_RECT, size: COUNT })).map((d) => ({
        name: d.place_name,
        address: d.road_address_name || d.address_name,
        lat: Number(d.y),
        lng: Number(d.x),
      }));
    const address = async () =>
      (await kakao(key, 'address', { query, size: COUNT })).map((d) => ({
        name: d.address_name,
        address: d.address_name,
        lat: Number(d.y),
        lng: Number(d.x),
      }));
    // 번지처럼 숫자가 있으면 주소부터. 이름 검색은 그 주소의 가게를 먼저 돌려준다
    const [first, second] = /\d/.test(query) ? [address, keyword] : [keyword, address];
    let found = (await first()).filter(inJeju);
    if (!found.length) found = (await second()).filter(inJeju);
    return send(res, 200, found);
  } catch (err) {
    console.error(`/api/search: ${err.message}`);
    return send(res, 502, { error: 'search failed' });
  }
}
