// 메모로 대본을 만들어 content/places/<id>.json 에 저장한다.
// 실행: npm run engine -- yongduam
// 입력: engine/memos/<id>.md, engine/prompts/script.txt, engine/examples/*.json
// 키: .env.local 의 OPENAI_API_KEY. 모델은 OPENAI_MODEL (비우면 아래 기본값)
// 덮어쓰기 전의 파일과 AI 응답은 engine/raw/ 에 남긴다 (git 제외)
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { report } from './check.mjs';
import { memoForScript } from './memoFormat.mjs';
import { ask, list, object, openaiConfig, Stop, text } from './openai.mjs';
import { PLACES, ROOT, readJson, writePlace } from './place.mjs';

const ENGINE = new URL('engine/', ROOT);

// 화면은 항목 이름이 정해져 있지 않아 목록으로 받아서 바꾼다
const part = object({ text, 사진: text });
const SCHEMA = object({ 대본: list(part), 화면: list(object({ 항목: text, 값: text })), 확인필요: list(text) });

// 메모에서 설명 주석, 제목, 빈 항목을 빼고 남는 것이 있는지
const hasContent = (memo) =>
  memo.split('\n').some((line) => {
    const rest = line.replace(/^\s*(#.*|[-*])/, '').trim();
    return rest && !/^\[.*\]$/.test(rest);
  });

async function readMemo(id) {
  const url = new URL(`memos/${id}.md`, ENGINE);
  if (!existsSync(url)) throw new Stop(`engine/memos/${id}.md 가 없습니다. engine/memos/_template.md 를 복사해서 채우세요.`);
  const { memo, checked, unchecked } = memoForScript(await readFile(url, 'utf8'));
  if (!hasContent(memo)) throw new Stop(`engine/memos/${id}.md 에 내용이 없습니다.`);
  if (checked + unchecked) console.log(`현장 디테일 후보: 체크한 ${checked}개만 씁니다 (체크 안 한 ${unchecked}개는 뺌).`);
  return memo;
}

// 만들 곳 자신의 정답 샘플은 빼야 베끼지 않는다
async function readExamples(id) {
  const dir = new URL('examples/', ENGINE);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json') && f !== `${id}.json`).sort();
  return Promise.all(
    files.map(async (file) => {
      const { 이름, 대본, 화면, 확인필요 } = await readJson(new URL(file, dir));
      const screen = Object.entries(화면).map(([항목, 값]) => ({ 항목, 값 }));
      return `### 예시: ${이름}\n${JSON.stringify({ 대본, 화면: screen, 확인필요 }, null, 2)}`;
    }),
  );
}

async function main(id) {
  if (!id) throw new Stop('지점 id 를 적어 주세요. 예: npm run engine -- yongduam');

  const { key, model } = openaiConfig();

  const file = new URL(`${id}.json`, PLACES);
  if (!existsSync(file)) {
    throw new Stop(`content/places/${id}.json 이 없습니다. id, 이름, 묶음, 좌표를 먼저 적고 content/groups.json 에도 넣으세요.`);
  }
  const before = await readFile(file, 'utf8');
  const place = JSON.parse(before);
  const memo = await readMemo(id);
  const system = await readFile(new URL('prompts/script.txt', ENGINE), 'utf8');
  const user = [
    '아래 예시는 말투와 구성만 따라 해. 예시에 있는 사실은 가져오지 마.',
    '메모에서 불확실하거나 확인이 필요한 것은 "확인필요"에 짧게 적어. "화면"에는 메모에 있는 바뀌는 정보와 주의사항만 넣어.',
    '"화면"과 "확인필요"는 지금 파일의 항목까지 합쳐서 전체 목록을 다시 만들어. 같은 뜻은 하나로 합치고, 다른 항목은 빠뜨리지 마.',
    ...(await readExamples(id)),
    `### 만들 지점: ${place.이름}`,
    memo,
    `### 지금 파일의 화면과 확인필요\n${JSON.stringify({ 화면: place.화면 ?? {}, 확인필요: place.확인필요 ?? [] }, null, 2)}`,
  ].join('\n\n');

  console.log(`${place.이름}: ${model} 로 대본을 만드는 중...`);
  const { data, result } = await ask({ key, model, system, user, name: 'narration', schema: SCHEMA });

  const raw = new URL('raw/', ENGINE);
  await mkdir(raw, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  await writeFile(new URL(`${id}-${stamp}.before.json`, raw), before, 'utf8');
  await writeFile(new URL(`${id}-${stamp}.response.json`, raw), JSON.stringify(data, null, 2), 'utf8');

  // id, 이름, 묶음, 좌표, visitjeju_id 는 그대로. 화면과 확인필요는 AI 가 기존 항목까지 합쳐 다시 만든 것으로 바꾼다
  const next = {
    ...place,
    대본: result.대본,
    화면: Object.fromEntries(result.화면.map(({ 항목, 값 }) => [항목, 값])),
    확인필요: [...new Set(result.확인필요)],
  };
  await writePlace(next);
  console.log(`저장: content/places/${id}.json (이전 파일은 engine/raw/ 에)`);
  // 합치면서 사라진 이름을 보여 준다. 합친 것인지 빠뜨린 것인지 눈으로 확인한다
  const gone = [
    ...Object.entries(place.화면 ?? {}).filter(([key]) => !(key in next.화면)).map(([key, value]) => `화면 ${key}: ${value}`),
    ...(place.확인필요 ?? []).filter((item) => !next.확인필요.includes(item)).map((item) => `확인필요: ${item}`),
  ];
  if (gone.length) console.log(['합치거나 바꾼 기존 항목 (빠진 것이 없는지 확인)', ...gone.map((line) => `  - ${line}`)].join('\n'));
  if (report(next)) {
    console.log(`
다음: npm run featured -- ${id}
      (문장을 고치려면 content/places/${id}.json 을 고친 뒤 npm run engine:check -- ${id})`);
  } else {
    process.exitCode = 1;
    console.log(`
다음: content/places/${id}.json 에서 위 항목을 고친 뒤 npm run engine:check -- ${id}`);
  }
}

try {
  await main(process.argv[2]);
} catch (err) {
  if (!(err instanceof Stop)) throw err;
  console.error(err.message);
  process.exitCode = 1;
}
