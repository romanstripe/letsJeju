// 비짓제주 기본 사실과 웹 검색으로 메모를 만든다.
// 실행: npm run engine:memo -- <지점 id 또는 장소 이름> [--force]
// 결과: engine/memos/<id>.md. content/places 에 없는 장소는 지점 파일도 만든다.
// 이미 있는 메모는 --force 일 때만 다시 만든다 (이전 메모는 engine/raw/ 에)
// 키: .env.local 의 OPENAI_API_KEY
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { transliterate } from '../src/names/transliterate.js';
import { amenityGroups, detailOnlyTags, themeGroups } from '../src/data/tagGroups.js';
import { isCafe, toPlace } from '../server/placeData.js';
import { cafeNames } from '../src/data/gourmet.js';
import { CANDIDATES } from './memoFormat.mjs';
import { ask, list, object, openaiConfig, Stop, text } from './openai.mjs';
import { PLACES, ROOT, readJson, writePlace } from './place.mjs';

const ENGINE = new URL('engine/', ROOT);
const GROUPS = new URL('content/groups.json', ROOT);
// 현장 디테일 후보: 검색어마다 따로 찾아서 모은 뒤 고른다
const QUERIES = ['포토존', '꿀팁', '주차', '코스'];
const MAX_CANDIDATES = 6;
const MIN_CANDIDATES = 5;
const MIN_SITES = 3;
const MAX_PER_SITE = 2;
// 근처: 직선거리 반경 안에서 종류를 섞어 뽑고, 그중 일부만 웹 검색으로 보강
const NEAR_METERS = 3000;
const NEAR_QUOTA = { 관광지: 2, 식당: 2, 카페: 1 };
const NEAR_COUNT = 5;
const NEAR_BOOST = 2;
const UNKNOWN = '확인 필요';

const SLOTS = [
  ['정체', '정체'],
  ['이름뜻', '이름 뜻'],
  ['역사지형', '역사나 지형'],
  ['숫자', '숫자'],
  ['좋은때', '좋은 때'],
  ['사진포인트', '사진 포인트'],
  ['실전팁', '실전 팁'],
];
const SCHEMA = object({
  ...Object.fromEntries(SLOTS.map(([key]) => [key, object({ 내용: list(text), 출처: text })])),
  근처보강: list(object({ 번호: { type: 'integer' }, 이유: text, 출처: text })),
  확인필요: list(text),
});
const CANDIDATE_SCHEMA = object({ 후보: list(object({ 문장: text, 출처: text })) });
const PICK_SCHEMA = object({ 번호: list({ type: 'integer' }) });

const USED_TAGS = new Set([...themeGroups.flatMap((g) => g.tags), ...amenityGroups.flatMap((g) => g.tags), ...detailOnlyTags]);
// 숙박(c3), 행사(c5), 테마 기사(c6)는 지점이 아니다. 같은 이름이면 앞의 분류를 먼저
const CATEGORY_ORDER = ['c1', 'c4', 'c2'];

const squash = (name) => String(name).replace(/\s/g, '');

// ── 비짓제주
// 원본(data/)에는 주소가 있다. 없으면 커밋된 api-data (주소 없음)
async function visitJeju() {
  const raw = new URL('data/visitjeju_kr.json', ROOT);
  if (existsSync(raw)) {
    const data = await readJson(raw);
    return (Array.isArray(data) ? data : data.items).map((item) => ({ ...toPlace(item), address: item.roadaddress || item.address || '' }));
  }
  console.log('data/visitjeju_kr.json 이 없어 public/api-data/ko 를 씁니다 (주소 없음).');
  const [places, gourmet] = await Promise.all(['places', 'gourmet'].map((name) => readJson(new URL(`public/api-data/ko/${name}.json`, ROOT))));
  return [...places, ...gourmet].map((place) => ({ ...place, address: '' }));
}

function findByName(items, name) {
  const usable = items.filter((p) => CATEGORY_ORDER.includes(p.category));
  const rank = (p) => CATEGORY_ORDER.indexOf(p.category);
  const exact = usable.filter((p) => squash(p.title) === squash(name)).sort((a, b) => rank(a) - rank(b));
  if (exact.length && (exact.length === 1 || rank(exact[0]) < rank(exact[1]))) return exact[0];
  const near = exact.length ? exact : usable.filter((p) => squash(p.title).includes(squash(name))).sort((a, b) => rank(a) - rank(b));
  if (!near.length) throw new Stop(`비짓제주에서 "${name}"을 찾지 못했습니다.`);
  // 비슷한 이름은 멋대로 고르지 않는다
  const lines = near.slice(0, 15).map((p) => `  - ${p.title} (${p.region.join(' ')}, ${p.id})`);
  throw new Stop(`"${name}"과 똑같은 이름을 하나로 정하지 못했습니다. 아래의 이름이나 번호로 다시 실행하세요.\n${lines.join('\n')}`);
}

// ── 근처
const meters = (a, b) => Math.hypot((a[0] - b.lat) * 111000, (a[1] - b.lng) * 93000);
const kindOf = (p) => {
  if (p.category === 'c1') return '관광지';
  if (p.category !== 'c4') return null;
  return cafeNames.has(p.title) || isCafe(p) ? '카페' : '식당';
};
const oneLine = (value) => String(value).replace(/\s+/g, ' ').trim();

// 종류별 몫만큼 가까운 곳부터, 모자라면 남은 곳 중 가까운 곳으로 채워 거리순으로
export function nearbyPlaces(place, source, items) {
  if (place.좌표?.length !== 2) return [];
  const names = new Set([squash(place.이름)]);
  const around = items
    .filter((p) => p.id !== source?.id && p.lat !== null && p.lng !== null && oneLine(p.introduction))
    .map((p) => ({ ...p, kind: kindOf(p), distance: meters(place.좌표, p) }))
    .filter((p) => p.kind && p.distance <= NEAR_METERS)
    .sort((a, b) => a.distance - b.distance)
    .filter((p) => !names.has(squash(p.title)) && names.add(squash(p.title)));
  const picked = Object.entries(NEAR_QUOTA).flatMap(([kind, n]) => around.filter((p) => p.kind === kind).slice(0, n));
  picked.push(...around.filter((p) => !picked.includes(p)).slice(0, NEAR_COUNT - picked.length));
  return picked.sort((a, b) => a.distance - b.distance);
}

const distanceText = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`);
const nearLine = (p) => `${p.title} (${p.kind}, 직선 ${distanceText(p.distance)}): ${oneLine(p.introduction)}`;

// ── 지점
async function readPlaces() {
  if (!existsSync(PLACES)) return [];
  const files = (await readdir(PLACES)).filter((f) => f.endsWith('.json'));
  return Promise.all(files.map((file) => readJson(new URL(file, PLACES))));
}

function newId(title, taken) {
  const base = transliterate(title, 'en').toLowerCase().replace(/[^a-z0-9]/g, '') || 'place';
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}${n}`;
  return id;
}

// 있는 지점이면 그것을, 없으면 새로 만들 지점을 돌려준다 (저장은 메모를 만든 뒤에)
export function resolvePlace(input, places, items) {
  const known = places.find((p) => p.id === input) ?? places.find((p) => squash(p.이름) === squash(input));
  if (known) return { place: known, source: items.find((p) => p.id === known.visitjeju_id), isNew: false };

  const source = items.find((p) => p.id === input) ?? findByName(items, input);
  const same = places.find((p) => p.visitjeju_id === source.id);
  if (same) return { place: same, source, isNew: false };

  const id = newId(source.title, new Set(places.map((p) => p.id)));
  const place = {
    id,
    이름: source.title,
    묶음: id,
    좌표: source.lat !== null && source.lng !== null ? [source.lat, source.lng] : [],
    visitjeju_id: source.id,
    대본: [],
    화면: {},
    확인필요: [],
  };
  return { place, source, isNew: true };
}

async function savePlace(place) {
  await mkdir(PLACES, { recursive: true });
  await writePlace(place);
  const groups = existsSync(GROUPS) ? await readJson(GROUPS) : { 묶음: [] };
  const group = groups.묶음.find((g) => g.id === place.묶음);
  if (!group) groups.묶음.push({ id: place.묶음, 이름: place.이름, 지점: [place.id] });
  else if (!group.지점.includes(place.id)) group.지점.push(place.id);
  await writeFile(GROUPS, `${JSON.stringify(groups, null, 2)}\n`, 'utf8');
}

function basicFacts(place, source) {
  if (!source) return [['이름', place.이름]];
  return [
    ['이름', source.title],
    ['주소', source.address],
    ['지역', source.region.join(' ')],
    ['소개', source.introduction.replace(/\s+/g, ' ').trim()],
    ['태그', [...new Set(source.tags.filter((tag) => USED_TAGS.has(tag)))].join(', ')],
  ].filter(([, value]) => value);
}

const visitUrl = (id) => (/^(CONT|CNTS)_\d+$/.test(id ?? '') ? `https://www.visitjeju.net/kr/detail/view?contentsid=${id}` : '');

// ── 출처 확인
const urlKey = (url) => {
  try {
    const u = new URL(url);
    for (const name of [...u.searchParams.keys()]) if (name.startsWith('utm_')) u.searchParams.delete(name);
    return `${u.hostname.replace(/^(www|m)\./, '')}${u.pathname.replace(/\/$/, '')}?${u.searchParams}`;
  } catch {
    return '';
  }
};
const isImage = (url) => /\.(jpe?g|png|gif|webp|avif|svg)(\?|$)/i.test(url) || /pstatic\.net|imgpath|thumbnailpath/i.test(url);
const cleanUrl = (url) => {
  try {
    const u = new URL(String(url).trim().split(/\s/)[0]); // 주소 뒤에 링크 표기가 덧붙어 올 때가 있다
    if (!/^https?:$/.test(u.protocol) || isImage(u.href)) return '';
    for (const name of [...u.searchParams.keys()]) if (name.startsWith('utm_')) u.searchParams.delete(name);
    return u.href.replace(/\(/g, '%28').replace(/\)/g, '%29');
  } catch {
    return '';
  }
};
// 본문에 섞여 들어온 링크를 지우고 한 줄로
const cleanText = (value) =>
  String(value)
    .replace(/\s*\(?!?\[[^\]]*\]\([^)]*\)\)?/g, '')
    .replace(/\s*\(?https?:\/\/[^\s)]+\)?/g, '')
    .replace(/<!--|-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[-*#\s]+/, '')
    .trim();

// 검색에서 실제로 나온 주소들. AI 가 지어낸 링크를 걸러낸다
function searched(data) {
  const urls = (data.output ?? []).flatMap((item) => [
    ...(item.action?.sources ?? []).map((s) => s.url),
    item.action?.url,
    ...(item.content ?? []).flatMap((c) => (c.annotations ?? []).map((a) => a.url)),
  ]);
  return new Set(urls.filter(Boolean).map(urlKey));
}

const SPONSORED = /협찬|체험단|원고료|제공\s?받아|지원\s?받아/;
const MARK = '(협찬글)';
const hasMark = (value) => /\(\s*협찬\s?글\s*\)/.test(value);
const unmark = (value) => value.replace(/\s*\(\s*협찬\s?글\s*\)/g, '').trim();
// AI 가 붙였거나 코드가 페이지에서 협찬 문구를 찾았으면 끝에 한 번만 붙인다
const marked = (value, sponsored) => (sponsored || hasMark(value) ? `${unmark(value)} ${MARK}` : value);

// 출처를 직접 열어 협찬 문구가 있는지 본다. { state: 'sponsored' | 'clean' | 'unread', found: 걸린 곳 앞뒤 글 }
// 이미지로 넣은 표시와 영상 속 표시는 읽지 못한다
async function sponsorCheck(url) {
  const u = new URL(url);
  const unread = { state: 'unread' };
  if (/(^|\.)(youtube\.com|youtu\.be|instagram\.com|tiktok\.com)$/.test(u.hostname)) return unread;
  if (u.hostname === 'blog.naver.com') u.hostname = 'm.blog.naver.com'; // PC 주소는 본문이 비어 있다
  try {
    const res = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return unread;
    const body = (await res.text()).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const hit = SPONSORED.exec(body);
    if (!hit) return { state: 'clean' };
    return { state: 'sponsored', found: body.slice(Math.max(0, hit.index - 30), hit.index + 30).trim() };
  } catch {
    return unread;
  }
}

const siteOf = (url) => new URL(url).hostname.replace(/^(www|m)\./, '');

const SEARCH = {
  tools: [{ type: 'web_search', user_location: { type: 'approximate', country: 'KR' } }],
  tool_choice: 'required',
  include: ['web_search_call.action.sources'],
};

// 검색어 하나로 후보를 찾는다. 이번 검색에 실제로 나온 주소만 남긴다
async function searchCandidates({ config, system, place, facts, query }) {
  const { data, result } = await ask({
    ...config,
    name: 'candidates',
    schema: CANDIDATE_SCHEMA,
    system,
    user: [`검색어: "${place.이름} ${query}"`, `대상 장소의 비짓제주 기본 사실:\n${facts}`].join('\n\n'),
    extra: SEARCH,
    timeout: 600_000,
  });
  const seen = searched(data);
  const found = [];
  const dropped = [];
  for (const item of result.후보) {
    const sentence = cleanText(item.문장);
    const url = cleanUrl(item.출처);
    if (!sentence) continue;
    if (!url || !seen.has(urlKey(url))) dropped.push(`후보 "${sentence}": 출처가 검색 결과에 없음`);
    else found.push({ sentence, url, query });
  }
  return { data, found, dropped };
}

// 협찬 문구가 있는 글에 표시를 붙이고, 겹치는 말을 정리한 뒤, 여러 사이트에서 돌아가며 고른다
async function pickCandidates({ config, pool, known }) {
  const checks = new Map();
  const checked = await Promise.all(
    pool.map(async (item) => {
      if (!checks.has(item.url)) checks.set(item.url, sponsorCheck(item.url));
      const check = await checks.get(item.url);
      return { ...item, byAi: hasMark(item.sentence), check, sentence: marked(item.sentence, check.state === 'sponsored') };
    }),
  );
  if (!checked.length) return { picked: [], checked };

  // 번호만 돌려받으므로 문장과 출처는 바뀌지 않는다
  const { result } = await ask({
    ...config,
    name: 'pick',
    schema: PICK_SCHEMA,
    system: [
      '현장 해설에 쓸 후보 문장을 고르는 편집자야. 번호만 답해.',
      '같은 이야기를 하는 후보는 가장 구체적인 하나만 남겨. 이미 메모에 있는 이야기를 되풀이하는 후보, 다른 곳에도 그대로 쓸 수 있는 뻔한 말, 다른 장소 이야기는 빼.',
      `${MARK} 표시는 협찬 문구가 있는 글이라는 뜻이야. 표시만으로 빼지는 말고, 같은 이야기라면 표시가 없는 것을 남겨.`,
      '남은 번호를 "여기서만 할 수 있는 말"에 가까운 순서로 모두 적어.',
    ].join('\n'),
    user: `메모에 이미 있는 이야기:\n${known}\n\n후보:\n${checked.map((item, i) => `${i + 1}. ${item.sentence}`).join('\n')}`,
  });
  const ranked = [...new Set(result.번호)].map((n) => checked[n - 1]).filter(Boolean);
  const bySite = Map.groupBy(ranked, (item) => siteOf(item.url));
  const picked = [];
  for (let round = 0; round < MAX_PER_SITE; round += 1) {
    for (const group of bySite.values()) if (group[round] && picked.length < MAX_CANDIDATES) picked.push(group[round]);
  }
  return { picked: ranked.filter((item) => picked.includes(item)), checked };
}

async function buildMemo({ place, facts, factUrl, result, seen, near, picked }) {
  const known = new Set([...seen, ...(factUrl ? [urlKey(factUrl)] : [])]);
  const verified = (url) => {
    const clean = cleanUrl(url);
    return clean && known.has(urlKey(clean)) ? clean : '';
  };
  const todo = result.확인필요.map(cleanText).filter(Boolean);
  const dropped = [];

  const slots = SLOTS.map(([key, title]) => {
    const url = verified(result[key].출처);
    let lines = result[key].내용.map(cleanText).filter(Boolean);
    if (!url) {
      // 출처를 확인할 수 없는 내용은 메모에 넣지 않는다
      if (lines.some((line) => line !== UNKNOWN)) dropped.push(`${title}: 출처가 검색 결과에 없어 비움 (${result[key].출처 || '링크 없음'})`);
      lines = [];
      todo.push(`${title}: 출처 확인`);
    }
    if (!lines.length) lines = [UNKNOWN];
    return `### ${title}\n\n${lines.map((line) => `- ${line}`).join('\n')}${url ? `\n- 출처: ([출처](${url}))` : ''}`;
  });

  const boosts = new Map();
  const boostChecks = [];
  for (const item of result.근처보강) {
    if (boosts.size === NEAR_BOOST) break;
    const target = near[item.번호 - 1];
    const reason = cleanText(item.이유);
    const url = verified(item.출처);
    if (!target || !reason || boosts.has(target)) continue;
    if (!url) dropped.push(`근처 "${target.title}" 보강: 출처가 검색 결과에 없음`);
    else {
      const check = await sponsorCheck(url);
      const sentence = marked(reason, check.state === 'sponsored');
      boostChecks.push({ sentence, url, byAi: hasMark(reason), check });
      boosts.set(target, `  - 같이 가면: ${sentence}${check.state === 'unread' ? ' [협찬 여부 직접 확인]' : ''} ([출처](${url}))`);
    }
  }
  const nearLines = near.map((p) => {
    const link = visitUrl(p.id);
    return [`- ${nearLine(p)}${link ? ` ([비짓제주](${link}))` : ''}`, boosts.get(p)].filter(Boolean).join('\n');
  });
  slots.push(`### 근처 (반경 ${NEAR_METERS / 1000}km, 비짓제주)\n\n${nearLines.join('\n') || '- 확인 필요'}`);
  if (near.length < NEAR_COUNT) todo.push(`근처: 반경 ${NEAR_METERS / 1000}km 안에서 ${near.length}곳만 찾음`);
  if (boosts.size < Math.min(NEAR_BOOST, near.length)) todo.push('근처: 같이 가면 좋은 이유 출처 확인');

  const memo = [
    `<!--\n${place.이름} 메모. npm run engine:memo 가 웹 검색으로 만든 것이라 틀릴 수 있다.\n"${CANDIDATES}" 에서 맞는 것만 [x] 로 체크한다. 체크한 것만 대본의 현장 디테일이 된다.\n${MARK} 은 협찬 문구가 있는 글에서 온 내용이다.\n출처 링크는 대본을 만들 때 AI 에게 보내지 않는다.\n-->`,
    `## 기본 사실\n\n${facts.map(([name, value]) => `- ${name}: ${value}`).join('\n')}${factUrl ? `\n- 출처: ([비짓제주](${factUrl}))` : ''}`,
    `## 메모\n\n${slots.join('\n\n')}`,
    `## ${CANDIDATES}\n\n${picked.map(candidateLine).join('\n') || '(찾은 후보가 없음)'}`,
    `## 확인필요\n\n${[...new Set(todo)].map((item) => `- ${item}`).join('\n') || '(없음)'}`,
  ].join('\n\n');
  return { memo: `${memo}\n`, dropped, boostChecks };
}

const candidateLine = ({ sentence, url, check }) => `- [ ] ${sentence}${check.state === 'unread' ? ' [협찬 여부 직접 확인]' : ''} ([출처](${url}))`;

// AI 의 표시와 코드의 검사가 맞는지 보여 준다
function reportSponsored(items) {
  const hits = items.filter((c) => c.byAi || c.check.state === 'sponsored');
  const count = (fn) => items.filter(fn).length;
  console.log(
    `협찬글 확인 ${items.length}건: AI 가 표시 ${count((c) => c.byAi)}, 코드가 문구 발견 ${count((c) => c.check.state === 'sponsored')}, 둘 다 ${count((c) => c.byAi && c.check.state === 'sponsored')}, 페이지를 못 읽음 ${count((c) => c.check.state === 'unread')}`,
  );
  for (const c of hits) {
    console.log(`  - ${c.where} AI ${c.byAi ? 'O' : 'X'} / 코드 ${c.check.state === 'sponsored' ? 'O' : c.check.state === 'unread' ? '못 읽음' : 'X'}: ${c.url}${c.check.found ? `\n      걸린 글: …${c.check.found}…` : ''}`);
  }
}

async function main(args) {
  const force = args.includes('--force');
  const input = args.filter((a) => a !== '--force').join(' ').trim();
  if (!input) throw new Stop('지점 id 나 장소 이름을 적어 주세요. 예: npm run engine:memo -- seopjikoji');

  const items = await visitJeju();
  const { place, source, isNew } = resolvePlace(input, await readPlaces(), items);
  const url = new URL(`memos/${place.id}.md`, ENGINE);
  if (existsSync(url) && !force) {
    throw new Stop(`engine/memos/${place.id}.md 가 이미 있습니다. 체크한 내용을 지키려고 덮어쓰지 않습니다. 다시 만들려면 --force 를 붙이세요.`);
  }
  const { key, model } = openaiConfig();
  const facts = basicFacts(place, source);
  const factUrl = source ? visitUrl(source.id) : '';
  if (!source) console.log('비짓제주 항목을 찾지 못해 이름만으로 검색합니다.');

  const near = nearbyPlaces(place, source, items);
  const config = { key, model };
  const factText = facts.map(([name, value]) => `- ${name}: ${value}`).join('\n');
  const [memoSystem, candidateSystem] = await Promise.all(
    ['memo', 'candidates'].map((name) => readFile(new URL(`prompts/${name}.txt`, ENGINE), 'utf8')),
  );

  console.log(`${place.이름}: ${model} 로 웹 검색 ${QUERIES.length + 1}번 하는 중... (몇 분 걸릴 수 있어요)`);
  const [main_, ...searches] = await Promise.all([
    ask({
      ...config,
      name: 'memo',
      schema: SCHEMA,
      system: memoSystem,
      user: [
        `제주도의 "${place.이름}" 을 조사해.`,
        `비짓제주 기본 사실:\n${factText}`,
        factUrl ? `비짓제주 기본 사실의 출처 주소: ${factUrl}` : '',
        near.length
          ? `근처 장소 (비짓제주, 직선거리):\n${near.map((p, i) => `${i + 1}. ${nearLine(p)}`).join('\n')}\n이 중 ${NEAR_BOOST}곳만 골라 "근처보강"에 번호, 왜 같이 가면 좋은지, 출처를 적어.`
          : '근처 장소가 없으니 "근처보강"은 빈 목록.',
      ].filter(Boolean).join('\n\n'),
      extra: SEARCH,
      timeout: 600_000,
    }),
    ...QUERIES.map((query) => searchCandidates({ config, system: candidateSystem, place, facts: factText, query })),
  ]);

  const raw = new URL('raw/', ENGINE);
  await mkdir(raw, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const responses = { memo: main_.data, ...Object.fromEntries(searches.map((s, i) => [QUERIES[i], s.data])) };
  await writeFile(new URL(`${place.id}-${stamp}.memo-response.json`, raw), JSON.stringify(responses, null, 2), 'utf8');

  const pool = searches.flatMap((s) => s.found);
  const known = SLOTS.flatMap(([key]) => main_.result[key].내용).join('\n');
  const { picked, checked } = await pickCandidates({ config, pool, known });
  const { memo, dropped, boostChecks } = await buildMemo({ place, facts, factUrl, result: main_.result, seen: searched(main_.data), near, picked });
  dropped.push(...searches.flatMap((s) => s.dropped));
  if (existsSync(url)) await writeFile(new URL(`${place.id}-${stamp}.memo-before.md`, raw), await readFile(url, 'utf8'), 'utf8');
  await mkdir(new URL('memos/', ENGINE), { recursive: true });
  await writeFile(url, memo, 'utf8');
  if (isNew) {
    await savePlace(place);
    console.log(`새 지점: content/places/${place.id}.json (content/groups.json 에도 추가)`);
    if (!place.좌표.length) console.log('비짓제주에 좌표가 없습니다. 지점 파일에 직접 적어 주세요.');
  }
  console.log(`저장: engine/memos/${place.id}.md`);
  reportSponsored([...boostChecks.map((c) => ({ ...c, where: '근처 보강' })), ...checked.map((c) => ({ ...c, where: `후보(${c.query})` }))]);
  if (dropped.length) console.log(['뺀 것', ...dropped.map((line) => `  - ${line}`)].join('\n'));
  const sites = new Set(picked.map((item) => siteOf(item.url)));
  console.log(`근처 ${near.length}곳. 후보 ${picked.length}개, 사이트 ${sites.size}곳 (모은 후보 ${pool.length}개: ${QUERIES.map((q, i) => `${q} ${searches[i].found.length}`).join(', ')})`);
  if (picked.length < MIN_CANDIDATES) console.log(`현장 디테일 후보가 ${MIN_CANDIDATES}개보다 적습니다.`);
  if (sites.size < MIN_SITES) console.log(`후보의 출처가 ${MIN_SITES}곳보다 적습니다.`);
  console.log(`
다음: engine/memos/${place.id}.md 를 읽고 틀린 곳을 고치고, 후보 중 맞는 것만 [x] 로 체크한 뒤
      npm run engine -- ${place.id}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main(process.argv.slice(2));
  } catch (err) {
    if (!(err instanceof Stop)) throw err;
    console.error(err.message);
    process.exitCode = 1;
  }
}
