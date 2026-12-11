// 둘러보기의 카드 목록. 첫 화면(BrowseScreen)과 지도 화면(BrowseMapScreen)이 함께 쓴다.
import { useEffect, useMemo, useState } from 'react';
import { NOT_ACTIVITY } from './data/browseButtons.js';
import { formatPeriod, rangeEnd, todayInKorea, useCurrentEvents } from './data/events.js';
import { loadGourmet, loadPlaces, loadTrends } from './data/loadPlaces.js';
import { isMarketDay, marketDays, marketDaysText } from './data/marketDays.js';
import { olleSections } from './data/olleNearby.js';
import { olleWaypoints } from './data/olleWaypoints.js';
import { seasonal } from './data/seasonal.js';
import { sunSpot } from './data/sunTimes.js';
import { driveText } from './driveTime.js';
import { useNames } from './names/NamesProvider.jsx';
import { nameKey } from './names/nameKey.js';
import { certGroups, themeGroups } from './data/tagGroups.js';

export const NOW_COUNT = 16; // "요즘 제주" 카드 수
const TREND_COUNT = 12;
// 행사(c5)는 날짜가 없어 끝난 것이 섞이므로 뺀다. 테마여행(c6)은 장소가 아니라 기사라서 뺀다.
const CATEGORIES = new Set(['c1', 'c2', 'c4']);
// 카드 해시태그는 인증, 누구와 가는지를 먼저, 최대 3개
const HASHTAG_FIRST = ['withPartner', 'withParents', 'withKids', 'withFriends', 'solo'];
const HASHTAG_GROUPS = [
  ...certGroups,
  ...[...themeGroups].sort((a, b) => Number(HASHTAG_FIRST.includes(b.id)) - Number(HASHTAG_FIRST.includes(a.id))),
];
// 직접 받은 식당·카페 목록을 쓰는 버튼
const FOOD = { foodRestaurant: 'restaurant', foodCafe: 'cafe' };
const TRENDS = ['openRun', 'limited', 'rising'];
const INDOOR_TAGS = themeGroups.find((g) => g.id === 'rainyDay').tags;

const hashtags = (place, t) =>
  HASHTAG_GROUPS.filter((g) => g.tags.some((tag) => place.tags?.includes(tag)))
    .slice(0, 3)
    .map((g) => `#${t.tags[g.id].split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')}`);

// 같은 장소가 없을 때 상세 패널에 보여줄 최소 정보. 사진과 소개글 대신 주소를 보여준다
const fromTrend = (trend) => ({
  id: `trend:${trend.name}`,
  category: /음식점|한식|분식|양식|일식|중식|카페|술집/.test(trend.category) ? 'c4' : /쇼핑/.test(trend.category) ? 'c2' : 'c1',
  title: trend.name,
  region: [trend.region],
  introduction: trend.address,
  tags: [],
  photo: trend.photo,
});

// 해돋이, 해넘이 명소 표시: 아이콘 이름 목록(components/Icon.jsx). 태그에 둘 다 있으면 둘 다, 없으면 null
export const sunMarks = (tags) => {
  const { rise, set } = sunSpot(tags);
  const icons = [rise && 'sun', set && 'moon'].filter(Boolean);
  return icons.length ? icons : null;
};

// 요즘 뜨는 곳의 이름: 시트의 이름_en, 이름_ja, 이름_zh → 공식 이름 → 음역
function trendName(trend, lang, { nameOf, koLine, official }) {
  const fromSheet = trend.names?.[lang.slice(0, 2)];
  const placeName = trend.place && official[nameKey(trend.place.title)];
  const name = lang === 'ko' ? trend.name : fromSheet || official[nameKey(trend.name)] || placeName || nameOf(trend.name);
  return { name, nameLang: lang, koName: koLine(trend.name, name) };
}

function trendTitle(trend, lang, names) {
  if (lang === 'ko') return {};
  const { name } = trendName(trend, lang, names);
  return { title: name, koTitle: trend.name, textLang: lang };
}

function useLoaded(loader, enabled, lang) {
  const [state, setState] = useState({ list: null, failed: false });
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    loader(lang)
      .then((list) => !cancelled && setState({ list, failed: false }))
      .catch((err) => {
        console.error(err.message);
        if (!cancelled) setState({ list: null, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [loader, enabled, lang]);
  return state;
}

// 보이는 범위 안의 곳을 가까운 순으로. 기준은 현재 위치, 지도를 직접 움직였으면 지도 가운데.
// 좌표가 없는 곳은 뒤에 붙인다.
export function arrange(items, view, here) {
  const located = items.filter((i) => i.lat && i.lng);
  const rest = items.filter((i) => !(i.lat && i.lng));
  const origin = view?.moved ? view : here;
  const shrink = Math.cos((origin.lat * Math.PI) / 180);
  const distance = (i) => (i.lat - origin.lat) ** 2 + ((i.lng - origin.lng) * shrink) ** 2;
  if (!view) {
    return { list: [...located.sort((a, b) => distance(a) - distance(b)), ...rest], visible: located.length };
  }
  const inView = located
    .filter((i) => i.lat >= view.south && i.lat <= view.north && i.lng >= view.west && i.lng <= view.east)
    .sort((a, b) => distance(a) - distance(b));
  return { list: [...inView, ...rest], visible: inView.length };
}

// 오늘 이후 첫 장날
function nextMarketDate(id, today, lang) {
  const date = new Date(Date.UTC(today.slice(0, 4), today.slice(4, 6) - 1, today.slice(6, 8)));
  do date.setUTCDate(date.getUTCDate() + 1);
  while (!isMarketDay(id, date.getUTCDate()));
  return new Intl.DateTimeFormat(lang, { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(date);
}

export function useBrowseItems(button, { lang, t, here, indoor = false }) {
  const b = t.browse;
  const { nameOf, koLine, official } = useNames();
  const isFood = button in FOOD;
  const group = themeGroups.find((g) => g.id === button);
  const around = button === 'around'; // 한 장소 주변: 관광지, 쇼핑, 식당·카페를 모두
  const places = useLoaded(loadPlaces, Boolean(group) || button === 'experience' || around, lang);
  const trendList = useLoaded(loadTrends, button === 'now');
  const food = useLoaded(loadGourmet, isFood || around, lang);
  const { events, failed: eventsFailed } = useCurrentEvents(button === 'now', lang);

  const today = todayInKorea();
  const month = Number(today.slice(4, 6));
  const day = Number(today.slice(6, 8));

  // 어떤 버튼이든 카드 모양 하나로 바꾼다
  const { items, notice } = useMemo(() => {
    const placeItem = (place) =>
      place.unknown
        ? { id: place.id, name: place.title, nameLang: 'ko', meta: t.themes.noInfo }
        : {
            id: place.id,
            name: place.title,
            nameLang: place.textLang ?? 'ko',
            koName: koLine(place.koTitle, place.title),
            lat: place.lat,
            lng: place.lng,
            photo: place.photo,
            drive: driveText(b.drive, here, place),
            meta: place.region.at(-1),
            tags: hashtags(place, t),
            sun: button === 'oreum' || button === 'sea' ? sunMarks(place.tags) : null,
            open: { type: 'place', data: place },
          };

    // 요즘 제주: 마감이 가장 가까운 행사 1개, 트렌드 12곳, 제철, 남은 행사 순으로 16개까지
    if (button === 'now') {
      const end = rangeEnd('month', today);
      const monthEvents = (events ?? [])
        .filter((e) => e.start <= end && e.photo) // 사진 있는 곳만
        .sort((x, y) => x.end.localeCompare(y.end)) // 마감이 가까운 순
        .map((e) => ({
          id: `event:${e.id}`,
          name: e.title,
          nameLang: 'ko',
          lat: e.lat,
          lng: e.lng,
          photo: e.photo,
          badge: e.start <= today ? t.events.ongoing : t.events.upcoming,
          meta: formatPeriod(e, lang),
          open: { type: 'event', data: e },
        }));
      const season = (seasonal[month] ?? []).map((item) => ({
        id: `season:${item.name.ko}`,
        badge: t.events.seasonalTitle,
        name: item.name[lang] ?? item.name.ko,
        meta: item.note?.[lang] ?? item.note?.ko,
      }));
      // 트렌드 데이터가 없으면 [ ] 자리를 보여준다
      const trends = trendList.list?.length
        ? trendList.list.map((trend) => {
            const { place } = trend; // 저장 데이터에 같은 장소가 있으면 사진과 상세를 쓴다
            return {
              id: `trend:${trend.name}`,
              badge: trend.rising ? t.home.trends.rising.badge : b.talked,
              ...trendName(trend, lang, { nameOf, koLine, official }),
              meta: trend.reason || trend.region, // 시트의 '이유'가 있으면 그 한 줄
              lat: trend.lat,
              lng: trend.lng,
              photo: trend.photo ?? place?.photo,
              open: {
                type: 'place',
                data: {
                  ...(place ?? fromTrend(trend)),
                  ...trendTitle(trend, lang, { nameOf, koLine, official }),
                  ...(trend.photo && { photo: trend.photo }),
                },
              },
            };
          })
        : TRENDS.map((id) => {
            const trend = t.home.trends[id];
            return { id, badge: trend.badge, name: trend.name, meta: trend.where };
          });
      let message = null;
      if (eventsFailed) message = t.events.loadError;
      else if (events === null) message = t.events.loading;
      // 행사가 없으면 따로 알리지 않고 제철과 장소만 보여준다
      // 행사와 제철로 16개가 안 되면 13위 아래 장소로 채운다
      const top = trends.slice(0, TREND_COUNT);
      const more = trends.slice(TREND_COUNT);
      const ordered = monthEvents.length
        ? [monthEvents[0], ...top, ...season, ...monthEvents.slice(1), ...more]
        : [...season, ...top, ...more];
      return { items: ordered, notice: message };
    }

    if (button === 'olle') {
      return {
        items: olleSections(here).map((section) => ({
          id: section.id,
          name: b.olleName.replace('{n}', section.number).replace('{title}', section.title.split(' - ').map(nameOf).join(' - ')),
          koName: koLine(section.title, section.title.split(' - ').map(nameOf).join(' - ')),
          meta: (section.startOnly ? b.olleMetaStart : b.olleMeta)
            .replace('{d}', (section.distance / 1000).toFixed(1))
            .replace('{km}', section.km)
            .replace('{hours}', section.hours),
          wrap: true,
          badge: section.startOnly ? b.olleStart : section.official ? null : b.olleWalk,
          photo: section.photo,
          lat: section.lat,
          lng: section.lng,
          line: section.line,
          via: olleWaypoints[section.number],
          approx: section.startOnly,
          open: { type: 'olle' },
        })),
        notice: null,
      };
    }

    if (button === 'around') {
      if (places.failed || food.failed) return { items: [], notice: t.map.loadError };
      if (!places.list || !food.list) return { items: [], notice: t.map.loading };
      const seen = new Set();
      const all = [...places.list.filter((p) => CATEGORIES.has(p.category)), ...food.list].filter(
        (p) => p.photo && !seen.has(p.id) && seen.add(p.id),
      );
      return { items: all.map(placeItem), notice: all.length === 0 ? t.themes.empty : null };
    }

    const source = button in FOOD ? food : places;
    if (source.failed) return { items: [], notice: t.map.loadError };
    if (!source.list) return { items: [], notice: t.map.loading };
    const tags = themeGroups.find((g) => g.id === button)?.tags;
    // 체험하기는 실내 관광지, 액티비티는 그 밖의 놀거리
    const isIndoor = (p) => INDOOR_TAGS.some((tag) => p.tags.includes(tag));
    const matched = (
      button === 'experience'
        ? source.list.filter((p) => p.category === 'c1' && isIndoor(p))
        : tags
        ? source.list.filter((p) => CATEGORIES.has(p.category) && tags.some((tag) => p.tags.includes(tag)))
        : source.list.filter((p) => p.group === FOOD[button])
    )
      .filter((p) => p.photo) // 사진 있는 곳만
      .filter((p) => button !== 'market' || p.category === 'c2') // 시장 안의 식당은 뺀다
      .filter((p) => !['activity', 'experience'].includes(button) || (!NOT_ACTIVITY.has(p.id) && !/휴관|폐업/.test(p.koTitle ?? p.title)))
      .filter((p) => button !== 'activity' || !isIndoor(p))
      .filter((p) => !indoor || INDOOR_TAGS.some((tag) => p.tags.includes(tag)));
    const sorted = [...matched].sort((x, y) => x.title.localeCompare(y.title, 'ko'));
    // 시장 탭: 5일장은 장날을 적고, 오늘 서는 곳에 표시를 붙인다
    const marketItem = (place) => {
      const item = placeItem(place);
      if (!marketDays[place.id]) return item;
      return {
        ...item,
        meta: `${item.meta}, ${b.marketDays.replace('{days}', marketDaysText(place.id))}`,
        tags: [], // 장날이 잘리지 않게
        badge: isMarketDay(place.id, day) ? b.marketToday : null,
        // 첫 화면 카드에 쓰는 한 줄
        sub: isMarketDay(place.id, day)
          ? b.marketToday
          : b.marketNext.replace('{date}', nextMarketDate(place.id, today, lang)),
        wrap: true,
      };
    };
    return {
      items: sorted.map(button === 'market' ? marketItem : placeItem),
      notice: sorted.length === 0 ? t.themes.empty : null,
    };
  }, [nameOf, koLine, official, button, indoor, here, places, food, trendList, events, eventsFailed, today, month, day, lang, t, b]);

  return { items, notice, day };
}
