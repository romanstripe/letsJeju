// 피처드 페이지(/featured/<id>)의 구간 음성과 사진을 만든다.
// 실행: npm run featured -- yongduam
// 입력: content/places/<id>.json (content/ 는 git 제외라서, 화면이 읽는 값은 아래 결과에 옮겨 적는다)
// 결과: public/audio/featured/*.mp3, src/data/featured/<id>.json (이름, 좌표, 비짓제주 번호, 웹 사진 포함, 커밋한다)
// 앱에 내보내려면 src/data/featuredPlaces.js 에 id 를 적는다
// 사진 파일은 저장하지 않고 주소와 출처 페이지만 적는다. 사진만 다시 고르고 싶을 때도 이 명령을 다시 돌린다 (대본이 그대로면 음성은 다시 만들지 않는다).
// 키: .env.local 의 GOOGLE_TTS_KEY, OPENAI_API_KEY, KAKAO_REST_KEY
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import { ask, integer, list, object, openaiConfig, Stop, text } from '../engine/openai.mjs';
import { PLACES, ROOT, readJson } from '../engine/place.mjs';
import { SPEAKING_RATE, synthesize, VOICE } from './tts.mjs';

const AUDIO = new URL('public/audio/featured/', ROOT);
const DATA = new URL('src/data/featured/', ROOT);
const WEB_CANDIDATES = 8;
const MIN_WIDTH = 900;
const MAX_BYTES = 8 * 1024 * 1024;
const SCHEMA = object({ 번호: integer, 이유: text });

// ── 음성
// 언어 코드와 구간 번호로 이름을 고정하고, 해시로 대본이 바뀐 음성만 다시 만든다.
async function makeAudio(id, parts) {
  const placeAudio = new URL(`${id}/`, AUDIO);
  await mkdir(placeAudio, { recursive: true });
  const file = new URL(`${id}.json`, DATA);
  const existing = existsSync(file) ? await readJson(file) : null;
  const tracks = [];
  for (const [i, part] of parts.entries()) {
    const hash = createHash('sha1').update(`${VOICE}|${SPEAKING_RATE}|${part.text}`).digest('hex').slice(0, 8);
    const name = `kr${i + 1}.mp3`;
    const oldHash = existing?.parts?.[i]?.audioHash?.kr;
    if (!existsSync(new URL(name, placeAudio)) || oldHash !== hash) {
      const key = process.env.GOOGLE_TTS_KEY;
      if (!key) throw new Stop('.env.local 에 GOOGLE_TTS_KEY 가 없습니다.');
      await writeFile(new URL(name, placeAudio), await synthesize(key, part.text));
      console.log(`음성 만듦: public/audio/featured/${id}/${name}`);
    }
    tracks.push({
      path: `/audio/featured/${id}/${name}`,
      hash,
      previousAudio: existing?.parts?.[i]?.audio,
      previousHash: existing?.parts?.[i]?.audioHash,
      // 다른 언어 자막 (scripts/translate-featured.mjs). 대본이 바뀌었으면 그쪽에서 다시 번역한다
      translated: existing?.parts?.[i]?.texts && { texts: existing.parts[i].texts, textsHash: existing.parts[i].textsHash },
    });
  }
  const old = (await readdir(AUDIO)).filter((f) => new RegExp(`^${id}-(?:\\d+-[0-9a-f]{8}|(?:kr|en|jp|cn|zh)\\d+)\\.mp3$`).test(f));
  await Promise.all(old.map((f) => unlink(new URL(f, AUDIO))));
  return tracks;
}

// ── 비짓제주 사진
const squash = (value) => String(value).replace(/\s/g, '');
const visitPhoto = (item) => ({
  url: item.repPhoto.photoid.imgpath,
  source: '비짓제주',
  page: `https://www.visitjeju.net/kr/detail/view?contentsid=${item.contentsid}`,
  title: item.title,
});

// 그 지점의 대표 사진과, 이름에 지점 이름이 들었거나 대본에 이름이 나오는 관광지의 대표 사진
async function visitCandidates(place) {
  const file = new URL('data/visitjeju_kr.json', ROOT);
  if (!existsSync(file)) throw new Stop('data/visitjeju_kr.json 이 없습니다. node scripts/check-visitjeju.mjs 로 받으세요.');
  const data = await readJson(file);
  const items = (Array.isArray(data) ? data : data.items).filter((item) => item.repPhoto?.photoid?.imgpath);
  const main = items.find((item) => item.contentsid === place.visitjeju_id);
  if (!main) throw new Stop(`비짓제주에 ${place.이름} 대표 사진이 없습니다.`);
  const script = squash(place.대본.map((part) => `${part.text} ${part.사진}`).join(' '));
  const related = items.filter(
    (item) => item !== main && item.contentscd?.value === 'c1' && (item.title.includes(place.이름) || script.includes(squash(item.title))),
  );
  return [main, ...related].map(visitPhoto);
}

// ── 카카오(다음) 이미지 검색
async function searchKakao(query) {
  const key = process.env.KAKAO_REST_KEY;
  if (!key) throw new Stop('.env.local 에 KAKAO_REST_KEY 가 없습니다.');
  const url = `https://dapi.kakao.com/v2/search/image?${new URLSearchParams({ query, sort: 'accuracy', size: '40' })}`;
  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${key}` }, signal: AbortSignal.timeout(20_000) });
  const body = await res.text();
  if (!res.ok) throw new Stop(`카카오 이미지 검색 에러 HTTP ${res.status}\n${body.slice(0, 500).replaceAll(key, '***')}`);
  return JSON.parse(body)
    .documents.filter((d) => d.width >= MIN_WIDTH && d.width >= d.height * 1.2) // 가로 화면에 꽉 채울 사진만
    .map((d) => ({ url: d.image_url, source: d.display_sitename || new URL(d.doc_url).hostname, page: d.doc_url }));
}

// AI 에게 보여 줄 그림. 화면처럼 보낸 곳 주소(referrer) 없이 열리는지도 확인된다. 메모리에만 둔다
async function asData(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const type = res.headers.get('content-type')?.split(';')[0].trim();
    if (!res.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES) return null;
    return `data:${type};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}

async function openable(candidates, limit) {
  const found = [];
  for (const candidate of candidates) {
    if (found.length === limit) break;
    const data = await asData(candidate.url);
    if (data) found.push({ ...candidate, data });
  }
  return found;
}

// 맞는 것이 없으면 null
async function pick(config, place, part, candidates, rules) {
  if (!candidates.length) return null;
  const { result } = await ask({
    ...config,
    name: 'photo',
    schema: SCHEMA,
    system: [
      '제주 관광 안내 화면에 가로로 꽉 채워 보여 줄 사진을 고르는 편집자야.',
      ...rules,
      '맞는 것이 하나도 없으면 번호는 0. 이유는 한 문장.',
    ].join('\n'),
    user: [
      { type: 'input_text', text: `장소: ${place.이름}\n읽는 문장: ${part.text}\n원하는 사진 장면: ${part.사진}` },
      ...candidates.flatMap((c, i) => [
        { type: 'input_text', text: `${i + 1}번${c.title ? ` (${c.title})` : ''}` },
        { type: 'input_image', image_url: c.data, detail: 'low' },
      ]),
    ],
  });
  const chosen = candidates[result.번호 - 1];
  if (!chosen) return null;
  const { data, ...photo } = chosen;
  return { ...photo, reason: result.이유 };
}

async function pickVisit(config, place) {
  const candidates = await openable(await visitCandidates(place), 12);
  const picks = [];
  for (const [i, part] of place.대본.entries()) {
    const photo = await pick(config, place, part, candidates, ['사진 장면에 맞는 것의 번호를 답해. 장면과 다른 곳이나 다른 것이 찍힌 사진은 고르지 마.']);
    console.log(`비짓제주 ${i + 1}구간 "${part.사진}": ${photo ? photo.title : '맞는 것 없음 → 대표 사진'}`);
    picks.push(photo);
  }
  return picks;
}

// 장면 문장을 그대로 넣으면 검색 결과가 거의 없을 때가 많아 짧은 낱말로 줄인다
async function keywords(config, place, scene) {
  const { result } = await ask({
    ...config,
    name: 'keywords',
    schema: object({ 검색어: list(text) }),
    system: '사진 장면을 이미지 검색어로 줄여. 장면에서 꼭 보여야 하는 것을 가리키는 명사 1~2개짜리 검색어를 2개, 구체적인 것부터. 장소 이름은 빼. 장면에 없는 말은 더하지 마.',
    user: `장소: ${place.이름}
장면: ${scene}`,
  });
  return result.검색어.slice(0, 2);
}

// "장소 이름 + 장면" → 모자라면 "장소 이름 + 줄인 낱말" → 장소 이름만
async function webCandidates(config, place, scene, used) {
  const candidates = [];
  const seen = new Set(used);
  const add = async (words, limit) => {
    const query = `${place.이름} ${words.replace(new RegExp(`${place.이름}(에서|에|의|은|는|이|가)?`, 'g'), '')}`.replace(/\s+/g, ' ').trim();
    const found = (await searchKakao(query)).filter((c) => !seen.has(c.url) && seen.add(c.url));
    const opened = await openable(found, Math.min(limit, WEB_CANDIDATES - candidates.length));
    console.log(`  검색 "${query}": ${opened.length}장`);
    candidates.push(...opened);
  };
  await add(scene, WEB_CANDIDATES);
  if (candidates.length < WEB_CANDIDATES) {
    for (const words of await keywords(config, place, scene)) await add(words, 4);
  }
  if (candidates.length < 3) await add('', WEB_CANDIDATES);
  return candidates;
}

async function pickWeb(config, place) {
  const picks = [];
  const used = new Set(); // 구간마다 다른 사진
  for (const [i, part] of place.대본.entries()) {
    const candidates = await webCandidates(config, place, part.사진, used);
    const photo = await pick(config, place, part, candidates, [
      '사진 장면에 가장 잘 맞는 실제 풍경 사진의 번호를 답해.',
      '글자나 광고가 크게 얹힌 것, 여러 장을 이어 붙인 것, 그림이나 지도, 사람 얼굴이 크게 나온 것, 다른 장소로 보이는 것은 고르지 마.',
    ]);
    console.log(`인터넷 ${i + 1}구간 "${part.사진}" (후보 ${candidates.length}장): ${photo ? `${photo.source} ${photo.page}\n    ${photo.reason}` : '맞는 것 없음 → 비짓제주 사진'}`);
    if (photo) used.add(photo.url);
    picks.push(photo);
  }
  return picks;
}

const save = async (dir, id, value) => {
  await mkdir(dir, { recursive: true });
  await writeFile(new URL(`${id}.json`, dir), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

async function main(id) {
  if (!id) throw new Stop('지점 id 를 적어 주세요. 예: npm run featured -- yongduam');
  const file = new URL(`${id}.json`, PLACES);
  if (!existsSync(file)) throw new Stop(`content/places/${id}.json 이 없습니다.`);
  const place = await readJson(file);
  if (!place.대본?.length) throw new Stop(`content/places/${id}.json 에 대본이 없습니다. npm run engine -- ${id}`);
  const config = openaiConfig(); // .env.local 도 여기서 읽는다

  const audio = await makeAudio(id, place.대본);
  const candidates = await visitCandidates(place);
  const picks = await pickVisit(config, place);
  const web = await pickWeb(config, place);
  place.대본.forEach((part, i) => {
    if (web[i]) picks[i] = web[i];
  });
  await save(DATA, id, {
    id,
    name: place.이름,
    placeId: place.visitjeju_id,
    lat: place.좌표[0],
    lng: place.좌표[1],
    parts: place.대본.map((part, i) => ({
      text: part.text,
      ...audio[i].translated,
      scene: part.사진,
      audio: { ...(typeof audio[i].previousAudio === 'object' ? audio[i].previousAudio : {}), kr: audio[i].path },
      audioHash: { ...(audio[i].previousHash ?? {}), kr: audio[i].hash },
      photo: web[i] ? web[i] : (picks[i] ?? candidates[0]),
    })),
    fallback: candidates[0],
  });
  console.log(`저장: src/data/featured/${id}.json`);
  console.log(`
다음: npm run featured:langs -- ${id}`);
}

try {
  await main(process.argv[2]);
} catch (err) {
  console.error(err instanceof Stop ? err.message : err);
  process.exitCode = 1;
}
