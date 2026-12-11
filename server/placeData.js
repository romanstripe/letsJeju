// 원본 데이터를 앱에서 쓰는 모양으로 바꾸는 함수. scripts/build-api-data.mjs 가 쓴다.
// 좌표가 제주(추자도 포함) 밖이면 뺀다. 좌표가 없는 항목은 lat, lng 를 null 로 보낸다.
export const inJeju = (lat, lng) => lat > 33 && lat < 34.1 && lng > 126 && lng < 127.1;

export function toPlace(item) {
  return {
    id: item.contentsid,
    category: item.contentscd?.value,
    title: item.title,
    region: [item.region1cd?.label, item.region2cd?.label].filter(Boolean),
    introduction: item.introduction ?? '',
    // 전각 쉼표(，)로 이어 붙인 태그도 있다
    tags: String(item.alltag ?? '').split(/[,，]/).map((t) => t.trim()).filter(Boolean),
    lat: Number(item.latitude) || null,
    lng: Number(item.longitude) || null,
    // 원본(가로 1280). 썸네일(가로 480)은 큰 사진 자리에서 흐리다.
    // 썸네일이 없는 항목은 전처럼 사진 없음으로 둔다 (원본만 있는 55건을 넣으면 목록이 달라진다)
    photo: item.repPhoto?.photoid?.thumbnailpath ? (item.repPhoto.photoid.imgpath ?? item.repPhoto.photoid.thumbnailpath) : null,
  };
}

// TourAPI 항목을 같은 모양으로. 태그와 소개글은 없다.
export function fromTour(item) {
  const [city, town] = String(item.addr1 ?? '').replace('제주특별자치도 ', '').split(' ');
  return {
    id: `tour:${item.contentid}`,
    category: 'c4',
    title: item.title,
    region: [city, /[읍면]$/.test(town) ? town : null].filter(Boolean),
    introduction: '',
    tags: [],
    lat: Number(item.mapy) || null,
    lng: Number(item.mapx) || null,
    photo: item.firstimage2 || item.firstimage || null,
    fromTourApi: true, // 사진 출처 표시용
  };
}

// 직접 받은 목록 밖의 API 식당·카페 판단. TourAPI 는 분류 코드(FD05 = 카페·찻집),
// 비짓제주는 분류가 없어서 이름과 태그의 낱말로 추정한다.
const CAFE_NAME = /카페|커피|베이커리|디저트|찻집|티룸|빵집|제과|다방|로스터|cafe|coffee/i;
const CAFE_TAG = /카페|커피전문|베이커리|찻집|티룸/;
export const isCafe = (place) => CAFE_NAME.test(place.title) || place.tags.some((tag) => CAFE_TAG.test(tag));

// 같은 가게인지: 이름(띄어쓰기·지점 표시 제외)이 서로를 포함하고 300m 안
const plainName = (name) => name.toLowerCase().replace(/\(.*?\)|[^0-9a-z가-힣]|제주|서귀포|본점|점$/g, '');
const isSame = (a, b) => {
  const [x, y] = [plainName(a.title), plainName(b.title)];
  if (!x || !y || !(x.includes(y) || y.includes(x))) return false;
  if (!a.lat || !b.lat) return x === y;
  return Math.hypot((a.lat - b.lat) * 111000, (a.lng - b.lng) * 93000) < 300;
};

// 사진 있는 API 식당·카페. 이미 목록에 있는 곳은 뺀다. 비짓제주를 먼저, 그다음 TourAPI.
export function apiFood(visit, tour, listed) {
  const tourGroup = new Map(
    tour.filter((item) => item.contenttypeid === '39').map((item) => [`tour:${item.contentid}`, item.lclsSystm2 === 'FD05' ? 'cafe' : 'restaurant']),
  );
  const fromVisit = visit
    .filter((item) => item.contentscd?.value === 'c4')
    .map((item) => {
      const place = toPlace(item);
      return { ...place, group: isCafe(place) ? 'cafe' : 'restaurant' };
    });
  const fromTourFood = tour
    .filter((item) => tourGroup.has(`tour:${item.contentid}`))
    .map((item) => ({ ...fromTour(item), group: tourGroup.get(`tour:${item.contentid}`) }));

  const kept = listed.filter((place) => place.photo);
  const added = [];
  for (const place of [...fromVisit, ...fromTourFood]) {
    if (!place.photo || (place.lat !== null && !inJeju(place.lat, place.lng))) continue;
    if (kept.some((other) => other.id === place.id || isSame(other, place))) continue;
    kept.push(place);
    added.push(place);
  }
  return added;
}

export const toEvent = (item) => ({
  id: item.contentid,
  title: item.title,
  start: item.eventstartdate,
  end: item.eventenddate,
  address: [item.addr1, item.addr2].filter(Boolean).join(' '),
  tel: item.tel ?? '',
  photo: item.firstimage || null,
  lat: Number(item.mapy) || null,
  lng: Number(item.mapx) || null,
});
