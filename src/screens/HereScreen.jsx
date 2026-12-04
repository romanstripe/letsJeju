import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import BrowseMap from '../components/BrowseMap.jsx';
import Icon from '../components/Icon.jsx';
import NarrationCard from '../components/NarrationCard.jsx';
import Thumb from '../components/Thumb.jsx';
import { NARRATION_RADIUS_M, NEARBY_MAP_LEVEL } from '../app/config.js';
import { loadPlaces } from '../data/loadPlaces.js';
import { narrations } from '../data/narrations.js';
import { placeKind } from '../data/placeKind.js';
import { driveText, minutesText } from '../driveTime.js';
import { useDriveRoute } from '../driveRoute.js';
import { setVirtualLocation, useCurrentLocation } from '../location.js';
import { useNames } from '../names/NamesProvider.jsx';
import { Narration } from '../narrationPlayer.jsx';
import { MyCourse } from '../myCourse.js';
import { useDragSort } from '../useDragSort.js';

const noop = () => {};

// 두 좌표 사이의 대략적인 거리(m). 제주 안에서만 쓰므로 평면으로 어림한다.
const meters = (a, b) => Math.hypot((a.lat - b.lat) * 111_000, (a.lng - b.lng) * 93_000);

// 반경 안에서 가장 가까운 설명 장소. 없으면 undefined
const nearby = (point) =>
  narrations
    .filter((place) => meters(point, place) <= NARRATION_RADIUS_M)
    .sort((a, b) => meters(point, a) - meters(point, b))[0];

// 담은 곳에 해당하는 설명: 이름이 같거나 300m 안. 없으면 undefined.
// 식당과 카페는 설명 장소 옆에 있어도 그 설명이 아니므로 이름이 같을 때만.
const isFood = (name) => ['restaurant', 'cafe'].includes(placeKind(name));
const koOf = (stop) => stop.koName ?? stop.name; // 번역된 이름이면 한국어 이름으로 본다
const narrationFor = (stop) =>
  narrations.find(
    (place) => place.name === koOf(stop) || (!isFood(koOf(stop)) && stop.lat && meters(stop, place) <= 300),
  );

// 실제 GPS 는 아직 없다. 지도를 누르면 그곳을 현재 위치로 보고, 근처에 설명 장소가 있으면 자동으로 튼다.
// 지도 핀이나 목록에서 장소를 누르면 바로 그곳에 도착한 것으로 본다.
export default function HereScreen({ t, theme }) {
  const h = t.here;
  const m = t.myCourse;
  const here = useCurrentLocation();
  const { stops, name: courseName, remove, move } = useContext(MyCourse);
  const { id: arrivedId, play } = useContext(Narration);
  const { lang, nameOf, koLine } = useNames();
  const [editing, setEditing] = useState(false);
  const [places, setPlaces] = useState([]); // 장소 종류를 알기 위한 저장 데이터
  useEffect(() => {
    loadPlaces('ko') // 종류는 한국어 이름으로 찾는다
      .then(setPlaces)
      .catch((err) => console.error(err.message));
  }, []);
  // "식당", "일몰 / 설명 준비됨"처럼. 설명이 없는 곳은 종류만
  const about = (item) =>
    [t.kinds[placeKind(koOf(item), places)], narrationFor(item) && h.status.ready].filter(Boolean).join(' / ');

  const hasCourse = stops.length > 0;
  // 편집 중에는 장소를 꾹 눌러 끌어서 순서를 바꾼다
  const sort = useDragSort(editing && hasCourse, move, '.next-card');
  // 아직 도착한 곳이 없으면 코스에서 설명이 있는 첫 곳을 보여준다
  const first = stops.map(narrationFor).find(Boolean) ?? narrations[0];
  const place = narrations.find((item) => item.id === arrivedId) ?? first;
  const index = narrations.indexOf(place);
  // 담은 코스가 있으면 그 순서대로, 없으면 설명이 있는 곳을 지금 장소 다음부터
  const list = hasCourse ? stops : [...narrations.slice(index + 1), ...narrations.slice(0, index)];
  // 담은 코스는 현재 위치에서 1번, 그다음은 이전 장소에서 다음 장소까지의 구간 시간.
  // 길찾기를 경유지로 한 번에 불러 순서대로 잇는다. 못 불러오면 직선 어림, 선도 직선
  const located = useMemo(() => stops.filter((stop) => stop.lat && stop.lng), [stops]);
  const routePoints = useMemo(() => (located.length ? [here, ...located] : []), [here, located]);
  const legs = useDriveRoute(routePoints);
  const legTime = (item) => {
    if (!hasCourse) return driveText(h.minutes, here, item); // 코스가 없으면 현재 위치에서
    const at = located.indexOf(item);
    if (at < 0) return null;
    return legs ? minutesText(h.minutes, legs[at].minutes) : driveText(h.minutes, at ? located[at - 1] : here, item);
  };
  const routeLines = useMemo(() => legs?.map((leg) => leg.path).filter((line) => line.length > 1), [legs]);
  const ownCount = stops.filter((stop) => !stop.fromCourse).length;

  const pins = useMemo(() => {
    if (!stops.length) {
      return narrations.map(({ id, lat, lng, photo }, i) => ({ id, number: i + 1, lat, lng, photo, active: id === place.id }));
    }
    // 좌표가 없는 곳은 핀을 빼되 번호는 그대로
    return stops
      .map(({ id, lat, lng, photo, ...stop }, i) => ({
        id,
        number: i + 1,
        lat,
        lng,
        photo,
        active: narrationFor({ ...stop, lat, lng })?.id === place.id,
      }))
      .filter((pin) => pin.lat && pin.lng);
  }, [stops, place.id]);

  const arrive = useCallback((id) => {
    play(id);
    setVirtualLocation(narrations.find((item) => item.id === id));
  }, [play]);
  // 근처에 장소가 없으면 위치만 옮기고, 듣던 설명은 그대로 둔다
  const moveTo = useCallback((point) => {
    setVirtualLocation(point);
    const found = nearby(point);
    if (found) play(found.id);
  }, [play]);
  // 설명이 있으면 도착한 것으로 보고 틀고, 없으면 위치만 옮긴다
  const visit = useCallback(
    (stop) => {
      const found = narrationFor(stop);
      if (found) arrive(found.id);
      else setVirtualLocation(stop);
    },
    [arrive],
  );
  const pick = useCallback(
    (id) => {
      const stop = stops.find((item) => item.id === id);
      if (stop) visit(stop);
      else arrive(id);
    },
    [stops, visit, arrive],
  );

  return (
    <div className="here">
      <section className="card map-area">
        <BrowseMap
          pins={pins}
          path={hasCourse}
          routeLines={routeLines}
          me={here}
          level={NEARBY_MAP_LEVEL}
          onMapClick={moveTo}
          onPick={pick}
          onView={noop}
          theme={theme}
          errorText={t.map.mapError}
        />
      </section>

      <div className="here-side">
        <NarrationCard place={place} t={t} />
        <section className="card next-card">
          {hasCourse ? (
            <header className="my-course-head">
              <div>
                <h2 className="my-course-name" lang={courseName ? (courseName[lang] ? lang : 'ko') : undefined}>
                  {courseName ? (courseName[lang] ?? courseName.ko) : m.mine}
                </h2>
                <p className="next-status">
                  {m.count.replace('{n}', stops.length)}
                  {courseName && ownCount > 0 && ` · ${m.ownCount.replace('{n}', ownCount)}`}
                </p>
              </div>
              <button type="button" className="my-course-edit" aria-pressed={editing} onClick={() => setEditing(!editing)}>
                {editing ? m.done : m.edit}
              </button>
            </header>
          ) : (
            <h2>{h.nextTitle}</h2>
          )}
          {hasCourse && editing && <p className="next-status next-hint">{m.dragHint}</p>}
          <ul ref={sort.listRef} className={editing && hasCourse ? 'next-list is-sorting' : 'next-list'}>
            {list.map((item, i) => (
              <li key={item.id} data-id={item.id} className={sort.dragId === item.id ? 'next-item is-dragging' : 'next-item'}>
                <button
                  type="button"
                  className="next-row"
                  onPointerDown={(event) => sort.onPointerDown(event, item.id)}
                  onContextMenu={editing ? (event) => event.preventDefault() : undefined}
                  onClick={() => !sort.wasDragged() && visit(item)}
                >
                  <Thumb photo={item.photo} className="thumb-large">
                    {hasCourse && <b className="next-number">{i + 1}</b>}
                  </Thumb>
                  <span className="next-text">
                    <span className="next-name" lang={lang}>
                      {nameOf(koOf(item))}
                    </span>
                    {koLine(koOf(item)) && (
                      <span className="ko-name" lang="ko">
                        {koOf(item)}
                      </span>
                    )}
                    <span className="next-status">
                      {hasCourse && courseName && !item.fromCourse && <span className="next-own">{m.own}</span>}
                      {about(item)}
                    </span>
                  </span>
                  {!editing && legTime(item) && (
                    <span className="drive-time">
                      <Icon name="car" size={16} />
                      <span className="sr-only">{t.course.modes.car}</span>
                      {legTime(item)}
                    </span>
                  )}
                </button>
                {hasCourse && editing && (
                  <span className="next-tools">
                    <button type="button" aria-label={m.remove} onClick={() => remove(item.id)}>
                      <Icon name="close" size={18} />
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
