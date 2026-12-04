// 피처드 화면 데이터 (src/data/featured/<id>.json). 어떤 장소가 있는지는 src/data/featuredPlaces.js
import { featuredPlaces } from '../data/featuredPlaces.js';

const pages = import.meta.glob('../data/featured/*.json', { eager: true, import: 'default' });
// PHOTO_SOURCE=web 이 아니면 인터넷 사진 주소는 빌드에도 들어가지 않는다
const webPhotos = __PHOTO_SOURCE__ === 'web' ? import.meta.glob('../data/featured-web/*.json', { eager: true, import: 'default' }) : {};

const pageOf = (id) => pages[`../data/featured/${id}.json`];

// 목록에 있고 데이터 파일도 있는 곳만: { ...장소, page }
export const featured = featuredPlaces.map((place) => ({ ...place, page: pageOf(place.id) })).filter((place) => place.page);

export const featuredPage = (id) => featured.find((place) => place.id === id)?.page;

const squash = (name) => String(name).replace(/\s/g, '');
// 목적지(또는 이름)에 해당하는 피처드 장소. 없으면 undefined
export const findFeatured = ({ name, placeId }) =>
  featured.find((place) => (placeId && place.placeId === placeId) || squash(place.name) === squash(name));

// 구간의 사진. broken(열리지 않은 주소)은 건너뛴다
export function featuredPhoto(page, index, broken) {
  const { scene, photo } = page.parts[index];
  const web = webPhotos[`../data/featured-web/${page.id}.json`]?.[scene];
  return [web, photo, page.fallback].find((p) => p && !broken?.has(p.url)) ?? page.fallback;
}
