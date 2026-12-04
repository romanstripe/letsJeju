// 피처드 구간마다 인터넷 사진을 고른다 (시험용).
// 실행: node scripts/pick-photos.mjs yongduam
// 카카오(다음) 이미지 검색 "장소 이름 + 사진 장면" → OpenAI 가 구간마다 한 장 고름
// 입력: src/data/featured/<id>.json 의 name, parts[].text, parts[].scene
// 결과: src/data/featured-web/<id>.json (git 제외). 사진 파일은 저장하지 않고 주소와 출처 페이지만.
//       PHOTO_SOURCE=web 으로 켠 개발 서버에서만 쓰인다.
// 키: .env.local 의 KAKAO_REST_KEY, OPENAI_API_KEY (모델은 OPENAI_MODEL)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const OUT = new URL('src/data/featured-web/', ROOT);
const DEFAULT_MODEL = 'gpt-6.2-sol';
const CANDIDATES = 8;
const MIN_WIDTH = 900;
const MAX_BYTES = 8 * 1024 * 1024;

process.loadEnvFile(fileURLToPath(new URL('.env.local', ROOT)));
const { KAKAO_REST_KEY, OPENAI_API_KEY } = process.env;
const MODEL = process.env.OPENAI_MODEL || DEFAULT_MODEL;

const mask = (text) => [KAKAO_REST_KEY, OPENAI_API_KEY].filter(Boolean).reduce((s, key) => s.replaceAll(key, '***'), text);

async function request(url, options) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(300_000) });
  const body = await res.text();
  if (!res.ok) throw new Error(mask(`HTTP ${res.status} ${new URL(url).hostname}\n${body.slice(0, 500)}`));
  return JSON.parse(body);
}

// 정해진 형식(JSON)으로 답을 받는다
async function ask(name, properties, system, content) {
  const data = await request('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      store: false,
      input: [
        { role: 'system', content: system },
        { role: 'user', content },
      ],
      text: {
        format: {
          type: 'json_schema',
          name,
          strict: true,
          schema: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false },
        },
      },
    }),
  });
  const output = (data.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((item) => item.type === 'output_text')
    .map((item) => item.text)
    .join('');
  if (data.status !== 'completed' || !output) throw new Error(`OpenAI 응답이 끝나지 않았습니다: ${data.status}`);
  return JSON.parse(output);
}

async function searchKakao(query) {
  const url = `https://dapi.kakao.com/v2/search/image?${new URLSearchParams({ query, sort: 'accuracy', size: '40' })}`;
  const { documents } = await request(url, { headers: { Authorization: `KakaoAK ${KAKAO_REST_KEY}` } });
  return documents
    .filter((d) => d.width >= MIN_WIDTH && d.width >= d.height * 1.2) // 가로 화면에 꽉 채울 사진만
    .map((d) => ({ url: d.image_url, source: d.display_sitename || new URL(d.doc_url).hostname, page: d.doc_url }));
}

// AI 에게 보여 줄 그림. 화면처럼 보낸 곳 주소(referrer) 없이 열리는지도 확인된다. 메모리에만 둔다
async function asData(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const type = res.headers.get('content-type')?.split(';')[0].trim();
    if (!res.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return bytes.length > MAX_BYTES ? null : `data:${type};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}

// 장면 문장을 그대로 넣으면 검색 결과가 거의 없을 때가 많아 짧은 낱말로 줄인다
async function keywords(place, scene) {
  const { words } = await ask(
    'keywords',
    { words: { type: 'array', items: { type: 'string' } } },
    '사진 장면을 이미지 검색어로 줄여. 장면에서 꼭 보여야 하는 것을 가리키는 명사 1~2개짜리 검색어를 2개, 구체적인 것부터. 장소 이름은 빼. 장면에 없는 말은 더하지 마.',
    `장소: ${place}\n장면: ${scene}`,
  );
  return words.slice(0, 2);
}

// "장소 이름 + 장면" → 모자라면 "장소 이름 + 줄인 낱말" → 장소 이름만
async function candidatesFor(place, scene, used) {
  const found = [];
  const seen = new Set(used);
  const add = async (words, limit) => {
    const rest = words.replace(new RegExp(`${place}(에서|에|의|은|는|이|가)?`, 'g'), '');
    const query = `${place} ${rest}`.replace(/\s+/g, ' ').trim();
    let count = 0;
    for (const candidate of await searchKakao(query)) {
      if (count === limit || found.length === CANDIDATES) break;
      if (seen.has(candidate.url)) continue;
      seen.add(candidate.url);
      const data = await asData(candidate.url);
      if (!data) continue;
      found.push({ ...candidate, data });
      count += 1;
    }
    console.log(`  검색 "${query}": ${count}장`);
  };
  await add(scene, CANDIDATES);
  if (found.length < CANDIDATES) for (const words of await keywords(place, scene)) await add(words, 4);
  if (found.length < 3) await add('', CANDIDATES);
  return found;
}

// 맞는 것이 없으면 null
async function pick(place, part, candidates) {
  if (!candidates.length) return null;
  const { number, reason } = await ask(
    'photo',
    { number: { type: 'integer' }, reason: { type: 'string' } },
    [
      '제주 관광 안내 화면에 가로로 꽉 채워 보여 줄 사진을 고르는 편집자야.',
      '사진 장면에 가장 잘 맞는 실제 풍경 사진의 번호를 답해.',
      '글자나 광고가 크게 얹힌 것, 여러 장을 이어 붙인 것, 그림이나 지도, 사람 얼굴이 크게 나온 것, 다른 장소로 보이는 것은 고르지 마.',
      '맞는 것이 하나도 없으면 번호는 0. 이유는 한 문장.',
    ].join('\n'),
    [
      { type: 'input_text', text: `장소: ${place}\n읽는 문장: ${part.text}\n원하는 사진 장면: ${part.scene}` },
      ...candidates.flatMap((c, i) => [
        { type: 'input_text', text: `${i + 1}번` },
        { type: 'input_image', image_url: c.data, detail: 'low' },
      ]),
    ],
  );
  const chosen = candidates[number - 1];
  return chosen ? { url: chosen.url, source: chosen.source, page: chosen.page, reason } : null;
}

const id = process.argv[2];
if (!id) throw new Error('지점 id 를 적어 주세요. 예: node scripts/pick-photos.mjs yongduam');
if (!KAKAO_REST_KEY || !OPENAI_API_KEY) throw new Error('.env.local 에 KAKAO_REST_KEY, OPENAI_API_KEY 가 있어야 합니다.');
const page = JSON.parse(await readFile(new URL(`src/data/featured/${id}.json`, ROOT), 'utf8'));

const chosen = {}; // 장면 글자 → 사진
const used = new Set(); // 구간마다 다른 사진
for (const [i, part] of page.parts.entries()) {
  const photo = await pick(page.name, part, await candidatesFor(page.name, part.scene, used));
  console.log(`${i + 1}구간 "${part.scene}": ${photo ? `${photo.source} ${photo.page}` : '맞는 것 없음 → 비짓제주 사진'}`);
  if (photo) {
    used.add(photo.url);
    chosen[part.scene] = photo;
  }
}
await mkdir(OUT, { recursive: true });
await writeFile(new URL(`${id}.json`, OUT), `${JSON.stringify(chosen, null, 2)}\n`, 'utf8');
console.log(`저장: src/data/featured-web/${id}.json (${Object.keys(chosen).length}구간)`);
