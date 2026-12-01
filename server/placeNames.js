// 장소의 공식 외국어 이름 고르기. scripts/build-api-data.mjs 가 쓴다.
//  1) 비짓제주 그 언어 데이터 (같은 contentsid)
//  2) TourAPI 다국어 서비스: 같은 contentid, 아니면 좌표로
// 언어별 서비스는 contentid 가 한국어와 다른 경우가 많아 좌표를 쓴다. 가까운 다른 가게와 섞이지 않게:
//   이름 괄호 안의 한글이 같으면 500m 안, 그것이 없으면 50m 안에서 같은 종류가 서로 하나뿐일 때만.

const HANGUL = /[가-힣]/;
const plain = (name = '') => name.toLowerCase().replace(/\(.*?\)|\[.*?\]|[^0-9a-z가-힣]/g, '');
const meters = (a, b) => Math.hypot((a.lat - b.lat) * 111000, (a.lng - b.lng) * 93000);
// 외국어 서비스의 분류: 82 음식, 79 쇼핑, 76 관광지, 78 문화시설, 75 레포츠
const TYPES = { c4: ['82'], c2: ['79'], c1: ['76', '78', '75'] };

// 쓸 수 있는 공식 이름만 (비었거나 한글이 남아 있으면 없는 것으로 본다)
export function officialName(title, koTitle) {
  const name = String(title ?? '')
    .replace(/\s*[(（][^()（）]*[가-힣][^()（）]*[)）]\s*/g, ' ') // "Name (한글이름)" 의 괄호
    .replace(/\s+/g, ' ')
    .trim();
  return name && name !== koTitle && !HANGUL.test(name) ? name : null;
}

export function matchTourNames(places, tourItems) {
  const found = new Map(); // 한국어 장소 id → 외국어 이름
  const foreign = tourItems
    .map((item) => ({
      id: String(item.contentid),
      type: String(item.contenttypeid),
      title: item.title ?? '',
      korean: plain(item.title?.match(/[(（]([^()（）]*[가-힣][^()（）]*)[)）]/)?.[1]),
      lat: Number(item.mapy) || null,
      lng: Number(item.mapx) || null,
    }))
    .filter((item) => item.lat && item.lng);
  const byId = new Map(foreign.map((item) => [item.id, item]));
  const located = places.filter((p) => p.lat && p.lng);
  const compatible = (place, item) => TYPES[place.category]?.includes(item.type);
  const take = (place, item) => {
    const name = officialName(item.title, place.title);
    if (name) found.set(place.id, name);
  };

  for (const place of located) {
    const same = byId.get(place.id.replace(/^tour:/, ''));
    if (same && meters(place, same) < 500) {
      take(place, same);
      continue;
    }
    const named = foreign.find((item) => item.korean && item.korean === plain(place.title) && meters(place, item) < 500);
    if (named) {
      take(place, named);
      continue;
    }
    const near = foreign.filter((item) => compatible(place, item) && meters(place, item) <= 50);
    if (near.length !== 1 || near[0].korean) continue;
    const rivals = located.filter((other) => compatible(other, near[0]) && meters(other, near[0]) <= 50);
    if (rivals.length === 1) take(place, near[0]);
  }
  return found;
}
