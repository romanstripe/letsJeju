import { useSyncExternalStore } from 'react';
import { DEV_LOCATION, VIRTUAL_ARRIVAL } from './app/config.js';

// 현재 위치를 얻는 곳은 여기 하나.
// 지금은 "가상 도착"으로 정한 위치(지금 여기에서 장소·지도를 누른 곳)를 쓰고,
// 아직 누른 적이 없으면 개발용 가짜 위치(DEV_LOCATION)를 돌려준다.
// 실제 GPS 를 붙일 때: config.js 의 VIRTUAL_ARRIVAL 을 false 로 하고,
// 이 파일에서 navigator.geolocation.watchPosition 값으로 current 를 갱신한다.
let current = DEV_LOCATION;
const listeners = new Set();

// 가상 도착: 눌러서 만든 위치를 현재 위치로 삼는다. VIRTUAL_ARRIVAL 이 꺼져 있으면 아무 일도 하지 않는다.
export function setVirtualLocation(point) {
  if (!VIRTUAL_ARRIVAL || !point?.lat || !point?.lng) return;
  if (point.lat === current.lat && point.lng === current.lng) return;
  current = { lat: point.lat, lng: point.lng };
  listeners.forEach((fn) => fn());
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function useCurrentLocation() {
  return useSyncExternalStore(subscribe, () => current);
}
