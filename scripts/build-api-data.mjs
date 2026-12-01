// 저장해 둔 원본(data/, git 에 없음)에서 화면이 쓰는 필드만 뽑아 public/api-data/<언어>/ 에 만든다.
// 원본을 새로 받았으면 npm run data 로 다시 만들고 결과를 커밋한다.
//
// ko/ 는 전체 값. 다른 언어 폴더에는
//   places.json, gourmet.json: 모든 장소의 { id, title } 과, 번역이 있으면 { region, introduction }.
//     title 은 공식 이름(비짓제주, TourAPI), 없으면 음역(src/names/transliterate.js). 한국어를 복사하지 않는다.
//   names.json: 한국어 이름 → 공식 이름 (코스와 설명처럼 장소 id 가 없는 곳에 쓴다)
// 화면이 ko 위에 덮어 쓰고, 파일이 없으면 ko 를 쓴다.
// 원본: data/visitjeju_<en|jp|cn|zh>.json (node scripts/fetch-visitjeju-locales.mjs)
//       data/tourapi_jeju_<en|ja|zh-CN|zh-TW>.json (node scripts/fetch-tourapi-langs.mjs, 있으면)
// 행사는 TourAPI 한국어만 있어서 ko/events.json 하나다.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { cafeNames, gourmetList } from '../src/data/gourmet.js';
import { amenityGroups, detailOnlyTags, themeGroups } from '../src/data/tagGroups.js';
import { apiFood, fromTour, inJeju, toEvent, toPlace } from '../server/placeData.js';
import { matchTourNames, officialName } from '../server/placeNames.js';
import { nameKey } from '../src/names/nameKey.js';
import { transliterate } from '../src/names/transliterate.js';

const ROOT = new URL('../', import.meta.url);
// 앱의 언어 → 비짓제주 locale
const LOCALES = { en: 'en', ja: 'jp', 'zh-CN': 'cn', 'zh-TW': 'zh' };
// 숙박(c3)은 안 쓰고, 행사(c5)와 테마 기사(c6)는 카드에 나오지 않는다
const CATEGORIES = new Set(['c1', 'c2', 'c4']);
const USED_TAGS = new Set([...themeGroups.flatMap((g) => g.tags), ...amenityGroups.flatMap((g) => g.tags), ...detailOnlyTags]);

const readJson = async (path) => JSON.parse(await readFile(new URL(path, ROOT), 'utf8'));
const asList = (data) => (Array.isArray(data) ? data : data.items);

// 카드와 카드를 눌렀을 때의 상세에 쓰는 것만
const card = ({ id, category, title, region, introduction, tags, lat, lng, photo, group, unknown }) => ({
  id,
  category,
  title,
  region: region ?? [],
  introduction: introduction ?? '',
  tags: (tags ?? []).filter((tag) => USED_TAGS.has(tag)),
  lat: lat ?? null,
  lng: lng ?? null,
  photo: photo ?? null,
  ...(group && { group }),
  ...(unknown && { unknown }),
});

// 그 언어의 원본. 없으면 null
async function translations(locale) {
  try {
    return new Map(asList(await readJson(`data/visitjeju_${locale}.json`)).map((item) => [item.contentsid, toPlace(item)]));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}
const visit = asList(await readJson('data/visitjeju_kr.json'));
const tour = asList(await readJson('data/tourapi_jeju_ko.json'));
const festivals = asList(await readJson('data/tourapi_jeju_festivals_ko.json'));

const places = visit
  .map(toPlace)
  .filter((p) => CATEGORIES.has(p.category) && (p.lat === null || p.lng === null || inJeju(p.lat, p.lng)));

// 직접 받은 식당·카페 목록 + 사진 있는 API 식당·카페. 저장 데이터에 없는 곳은 이름만.
const byId = new Map([
  ...visit.map((item) => [item.contentsid, toPlace(item)]),
  ...tour.map((item) => [`tour:${item.contentid}`, fromTour(item)]),
]);
const listed = gourmetList.map(([name, id]) => ({
  ...(byId.get(id) ?? { id: `name:${name}`, title: name, unknown: true }),
  group: cafeNames.has(name) ? 'cafe' : 'restaurant',
}));
const gourmet = [...listed, ...apiFood(visit, tour, listed)];
const events = festivals.map(toEvent);

async function write(lang, files) {
  const dir = new URL(`public/api-data/${lang}/`, ROOT);
  await mkdir(dir, { recursive: true });
  const sizes = [];
  for (const [name, list] of Object.entries(files)) {
    const text = JSON.stringify(list);
    await writeFile(new URL(`${name}.json`, dir), text);
    sizes.push(`${name} ${Array.isArray(list) ? list.length : Object.keys(list).length}개 ${Math.round(Buffer.byteLength(text) / 1024)}KB`);
  }
  console.log(`${lang}: ${sizes.join(', ')}`);
}

// 예전에 만든 파일이 남지 않게 비우고 다시 만든다
await rm(new URL('public/api-data/', ROOT), { recursive: true, force: true });

const koPlaces = places.map(card);
const koGourmet = gourmet.map(card);
await write('ko', { places: koPlaces, gourmet: koGourmet, events });

async function tourNames(lang, list) {
  try {
    return matchTourNames(list, asList(await readJson(`data/tourapi_jeju_${lang}.json`)));
  } catch (err) {
    if (err.code === 'ENOENT') return new Map();
    throw err;
  }
}

for (const [lang, locale] of Object.entries(LOCALES)) {
  const found = (await translations(locale)) ?? new Map();
  const everything = [...new Map([...koPlaces, ...koGourmet].map((item) => [item.id, item])).values()];
  const fromTourApi = await tourNames(lang, everything);
  const official = new Map(); // 장소 id → 공식 이름
  for (const item of everything) {
    const name = officialName(found.get(item.id)?.title, item.title) ?? fromTourApi.get(item.id);
    if (name) official.set(item.id, name);
  }

  const localized = (list) =>
    list.map((item) => {
      const other = found.get(item.id);
      const entry = { id: item.id, title: official.get(item.id) ?? transliterate(item.title, lang) };
      // 지역과 소개글은 번역이 있을 때만
      if (other && officialName(other.title, item.title)) {
        if (other.region.length) entry.region = other.region;
        if (other.introduction && other.introduction !== item.introduction) entry.introduction = other.introduction;
      }
      return entry;
    });
  const names = {};
  for (const item of everything) if (official.has(item.id)) names[nameKey(item.title)] ??= official.get(item.id);

  await write(lang, { places: localized(koPlaces), gourmet: localized(koGourmet), names });
  console.log(`    공식 이름 ${official.size}/${everything.length} (그중 TourAPI ${[...official.keys()].filter((id) => !officialName(found.get(id)?.title, '')).length}), 나머지는 음역`);
}
