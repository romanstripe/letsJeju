// 관광공사 TourAPI 다국어 서비스에서 제주 장소를 받아 data/tourapi_jeju_<언어>.json 으로 저장한다.
// 장소의 공식 외국어 이름에 쓴다. 실행: node scripts/fetch-tourapi-langs.mjs
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = new URL('../', import.meta.url);
const BASE = 'https://apis.data.go.kr/B551011';
const SERVICES = { en: 'EngService2', ja: 'JpnService2', 'zh-CN': 'ChsService2', 'zh-TW': 'ChtService2' };
const ROWS = 100;
const DELAY_MS = 300;

process.loadEnvFile(fileURLToPath(new URL('.env.local', ROOT)));
const RAW_KEY = process.env.TOURAPI_KEY;
if (!RAW_KEY) {
  console.error('.env.local 에 TOURAPI_KEY 가 없습니다.');
  process.exit(1);
}
const KEY = RAW_KEY.includes('%') ? decodeURIComponent(RAW_KEY) : RAW_KEY;
const mask = (text) => [RAW_KEY, KEY, encodeURIComponent(KEY)].reduce((t, k) => t.replaceAll(k, '***'), String(text));

async function page(service, pageNo) {
  const query = new URLSearchParams({ serviceKey: KEY, MobileOS: 'ETC', MobileApp: 'AppTest', _type: 'json', lDongRegnCd: '50', numOfRows: ROWS, pageNo });
  await sleep(DELAY_MS);
  const res = await fetch(`${BASE}/${service}/areaBasedList2?${query}`, { signal: AbortSignal.timeout(60_000) });
  const body = await res.text();
  let json;
  try {
    json = JSON.parse(body);
  } catch {
    json = null;
  }
  if (!res.ok || json?.response?.header?.resultCode !== '0000') {
    throw new Error(mask(`${service} HTTP ${res.status} ${body.slice(0, 300)}`));
  }
  return { items: json.response.body.items?.item ?? [], totalCount: Number(json.response.body.totalCount) };
}

for (const [lang, service] of Object.entries(SERVICES)) {
  try {
    const items = [];
    for (let pageNo = 1; ; pageNo += 1) {
      const got = await page(service, pageNo);
      items.push(...got.items);
      if (!got.items.length || items.length >= got.totalCount) break;
    }
    await writeFile(new URL(`data/tourapi_jeju_${lang}.json`, ROOT), JSON.stringify(items), 'utf8');
    console.log(`${service}: ${items.length}개 저장`);
  } catch (err) {
    console.error(mask(err.message));
    process.exitCode = 1;
  }
}
