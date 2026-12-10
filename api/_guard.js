// 키를 쓰는 /api 함수(translate, route, search)의 문지기. 함수 맨 앞에서 guard(req, res) 를 부른다.
// 이름이 _ 로 시작해서 Vercel 이 주소(/api/_guard)로 만들지 않는다.
//
// 1. 우리 화면에서 온 요청만: Origin(없으면 Referer)의 주소가 아래 목록에 없으면 403.
//    브라우저가 붙이는 값이라 다른 사이트가 우리 API 를 가져다 쓰는 것은 막지만,
//    직접 만든 요청(curl 등)은 이 값을 꾸밀 수 있다. 그쪽은 2번과 키의 사용량 한도로 막는다.
// 2. 같은 IP 에서 1분에 LIMIT 번까지: 넘으면 429.
//    세는 곳이 메모리라 서버가 여러 개이거나 새로 뜨면 따로 센다. 대강의 막이다.
const PRODUCTION = 'lets-jeju.vercel.app';
const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const LIMIT = 30;
const WINDOW_MS = 60_000;
const MAX_IPS = 5000; // 이보다 많이 쌓이면 지난 것을 지운다

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

const hostOf = (value) => {
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
};

// Vercel 이 배포마다 넣어 주는 주소: 그 배포의 주소, 브랜치 주소, 프로젝트의 대표 주소. 미리보기 배포는 여기로 통과한다
const vercelHosts = () =>
  [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);

function allowedOrigin(req) {
  const host = hostOf(req.headers.origin ?? req.headers.referer);
  if (!host) return false;
  if (host === PRODUCTION || vercelHosts().includes(host)) return true;
  if (LOCAL.has(new URL(`http://${host}`).hostname)) return true;
  // 개발 서버를 같은 와이파이의 태블릿에서 열 때(http://192.168.x.x:5173): 배포가 아니면 요청을 받은 주소와 같은 곳은 통과
  return !process.env.VERCEL && host === req.headers.host;
}

const hits = new Map(); // ip → { count, resetAt }

function overLimit(ip, now) {
  let entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (hits.size >= MAX_IPS) for (const [key, value] of hits) if (value.resetAt <= now) hits.delete(key);
    entry = { count: 0, resetAt: now + WINDOW_MS };
    hits.set(ip, entry);
  }
  entry.count += 1;
  return entry.count > LIMIT ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

// 통과하면 true. 막았으면 응답까지 보내고 false
export function guard(req, res) {
  if (!allowedOrigin(req)) {
    send(res, 403, { error: 'forbidden' });
    return false;
  }
  // Vercel 은 x-forwarded-for 의 첫 값에 실제 접속 IP 를 넣어 준다
  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  const wait = overLimit(ip, Date.now());
  if (wait) {
    res.setHeader('Retry-After', String(wait));
    send(res, 429, { error: 'too many requests' });
    return false;
  }
  return true;
}
