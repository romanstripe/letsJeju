// 저장해 둔 원본(data/, git 에 없음)에서 화면이 쓰는 필드만 뽑아 public/api-data/<언어>/ 에 만든다.
// 원본을 새로 받았으면 npm run data 로 다시 만들고 결과를 커밋한다.
//
// ko/ 는 전체 값. 다른 언어 폴더에는 번역이 있는 장소의 { id, title, region, introduction } 만 담고
// (한국어를 복사하지 않는다), 화면이 ko 위에 덮어 쓴다. 파일이 없으면 화면은 ko 를 그대로 쓴다.
// 언어별 원본: data/visitjeju_<en|jp|cn|zh>.json (node scripts/fetch-visitjeju-locales.mjs)
// 행사는 TourAPI 한국어만 있어서 ko/events.json 하나다.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { cafeNames, gourmetList } from '../src/data/gourmet.js';
import { amenityGroups, detailOnlyTags, themeGroups } from '../src/data/tagGroups.js';
import { apiFood, fromTour, inJeju, toEvent, toPlace } from '../server/placeData.js';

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
    sizes.push(`${name} ${list.length}개 ${Math.round(Buffer.byteLength(text) / 1024)}KB`);
  }
  console.log(`${lang}: ${sizes.join(', ')}`);
}

// 예전에 만든 파일이 남지 않게 비우고 다시 만든다
await rm(new URL('public/api-data/', ROOT), { recursive: true, force: true });

const koPlaces = places.map(card);
const koGourmet = gourmet.map(card);
await write('ko', { places: koPlaces, gourmet: koGourmet, events });

for (const [lang, locale] of Object.entries(LOCALES)) {
  const found = await translations(locale);
  if (!found) {
    console.log(`${lang}: data/visitjeju_${locale}.json 이 없어 만들지 않음 (화면은 한국어)`);
    continue;
  }
  // 이름이 비었거나 한국어 그대로면 번역이 없는 것으로 본다
  const translated = (list) =>
    list.flatMap((item) => {
      const other = found.get(item.id);
      if (!other?.title || other.title === item.title) return [];
      const introduction = other.introduction === item.introduction ? '' : other.introduction;
      return [{ id: item.id, title: other.title, region: other.region, introduction }];
    });
  await write(lang, { places: translated(koPlaces), gourmet: translated(koGourmet) });
}
