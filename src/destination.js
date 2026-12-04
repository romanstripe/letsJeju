// 목적지 { name(한국어), lat, lng, photo, placeId?, reason? } 와 목적지 카드의 세 단계
import { useEffect, useState } from 'react';
import { FEATURED_NEAR_M } from './app/config.js';
import { loadGourmet, loadPlaces, loadTrends } from './data/loadPlaces.js';
import { narrations } from './data/narrations.js';
import { driveMinutes } from './driveTime.js';
import { featured, findFeatured } from './features/featured/featuredData.js';

export const meters = (a, b) => Math.hypot((a.lat - b.lat) * 111_000, (a.lng - b.lng) * 93_000);

const squash = (name) => String(name).replace(/\s/g, '').toLowerCase();
export const sameName = (a, b) => squash(a) === squash(b);
export const nameMatches = (name, query) => squash(name ?? '').includes(squash(query));

export const koTitle = (place) => place.koTitle ?? place.title;

export const fromPlace = (place) => ({ name: koTitle(place), lat: place.lat, lng: place.lng, photo: place.photo, placeId: place.id });

export const fromTrend = (trend) => ({
  name: trend.name,
  lat: trend.lat,
  lng: trend.lng,
  photo: trend.photo ?? trend.place?.photo ?? null,
  placeId: trend.place?.id,
  reason: trend.reason || undefined,
});

export function destinationFromName(name) {
  const found = findFeatured({ name }) ?? narrations.find((place) => sameName(place.name, name));
  return found
    ? { name: found.name, lat: found.lat, lng: found.lng, photo: found.photo ?? null, placeId: found.placeId }
    : { name, lat: null, lng: null, photo: null };
}

// 불러오는 중이면 null, 불러오지 못하면(오프라인, 시트 없음) 빈 목록
function useList(load, key) {
  const [list, setList] = useState(null);
  useEffect(() => {
    let cancelled = false;
    load()
      .then((items) => !cancelled && setList(items))
      .catch((err) => {
        console.error(err.message);
        if (!cancelled) setList([]);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);
  return list;
}

// 관광지, 쇼핑, 식당·카페 (화면 언어)
export const useSpots = (lang) =>
  useList(
    () =>
      Promise.all([loadPlaces(lang), loadGourmet(lang)]).then((lists) =>
        // 같은 이름이 같은 지역에 두 번 올라온 것도 있다
        [...new Map(lists.flat().map((p) => [`${p.title}|${p.region.join(' ')}`, p])).values()].filter(
          (p) => ['c1', 'c2', 'c4'].includes(p.category) && p.lat && p.lng,
        ),
      ),
    lang,
  );

export const useTrendList = () => useList(loadTrends, 'trends');

// 번호가 같거나, 이름이 같고 가까운(500m) 곳
export const findSpot = (spots, destination) =>
  spots?.find((p) => p.id === destination.placeId) ??
  spots?.find((p) => sameName(koTitle(p), destination.name) && (!destination.lat || meters(p, destination) <= 500));

const isVisitJeju = (place) => /^(CONT|CNTS)_/.test(place.id);
// 공항과 터미널은 비짓제주에 있어도 구경하러 가는 목적지로 보지 않는다
const isTransit = (name) => /(공항|터미널)$/.test(squash(name));

// 목적지 카드 단계. 1 피처드가 있음, 2 비짓제주에만 있음, 3 둘 다 아님. 장소를 불러오는 중이면 null
export function destinationTier(destination, spots) {
  if (findFeatured(destination)) return 1;
  if (isTransit(destination.name)) return 3;
  if (!spots) return null;
  const spot = findSpot(spots, destination);
  return spot && isVisitJeju(spot) ? 2 : 3;
}

// 점 p 에서 선분 a-b 까지 가장 가까운 점
function closestOn(p, a, b) {
  const [ax, ay] = [a.lng * 93_000, a.lat * 111_000];
  const [dx, dy] = [b.lng * 93_000 - ax, b.lat * 111_000 - ay];
  const length = dx * dx + dy * dy;
  const t = length ? Math.min(1, Math.max(0, ((p.lng * 93_000 - ax) * dx + (p.lat * 111_000 - ay) * dy) / length)) : 0;
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

// 가는 길(path: [[lat, lng], ...])이나 목적지에서 FEATURED_NEAR_M 안의 피처드 장소 중 가장 가까운 한 곳.
// minutes 는 길의 가장 가까운 지점(또는 목적지)에서 차로 걸리는 시간 어림. 없으면 undefined
export function nearestFeatured(destination, path) {
  if (!destination.lat) return undefined;
  const route = (path ?? []).map(([lat, lng]) => ({ lat, lng }));
  return featured
    .map((place) => {
      const anchors = [destination, ...route.slice(1).map((point, i) => closestOn(place, route[i], point))];
      const from = anchors.reduce((best, point) => (meters(point, place) < meters(best, place) ? point : best));
      return { ...place, distance: meters(from, place), minutes: driveMinutes(from, place) };
    })
    .filter((place) => place.distance <= FEATURED_NEAR_M)
    .sort((a, b) => a.distance - b.distance)[0];
}
