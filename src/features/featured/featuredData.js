// 피처드 화면 데이터 (src/data/featured/<id>.json). 어떤 장소가 있는지는 src/data/featuredPlaces.js
import { featuredPlaces } from '../../data/featuredPlaces.js';
import { sameName } from '../../placeName.js';

const pages = import.meta.glob('../../data/featured/*.json', { eager: true, import: 'default' });

// 목록에 있고 데이터 파일도 있는 곳만: { id, name, placeId, lat, lng, page }
export const featured = featuredPlaces
  .map((id) => pages[`../../data/featured/${id}.json`])
  .filter(Boolean)
  .map((page) => ({ id: page.id, name: page.name, placeId: page.placeId, lat: page.lat, lng: page.lng, page }));

export const featuredPage = (id) => featured.find((place) => place.id === id)?.page;

const audioLocale = { ko: 'kr', en: 'en', ja: 'jp', 'zh-CN': 'cn', 'zh-TW': 'zh' };
export const featuredAudio = (part, lang) => {
  if (typeof part.audio === 'string') return part.audio; // 이전 데이터
  return part.audio?.[audioLocale[lang]] ?? part.audio?.kr ?? '';
};

// 구간의 자막: 그 언어 번역(scripts/translate-featured.mjs)이 있으면 그것, 없으면 한국어 대본
export const featuredText = (part, lang) => {
  const text = part.texts?.[audioLocale[lang]];
  return text ? { text, lang } : { text: part.text, lang: 'ko' };
};

// 목적지(또는 이름)에 해당하는 피처드 장소. 없으면 undefined
export const findFeatured = ({ name, placeId }) =>
  featured.find((place) => (placeId && place.placeId === placeId) || sameName(place.name, name));

// 구간의 사진. broken(열리지 않은 주소)은 건너뛴다
export function featuredPhoto(page, index, broken) {
  const photo = page.parts[index].photo;
  return [photo, page.fallback].find((p) => p && !broken?.has(p.url)) ?? page.fallback;
}
