// 비짓제주 다른 언어 원본을 받아 data/visitjeju_<locale>.json 으로 저장한다 (data/ 는 git 에 없음)
// 실행: node scripts/fetch-visitjeju-locales.mjs            → en jp cn zh 전부
//       node scripts/fetch-visitjeju-locales.mjs jp         → 하나만
// 받은 뒤 npm run data 로 화면용 파일을 만든다. 한국어(kr)는 check-visitjeju.mjs 로 받는다.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = new URL('../', import.meta.url);
const API = 'https://api.visitjeju.net/vsjApi/contents/searchList';
const DELAY_MS = 300;
const TRIES = 3;

process.loadEnvFile(fileURLToPath(new URL('.env.local', ROOT)));
const KEY = process.env.VISITJEJU_API_KEY;
if (!KEY) {
  console.error('.env.local 에 VISITJEJU_API_KEY 가 없습니다.');
  process.exit(1);
}
const mask = (text) => String(text).replaceAll(KEY, '***');

async function fetchPage(locale, page) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await fetch(`${API}?${new URLSearchParams({ apiKey: KEY, locale, page })}`, { signal: AbortSignal.timeout(60_000) });
      const body = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status} ${body.slice(0, 200)}`);
      const json = JSON.parse(body);
      if (!Array.isArray(json.items) || json.items.length === 0) throw new Error(body.slice(0, 200));
      return json;
    } catch (err) {
      if (attempt === TRIES) throw new Error(mask(`locale=${locale} page=${page}: ${err.message}`));
      await sleep(2000 * attempt);
    }
  }
}

const locales = process.argv.slice(2).length ? process.argv.slice(2) : ['en', 'jp', 'cn', 'zh'];
for (const locale of locales) {
  try {
    const first = await fetchPage(locale, 1);
    const { pageCount, totalCount } = first;
    const items = [...first.items];
    for (let page = 2; page <= pageCount; page += 1) {
      await sleep(DELAY_MS);
      items.push(...(await fetchPage(locale, page)).items);
      if (page % 10 === 0) console.log(`${locale} ${page}/${pageCount}`);
    }
    // 끝까지 받은 경우에만 저장한다
    await writeFile(new URL(`data/visitjeju_${locale}.json`, ROOT), JSON.stringify(items), 'utf8');
    console.log(`${locale}: ${items.length}개 저장 (API totalCount ${totalCount})`);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
