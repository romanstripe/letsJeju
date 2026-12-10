// /api/route : 카카오모빌리티 길찾기(경유지)를 대신 부른다. (Vercel 함수, 개발 서버도 이 파일을 쓴다)
// 장소들을 순서대로 이어 한 번에 길을 찾고, 구간마다 걸리는 시간과 길 모양을 돌려준다.
// 키는 여기(서버)에서만 쓴다. 환경 변수 KAKAO_REST_KEY.
// 요청 { points: [{ lat, lng }, ...] }  (2~30곳)
// 응답 { legs: [{ minutes, meters, path: [[lat, lng], ...] }, ...] }  legs 는 points 보다 하나 적다
import { guard } from './_guard.js';

const MAX_POINTS = 30;
const PER_CALL = 7; // 카카오: 출발 1 + 경유지 최대 5 + 도착 1
const MAX_BODY = 4000;
const SAME_M = 20; // 이보다 가까운 연속된 두 곳은 같은 곳으로 보고 길찾기를 건너뛴다

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > MAX_BODY) throw new Error('too large');
  }
  return JSON.parse(body);
}

const inJeju = (p) =>
  p && typeof p.lat === 'number' && typeof p.lng === 'number' && p.lat > 33 && p.lat < 34.2 && p.lng > 126 && p.lng < 127.2;

const meters = (a, b) => Math.hypot((a.lat - b.lat) * 111_000, (a.lng - b.lng) * 93_000);

// 한 번 부른다. 출발·경유지·도착이 최대 7곳. sections 가 구간마다 하나씩 온다
async function directions(key, chunk) {
  const xy = (p) => ({ x: p.lng, y: p.lat });
  const reply = await fetch('https://apis-navi.kakaomobility.com/v1/waypoints/directions', {
    method: 'POST',
    headers: { Authorization: `KakaoAK ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      origin: xy(chunk[0]),
      destination: xy(chunk.at(-1)),
      waypoints: chunk.slice(1, -1).map(xy),
      priority: 'RECOMMEND',
      summary: false,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await reply.json();
  const route = data.routes?.[0];
  if (!reply.ok || !route || route.result_code !== 0) {
    throw new Error(`HTTP ${reply.status} ${route?.result_msg ?? data.msg ?? ''}`.trim());
  }
  return route.sections.map((section) => {
    const path = [];
    for (const road of section.roads) {
      for (let i = 0; i < road.vertexes.length; i += 2) {
        const point = [road.vertexes[i + 1], road.vertexes[i]];
        const last = path.at(-1);
        if (!last || last[0] !== point[0] || last[1] !== point[1]) path.push(point);
      }
    }
    return { minutes: Math.max(1, Math.round(section.duration / 60)), meters: section.distance, path };
  });
}

export default async function handler(req, res) {
  if (!guard(req, res)) return; // 우리 화면에서 온 요청만, IP 마다 1분에 30번까지 (api/_guard.js)
  const key = process.env.KAKAO_REST_KEY;
  if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json')) {
    return send(res, 405, { error: 'POST application/json only' });
  }
  let input;
  try {
    input = req.body !== undefined ? req.body : await readBody(req);
  } catch {
    return send(res, 400, { error: 'bad request' });
  }
  const points = input?.points;
  if (!Array.isArray(points) || points.length < 2 || points.length > MAX_POINTS || !points.every(inJeju)) {
    return send(res, 400, { error: 'bad request' });
  }
  if (!key) {
    console.error('환경 변수 KAKAO_REST_KEY 가 없습니다.');
    return send(res, 503, { error: 'no key' });
  }

  // 바로 앞과 거의 같은 곳은 합쳐서 길찾기를 하고, 나중에 길이 0인 구간으로 되돌린다
  const kept = []; // points 의 번호
  points.forEach((p, i) => {
    if (!kept.length || meters(points[kept.at(-1)], p) > SAME_M) kept.push(i);
  });
  try {
    const legsOfKept = [];
    // 7곳씩 이어 부른다. 한 번에 들어가면 호출은 한 번이다
    for (let start = 0; start < kept.length - 1; start += PER_CALL - 1) {
      const chunk = kept.slice(start, start + PER_CALL).map((i) => points[i]);
      if (chunk.length < 2) break;
      legsOfKept.push(...(await directions(key, chunk)));
    }
    const legs = [];
    let k = 0;
    for (let i = 0; i < points.length - 1; i++) {
      // 합쳐진 목록에 남은 곳으로 가는 구간은 찾은 길을, 합쳐진 곳으로 가는 구간은 길이 0
      legs.push(kept.includes(i + 1) ? legsOfKept[k++] : { minutes: 0, meters: 0, path: [] });
    }
    return send(res, 200, { legs });
  } catch (err) {
    console.error(`길찾기 API 호출 실패: ${err.message}`);
    return send(res, 502, { error: 'route failed' });
  }
}
