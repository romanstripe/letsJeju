// "지금 여기" 목록에 쓰는 장소 종류. 저장 데이터의 분류와 태그를 먼저 보고, 없으면 이름의 낱말로 본다.
// 돌려주는 값은 src/i18n 의 kinds 아래 키. 알 수 없으면 null.
import { cafeNames, gourmetList } from './gourmet.js';
import { sunSpot } from './sunTimes.js';
import { themeGroups } from './tagGroups.js';

const key = (name) => name.toLowerCase().replace(/\(.*?\)|\s/g, '');
const cafes = new Set([...cafeNames].map(key));
const foods = new Set(gourmetList.map(([name]) => key(name)));
const CAFE_NAME = /카페|커피|베이커리|찻집|디저트|양과점/;
const tagsOf = (id) => themeGroups.find((g) => g.id === id).tags;
const NAME_KINDS = [
  ['terminal', /터미널/],
  ['falls', /폭포/],
  ['port', /포구|항$/],
  ['sea', /해변|해수욕장|해안|바다/],
  ['walk', /길|숲|비자림|계곡|출발점|코스 끝/],
  ['oreum', /오름|봉( 주변)?$/],
  ['sight', /공원|산방산/],
];

export function placeKind(name, places = []) {
  const mine = key(name);
  if (cafes.has(mine)) return 'cafe';
  if (foods.has(mine)) return CAFE_NAME.test(name) ? 'cafe' : 'restaurant';

  const place = places.find((item) => ['c1', 'c2', 'c4'].includes(item.category) && key(item.title) === mine);
  if (place?.category === 'c4') return CAFE_NAME.test(name) ? 'cafe' : 'restaurant';
  if (place) {
    const { rise, set } = sunSpot(place.tags);
    if (rise || set) return rise && set ? 'sunBoth' : rise ? 'sunrise' : 'sunset';
    const has = (id) => tagsOf(id).some((tag) => place.tags.includes(tag));
    if (has('market')) return 'market';
    if (has('oreum')) return 'oreum';
  }

  const named = NAME_KINDS.find(([, pattern]) => pattern.test(name));
  if (named) return named[0];
  if (CAFE_NAME.test(name)) return 'cafe';
  if (!place) return null;
  if (tagsOf('sea').some((tag) => place.tags.includes(tag))) return 'sea';
  return place.category === 'c2' ? 'shop' : 'sight';
}
