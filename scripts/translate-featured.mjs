// 피처드 이야기(src/data/featured/<id>.json)의 한국어 대본을 다른 언어로 옮기고 음성을 만든다.
// 실행: npm run featured:langs            (전부)
//       npm run featured:langs -- yongduam (하나만)
// 결과: 각 구간의 texts(자막), audio, audioHash 에 en, jp, cn, zh 가 더해지고
//       public/audio/featured/<id>/<언어><구간>.mp3 가 생긴다. 커밋한다.
// 한국어 대본이 바뀐 구간만 다시 번역하고, 번역이 바뀐 음성만 다시 만든다.
// 번역은 OpenAI (Google 번역은 장소 이름과 말투가 자주 틀렸다). 대본에 나오는 장소의 공식 이름
// (public/api-data/<언어>/names.json)을 함께 넘겨 화면의 이름과 같게 한다.
// 키: .env.local 의 OPENAI_API_KEY, GOOGLE_TTS_KEY
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { ask, list, object, openaiConfig, Stop, text } from '../engine/openai.mjs';
import { ROOT, readJson } from '../engine/place.mjs';
import { featuredPlaces } from '../src/data/featuredPlaces.js';
import { SPEAKING_RATE, synthesize, VOICES } from './tts.mjs';

const AUDIO = new URL('public/audio/featured/', ROOT);
const DATA = new URL('src/data/featured/', ROOT);
// 음성 파일 이름의 언어 코드 → 화면 언어 코드(api-data 폴더 이름), 번역할 말
const TARGETS = {
  en: { lang: 'en', label: 'English' },
  jp: { lang: 'ja', label: '日本語 (です・ます調)' },
  cn: { lang: 'zh-CN', label: '简体中文 (中国大陆用语)' },
  zh: { lang: 'zh-TW', label: '繁體中文 (台灣用語)' },
};
const MIN_NAME = 3; // 이보다 짧은 이름은 다른 낱말 속에서 잘못 걸린다

const sha = (value) => createHash('sha1').update(value).digest('hex').slice(0, 8);

// 대본에 나오는 장소의 공식 이름: { 한국어 이름: 그 언어 이름 }
async function glossary(page, lang) {
  const file = new URL(`public/api-data/${lang}/names.json`, ROOT);
  if (!existsSync(file)) return {};
  const script = page.parts.map((part) => part.text).join(' ').replace(/\s/g, '');
  return Object.fromEntries(
    Object.entries(await readJson(file))
      .filter(([ko]) => ko.length >= MIN_NAME && script.includes(ko))
      // 괄호 속 읽는 법이나 다른 이름은 소리로 두 번 읽히니 뺀다
      .map(([ko, name]) => [ko, name.replace(/\s*[(（][^)）]*[)）]/g, '').trim()]),
  );
}

// 한 장소의 구간을 한꺼번에 옮긴다 (앞뒤 구간의 이름과 말투가 같아지게)
async function translate(config, page, label, names) {
  const { result } = await ask({
    ...config,
    name: 'narration',
    schema: object({ 구간: list(text) }),
    system: [
      `제주 택시 승객에게 들려주는 관광 안내 나레이션을 ${label}로 옮기는 번역가야.`,
      '음성으로 읽고 자막으로도 보여 준다. 그 언어 사람이 듣기에 자연스럽고 다정한 말투로, 문장은 짧게.',
      '원문에 없는 사실을 더하거나 빼지 마. 구간 수와 순서는 그대로, 구간마다 문장 수도 원문과 같게.',
      '장소 이름은 아래 "공식 이름"에 있으면 반드시 그대로 써. 없는 고유명사는 그 언어에서 통하는 표기로, 한 이야기 안에서는 같은 표기로.',
      '숫자는 아라비아 숫자로. 괄호, 따옴표 속 원어 병기, 기호는 넣지 마 (소리 내어 읽는다).',
    ].join('\n'),
    user: [`장소: ${page.name}`, `공식 이름: ${JSON.stringify(names)}`, '', ...page.parts.map((part, i) => `${i + 1}구간: ${part.text}`)].join('\n'),
  });
  if (result.구간.length !== page.parts.length) throw new Stop(`${page.name} ${label}: 번역된 구간 수가 다릅니다.`);
  return result.구간.map((line) => line.replace(/^\d+구간:\s*/, '').trim());
}

async function build(id, config, ttsKey) {
  const file = new URL(`${id}.json`, DATA);
  const page = await readJson(file);
  const dir = new URL(`${id}/`, AUDIO);
  await mkdir(dir, { recursive: true });

  for (const [locale, { lang, label }] of Object.entries(TARGETS)) {
    // 한국어 대본이나 공식 이름이 바뀌었거나 아직 번역이 없으면 그 장소를 통째로 다시 옮긴다
    const names = await glossary(page, lang);
    const source = (part) => sha(`${part.text}|${JSON.stringify(names)}`);
    if (page.parts.some((part) => !part.texts?.[locale] || part.textsHash?.[locale] !== source(part))) {
      const translated = await translate(config, page, label, names);
      page.parts.forEach((part, i) => {
        part.texts = { ...part.texts, [locale]: translated[i] };
        part.textsHash = { ...part.textsHash, [locale]: source(part) };
      });
      console.log(`${id} ${locale}: 번역`);
    }
    for (const [i, part] of page.parts.entries()) {
      const name = `${locale}${i + 1}.mp3`;
      const hash = sha(`${VOICES[locale].name}|${SPEAKING_RATE}|${part.texts[locale]}`);
      if (!existsSync(new URL(name, dir)) || part.audioHash?.[locale] !== hash) {
        await writeFile(new URL(name, dir), await synthesize(ttsKey, part.texts[locale], locale));
        console.log(`음성 만듦: public/audio/featured/${id}/${name}`);
      }
      part.audio = { ...part.audio, [locale]: `/audio/featured/${id}/${name}` };
      part.audioHash = { ...part.audioHash, [locale]: hash };
    }
  }
  await writeFile(file, `${JSON.stringify(page, null, 2)}\n`, 'utf8');
  console.log(`저장: src/data/featured/${id}.json`);
}

async function main(only) {
  const config = openaiConfig(); // .env.local 도 여기서 읽는다
  const ttsKey = process.env.GOOGLE_TTS_KEY;
  if (!ttsKey) throw new Stop('.env.local 에 GOOGLE_TTS_KEY 가 없습니다.');
  const ids = only ? [only] : (await readdir(DATA)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  for (const id of ids) {
    if (!existsSync(new URL(`${id}.json`, DATA))) throw new Stop(`src/data/featured/${id}.json 이 없습니다.`);
    await build(id, config, ttsKey);
  }
  // 아직 앱에 내보내지 않은 곳이 있으면 마지막 할 일을 알려 준다
  const hidden = ids.filter((id) => !featuredPlaces.includes(id));
  if (hidden.length) {
    console.log(`
다음: src/data/featuredPlaces.js 의 목록에 ${hidden.map((id) => `'${id}'`).join(', ')} 를 추가한 뒤`);
    console.log(`      npm run dev 를 띄우고 /featured/${hidden[0]} 에서 확인하고 커밋`);
  } else if (only) {
    console.log(`
다음: npm run dev 를 띄우고 /featured/${only} 에서 확인하고 커밋 (featuredPlaces.js 목록에는 이미 있음)`);
  }
}

try {
  await main(process.argv[2]);
} catch (err) {
  console.error(err instanceof Stop ? err.message : err);
  process.exitCode = 1;
}
