// 장소 상세에 함께 보여주는 것: 태그 칩과 해돋이, 해넘이 시각.
// 상세 패널(PlacePanel)과 "이런 곳이에요"(ArrivalScreen)가 같이 쓴다.
import { todayInKorea } from './data/events.js';
import { sunClock, sunMinutes, sunSpot } from './data/sunTimes.js';
import { certGroups, durationGroups, featureGroups, inGroup } from './data/tagGroups.js';

// alltag 는 tagGroups 를 거쳐서만 보여준다.
// 칩으로 보여주는 것은 향토음식 인증, 소요시간, 반려동물 동반, 바다 전망뿐이다.
// 테마와 편의시설(화장실, 주차장, 무장애 등)은 칩으로 보여주지 않는다.
const CHIP_GROUPS = [...certGroups, ...durationGroups, ...featureGroups];

export function visibleTags(place, t) {
  const tags = place?.tags ?? [];
  return CHIP_GROUPS.filter((group) => inGroup(group, tags)).map((group) => t.tags[group.id]);
}

// 해돋이, 해넘이 명소면 오늘 그곳의 시각 한 줄. 아니면 null
export function sunLine(place, t) {
  const { rise, set } = sunSpot(place?.tags);
  if (!place?.lat || !place?.lng || !(rise || set)) return null;
  const today = todayInKorea();
  const times = sunMinutes(today, place.lat, place.lng);
  const line = rise && set ? t.browse.sunBoth : rise ? t.browse.sunrise : t.browse.sunset;
  const clock = (minutes) => sunClock(today, minutes, document.documentElement.lang);
  return line.replace('{rise}', clock(times.rise)).replace('{set}', clock(times.set));
}
