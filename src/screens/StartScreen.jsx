// 처음 화면 (design/navi 0): 목적지를 입력하거나 말하고, 바로 가기나 이번 주 뜨는 곳을 누른다.
// 시안 위쪽의 시계, 번역, 언어는 왼쪽 메뉴에 있다.
import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Thumb from '../components/Thumb.jsx';
import { DEV_LOCATION } from '../app/config.js';
import { destinationFromName, fromPlace, fromTrend, koTitle, nameMatches, sameName, useSpots, useTrendList } from '../destination.js';
import taxiMessages from '../i18n/taxi.js';
import { findFeatured } from '../features/featured/featuredData.js';
import { useNames } from '../names/NamesProvider.jsx';
import { fromSearch, searchPlaces, usePlaceSearch } from '../placeSearch.js';
import { listen } from '../speech.js';

const HOT_COUNT = 5;
const RESULT_COUNT = 4;
const OTHER_COUNT = 3; // 카카오에서 찾은 곳
// 바로 가기. 시안의 "숙소로"는 승객의 숙소를 알 수 없어 넣지 않았다
const SHORTCUTS = [
  { name: '제주공항', labelKey: 'airport', ...DEV_LOCATION, photo: null },
  destinationFromName('용두암'),
  destinationFromName('성산일출봉'),
  { name: '동문시장', lat: 33.5127942, lng: 126.5285229, photo: null, placeId: 'CNTS_000000000012175' },
];

export default function StartScreen({ lang, onChoose }) {
  const s = taxiMessages[lang].start;
  const { nameOf, koLine } = useNames();
  const spots = useSpots(lang) ?? [];
  const trends = useTrendList() ?? [];
  const [query, setQuery] = useState('');
  const [hearing, setHearing] = useState(false);
  const recognition = useRef(null);
  useEffect(() => () => recognition.current?.abort(), []);

  function speakDestination() {
    if (hearing) return recognition.current.stop();
    recognition.current = listen(lang, {
      onText: setQuery,
      onEnd: (text) => {
        setHearing(false);
        if (text) setQuery(text.replace(/[.。]$/, ''));
      },
    });
    setHearing(Boolean(recognition.current));
  }

  // 시트에 이유가 있는 곳이면 목적지 카드에도 보여준다
  const choose = (destination) => {
    const trend = trends.find((item) => item.name === destination.name);
    onChoose(trend?.reason ? { ...destination, reason: trend.reason } : destination);
  };

  const typed = query.trim();
  const results = typed
    ? spots
        .filter((p) => nameMatches(p.title, typed) || nameMatches(p.koTitle, typed))
        // 이름이 짧은 것(딱 그곳)부터
        .sort((a, b) => a.title.length - b.title.length)
        .slice(0, RESULT_COUNT)
    : [];
  // 비짓제주에 같은 이름이 있는 곳은 빼고, 공항·호텔·주소 같은 곳
  const others = usePlaceSearch(typed)
    .filter((item) => !results.some((p) => sameName(koTitle(p), item.name)))
    .slice(0, OTHER_COUNT);

  // 입력하고 엔터: 이름이 똑같은 곳(피처드, 바로 가기, 비짓제주)이 먼저, 없으면 카카오 검색의 첫 곳
  async function submit() {
    if (!typed) return;
    const own = findFeatured({ name: typed });
    if (own) return choose(destinationFromName(own.name));
    const shortcut = SHORTCUTS.find((item) => sameName(item.name, typed));
    if (shortcut) return choose(shortcut);
    const exact = spots.find((p) => sameName(p.title, typed) || sameName(koTitle(p), typed));
    if (exact) return choose(fromPlace(exact));
    const found = await searchPlaces(typed).catch((err) => console.error(err.message));
    if (found?.[0]) choose(fromSearch(found[0]));
    else if (results[0]) choose(fromPlace(results[0]));
  }

  const hot = Array.from({ length: HOT_COUNT }, (_, i) => trends[i] ?? null);

  return (
    <div className="start">
      <h1>{s.title}</h1>
      <div className="start-search">
        <form
          className="search-box"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Icon name="browse" />
          <input type="search" value={query} placeholder={s.search} aria-label={s.search} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" aria-label={s.mic} aria-pressed={hearing} onClick={speakDestination}>
            <Icon name="mic" />
          </button>
        </form>
        {typed && (
          <ul className="search-results">
            {results.map((place) => (
              <li key={place.id}>
                <button type="button" onClick={() => choose(fromPlace(place))}>
                  <Thumb photo={place.photo} className="thumb-small" />
                  <b lang={place.textLang}>{place.title}</b>
                  <span>{place.region.join(' ')}</span>
                </button>
              </li>
            ))}
            {others.map((item) => (
              <li key={`${item.name}|${item.address}`}>
                <button type="button" onClick={() => choose(fromSearch(item))}>
                  <Thumb className="thumb-small" />
                  <b lang="ko">{item.name}</b>
                  <span lang="ko">{item.address}</span>
                </button>
              </li>
            ))}
            {!results.length && !others.length && <li className="search-none">{s.noResult}</li>}
          </ul>
        )}
      </div>
      <div className="shortcuts">
        {SHORTCUTS.map((item) => (
          <button key={item.name} type="button" onClick={() => choose(item)}>
            {item.labelKey ? s[item.labelKey] : nameOf(item.name)}
          </button>
        ))}
      </div>

      <header className="hot-head">
        <h2>{s.hot}</h2>
        <p>{s.hotHint}</p>
      </header>
      <ol className="hot-list">
        {hot.map((trend, i) => {
          const name = trend && (trend.names?.[lang.slice(0, 2)] || nameOf(trend.name));
          return (
            <li key={trend?.name ?? i}>
              <button type="button" disabled={!trend} onClick={() => choose(fromTrend(trend))}>
                <Thumb photo={trend && (trend.photo ?? trend.place?.photo)} className="hot-photo">
                  <b>{i + 1}</b>
                </Thumb>
                <span className="hot-name" lang={lang}>
                  {trend ? name : s.hotEmpty}
                </span>
                {trend && koLine(trend.name, name) && (
                  <span className="ko-name" lang="ko">
                    {trend.name}
                  </span>
                )}
                <span className="hot-reason" lang={trend ? 'ko' : lang}>
                  {trend ? trend.reason || trend.region : s.hotReason}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
