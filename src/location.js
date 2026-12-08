import { useSyncExternalStore } from 'react';
import { DEV_LOCATION, REAL_GPS, VIRTUAL_ARRIVAL } from './app/config.js';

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

// 지도를 눌러 만든 위치를 현재 위치로 삼는다
export const canMoveLocation = VIRTUAL_ARRIVAL;
export function setVirtualLocation(point) {
  if (!VIRTUAL_ARRIVAL || !point?.lat || !point?.lng) return;
  move(point);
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
