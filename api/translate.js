// /api/translate : Google Cloud Translation(v2)을 대신 부른다. (Vercel 함수, 개발 서버도 이 파일을 쓴다)
// 키는 여기(서버)에서만 쓴다. 환경 변수 GOOGLE_TRANSLATE_KEY, 없으면 GOOGLE_TTS_KEY.
import { guard } from './_guard.js';

const LANGS = new Set(['ko', 'en', 'ja', 'zh-CN', 'zh-TW']);
const MAX_TEXT = 500;
const MAX_BODY = 4000;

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

export default async function handler(req, res) {
  if (!guard(req, res)) return; // 우리 화면에서 온 요청만, IP 마다 1분에 30번까지 (api/_guard.js)
  const key = process.env.GOOGLE_TRANSLATE_KEY || process.env.GOOGLE_TTS_KEY;
  // JSON 만 받는다 (다른 사이트의 단순 폼 요청을 막는다)
  if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json')) {
    return send(res, 405, { error: 'POST application/json only' });
  }
  let input;
  try {
    // Vercel 은 본문을 읽어 req.body 에 넣어 준다. 개발 서버에서는 직접 읽는다
    input = req.body !== undefined ? req.body : await readBody(req);
  } catch {
    return send(res, 400, { error: 'bad request' });
  }
  const { text, source, target } = input ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT || !LANGS.has(source) || !LANGS.has(target)) {
    return send(res, 400, { error: 'bad request' });
  }
  if (!key) {
    console.error('환경 변수 GOOGLE_TRANSLATE_KEY 또는 GOOGLE_TTS_KEY 가 없습니다.');
    return send(res, 503, { error: 'no key' });
  }
  try {
    // 키는 URL 이 아니라 헤더로 보낸다
    const reply = await fetch('https://translation.googleapis.com/language/translate/v2', {
      method: 'POST',
      headers: { 'X-Goog-Api-Key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text, source, target, format: 'text' }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await reply.json();
    if (!reply.ok) {
      console.error(`번역 API HTTP ${reply.status}: ${data.error?.message}`);
      return send(res, 502, { error: 'translate failed', status: reply.status });
    }
    return send(res, 200, { text: data.data.translations[0].translatedText });
  } catch (err) {
    console.error(`번역 API 호출 실패: ${err.message}`);
    return send(res, 502, { error: 'translate failed' });
  }
}
