import { useSyncExternalStore } from 'react';
import { DEV_LOCATION, REAL_GPS, VIRTUAL_ARRIVAL, VIRTUAL_SNAP_M } from './app/config.js';
import { featured } from './features/featured/featuredData.js';

// 현재 위치를 얻는 곳은 여기 하나.
// 처음에는 개발용 가짜 위치(DEV_LOCATION, 제주공항)이고, 두 가지로 바뀐다 (config.js):
// REAL_GPS 실제 GPS 값, VIRTUAL_ARRIVAL 지도를 눌러 정한 가상 위치(테스트용).
let current = DEV_LOCATION;
const listeners = new Set();

function move(point) {
  if (point.lat === current.lat && point.lng === current.lng) return;
  current = { lat: point.lat, lng: point.lng };
  listeners.forEach((fn) => fn());
}

const meters = (a, b) => Math.hypot((a.lat - b.lat) * 111_000, (a.lng - b.lng) * 93_000);

// 지도를 눌러 만든 위치를 현재 위치로 삼는다.
// 누른 곳이 이야기가 있는 곳 근처(VIRTUAL_SNAP_M)면 그곳으로 간 것으로 친다 (핀 둘레를 넉넉하게)
export const canMoveLocation = VIRTUAL_ARRIVAL;
export function setVirtualLocation(point) {
  if (!VIRTUAL_ARRIVAL || !point?.lat || !point?.lng) return;
  const near = featured
    .filter((place) => meters(point, place) <= VIRTUAL_SNAP_M)
    .sort((a, b) => meters(point, a) - meters(point, b))[0];
  move(near ?? point);
}

if (REAL_GPS && typeof navigator !== 'undefined' && navigator.geolocation) {
  navigator.geolocation.watchPosition(
    ({ coords }) => move({ lat: coords.latitude, lng: coords.longitude }),
    (err) => console.warn(`현재 위치를 읽지 못했습니다: ${err.message}`),
    { enableHighAccuracy: true, maximumAge: 5000 },
  );
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function useCurrentLocation() {
  return useSyncExternalStore(subscribe, () => current);
}
