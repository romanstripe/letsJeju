import { DRIVE_ROAD_FACTOR, DRIVE_SPEED_KMH } from './app/config.js';

// 차로 걸리는 시간(분) 어림. 직선 거리 기준이라 실제 길과는 다를 수 있다.
// 나중에 카카오 길찾기로 바꿀 때는 이 함수만 바꾼다. 좌표가 없으면 null.
export function driveMinutes(from, to) {
  if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) return null;
  const meters = Math.hypot((from.lat - to.lat) * 111_000, (from.lng - to.lng) * 93_000);
  const minutes = ((meters * DRIVE_ROAD_FACTOR) / 1000 / DRIVE_SPEED_KMH) * 60;
  return Math.max(1, Math.round(minutes));
}

// "{n}분" 같은 글에 넣는다. 시간을 모르면 null (화면에서 숨김)
export function driveText(template, from, to) {
  const minutes = driveMinutes(from, to);
  return minutes === null ? null : template.replace('{n}', minutes);
}

// 길찾기로 구한 분을 글로. 0분(같은 곳)이나 모르면 null
export function minutesText(template, minutes) {
  return minutes > 0 ? template.replace('{n}', minutes) : null;
}
