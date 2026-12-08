// 장소 하나 { name(한국어), lat, lng, photo, placeId?, reason? } 를 만들고 찾는 곳
import { useEffect, useState } from 'react';
import { loadGourmet, loadPlaces, loadTrends } from './data/loadPlaces.js';
import { narrations } from './data/narrations.js';
import { findFeatured } from './features/featured/featuredData.js';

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
