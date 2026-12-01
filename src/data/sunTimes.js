// 일출·일몰 시각 계산 (미국 NOAA 의 근사식). 평지 기준이라 산이나 건물에 가리는 것은 반영하지 않는다.
const RAD = Math.PI / 180;

// today: 'YYYYMMDD'. 돌려주는 값은 그날 UTC 0시부터의 분 { rise, set }
export function sunMinutes(today, lat, lng) {
  const year = Number(today.slice(0, 4));
  const dayOfYear = (Date.UTC(year, today.slice(4, 6) - 1, today.slice(6, 8)) - Date.UTC(year, 0, 0)) / 86_400_000;
  const g = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const equation =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const declination =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const hourAngle =
    Math.acos(Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(declination)) - Math.tan(lat * RAD) * Math.tan(declination)) /
    RAD;
  return { rise: 720 - 4 * (lng + hourAngle) - equation, set: 720 - 4 * (lng - hourAngle) - equation };
}

// "오후 5:25" 처럼 5분 단위로, 한국 시간
export function sunClock(today, minutes, lang) {
  const rounded = Math.round(minutes / 5) * 5;
  const date = new Date(Date.UTC(today.slice(0, 4), today.slice(4, 6) - 1, today.slice(6, 8)) + rounded * 60_000);
  return new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }).format(date);
}

// 태그로 보는 해돋이(rise), 해넘이(set) 명소
export const sunSpot = (tags = []) => ({
  rise: tags.includes('일출'),
  set: tags.some((tag) => tag === '일몰' || tag === '일몰명소'),
});
