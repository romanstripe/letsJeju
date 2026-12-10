// 대본 검사
// 실행: npm run engine:check              → content/places/ 전부 (대본이 없는 곳은 이름만 알려준다)
//       npm run engine:check -- yongduam  → 한 곳
import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PLACES, readJson } from './place.mjs';

const CHARS_PER_SECOND = 4.5;
// 약 60초. 도착할 때 끝나야 하므로 너무 짧아도, 길어도 안 된다
const MIN_SECONDS = 50;
const MAX_SECONDS = 65;
const MAX_SENTENCES = 2;
const COUNT = 5; // 마지막 구간은 도착 인사 (입구에서 할 것이 있으면 한 문장 더)
const MIDDLE_DOT = /[·・･ㆍ‧∙•]/;
const BRACKETS = /[()（）[\]［］]/;

const MAX_LOOK = 2; // 대본 전체의 "보세요"
const DIRECTION = /[동서남북]쪽/;

// 같은 뜻의 항목 찾기. 뜻을 다 알 수는 없어서, 아래 이름 묶음과 낱말 비교로 잡는다
const SCREEN_SYNONYMS = [
  ['운영', '운영시간', '이용시간', '영업시간', '개방', '개방시간'],
  ['입장료', '관람료', '이용료', '입장요금'],
  ['주차', '주차장', '주차요금', '주차정보'],
  ['휴무', '휴무일', '쉬는날'],
  ['주의', '주의사항', '안전', '안전주의'],
  ['올레', '올레길', '올레코스'],
  ['예약', '예약방법'],
];
const FILLERS = new Set(['정확한', '확인', '필요', '여부', '현장', '및']);
const screenName = (key) => {
  const name = key.replace(/\s/g, '');
  return SCREEN_SYNONYMS.find((group) => group.includes(name))?.[0] ?? name;
};
const words = (item) =>
  new Set(
    String(item)
      .split(/[^\p{L}\p{N}]+/u)
      .map((word) => (word.length > 1 ? word.replace(/(의|은|는|을|를|과|와)$/, '') : word))
      .filter((word) => word && !FILLERS.has(word)),
  );
// 낱말이 같거나, 두 낱말 이상인 쪽이 다른 쪽에 모두 들어 있으면 같은 뜻으로 본다
const sameMeaning = (a, b) => {
  const [small, large] = [words(a), words(b)].sort((x, y) => x.size - y.size);
  return small.size > 0 && (small.size > 1 || large.size === 1) && [...small].every((word) => large.has(word));
};

export function duplicates(place) {
  const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b]));
  return [
    ...pairs(Object.keys(place.화면 ?? {}))
      .filter(([a, b]) => screenName(a) === screenName(b))
      .map(([a, b]) => `화면 중복: ${a} / ${b}`),
    ...pairs(place.확인필요 ?? [])
      .filter(([a, b]) => sameMeaning(a, b))
      .map(([a, b]) => `확인필요 중복: ${a} / ${b}`),
  ];
}

// 읽는 글자만 센다 (공백과 문장부호 제외)
const spoken = (text) => String(text).replace(/[^\p{L}\p{N}]/gu, '').length;
export const totalSeconds = (place) => (place.대본 ?? []).reduce((sum, part) => sum + spoken(part.text), 0) / CHARS_PER_SECOND;

// "1.3km" 의 점은 문장 끝이 아니다
const sentences = (text) => String(text).split(/[.!?…。！？]+(?=\s|["'”’]|$)/).filter((s) => spoken(s) > 0).length;

const isEmpty = (value) =>
  value == null ||
  (typeof value === 'string' && !value.trim()) ||
  (typeof value === 'object' && !Object.keys(value).length);

// 문제를 글자 목록으로 돌려준다. 비어 있으면 통과
export function checkPlace(place) {
  const problems = [];
  for (const field of ['id', '이름', '묶음', '좌표', '대본', '화면']) {
    if (isEmpty(place[field])) problems.push(`빈 필드: ${field}`);
  }

  const texts = [];
  const parts = place.대본 ?? [];
  if (parts.length && parts.length !== COUNT) problems.push(`대본 구간 ${parts.length}개 (${COUNT}개여야 함)`);
  parts.forEach((part, i) => {
    const where = `대본 ${i + 1}`;
    for (const field of ['text', '사진']) {
      if (isEmpty(part[field])) problems.push(`빈 필드: ${where} ${field}`);
      texts.push([`${where} ${field}`, part[field] ?? '']);
    }
    const n = sentences(part.text ?? '');
    if (n > MAX_SENTENCES) problems.push(`${where}: ${n}문장 (${MAX_SENTENCES}문장까지)`);
  });
  if (parts.length === COUNT) {
    const last = String(parts[COUNT - 1].text ?? '');
    if (!last.split(/[.!?。！？]/)[0].includes(place.이름)) problems.push(`대본 ${COUNT}: 첫 문장은 지점 이름을 넣은 도착 인사여야 함`);
  }
  for (const [key, value] of Object.entries(place.화면 ?? {})) {
    if (isEmpty(value)) problems.push(`빈 필드: 화면 ${key}`);
    texts.push([`화면 ${key}`, `${key} ${value}`]);
  }

  for (const [where, text] of texts) {
    if (MIDDLE_DOT.test(text)) problems.push(`${where}: 가운뎃점 사용`);
    // 괄호는 읽는 대본에서만 본다
    if (!where.startsWith('화면') && BRACKETS.test(text)) problems.push(`${where}: 괄호 또는 [ ] 빈자리`);
  }

  const looks = parts.reduce((sum, part) => sum + (String(part.text).match(/보세요/g)?.length ?? 0), 0);
  if (looks > MAX_LOOK) problems.push(`"보세요" ${looks}번 (${MAX_LOOK}번까지)`);
  for (const [where, text] of texts) {
    if (!where.startsWith('화면') && DIRECTION.test(text)) problems.push(`${where}: 동서남북 사용`);
  }
  problems.push(...duplicates(place));

  const seconds = totalSeconds(place);
  if (parts.length && (seconds < MIN_SECONDS || seconds > MAX_SECONDS)) {
    problems.push(`전체 약 ${seconds.toFixed(1)}초 (${MIN_SECONDS}~${MAX_SECONDS}초)`);
  }
  return problems;
}

export function report(place) {
  const problems = checkPlace(place);
  const head = `${place.id} (약 ${totalSeconds(place).toFixed(1)}초)`;
  console.log(problems.length ? `✗ ${head}\n${problems.map((p) => `  - ${p}`).join('\n')}` : `✓ ${head}`);
  return problems.length === 0;
}

async function main(ids) {
  const all = !ids.length;
  const targets = all ? (await readdir(PLACES)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : ids;
  const noScript = [];
  let failed = 0;
  for (const id of targets) {
    let place;
    try {
      place = await readJson(new URL(`${id}.json`, PLACES));
    } catch (err) {
      console.log(`✗ ${id}: 읽지 못함 (${err.code === 'ENOENT' ? '파일 없음' : err.message})`);
      failed += 1;
      continue;
    }
    if (all && !place.대본?.length) noScript.push(id);
    else if (!report(place)) failed += 1;
  }
  if (noScript.length) console.log(`대본 없음 ${noScript.length}곳: ${noScript.join(', ')}`);
  if (failed) process.exitCode = 1;
  // 한 곳만 검사해서 통과했으면 다음 할 일을 알려 준다
  else if (ids.length === 1) console.log(`
다음: npm run featured -- ${ids[0]}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
