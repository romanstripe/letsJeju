// 나의 코스: 왼쪽 반은 지도, 오른쪽 반은 오늘의 코스.
// 장소를 누르면 더 알아보기에서 그 장소의 "이런 곳이에요"를 본다. 지도나 핀을 누르면 그곳이 가상 위치.
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import BrowseMap from '../components/BrowseMap.jsx';
import Icon from '../components/Icon.jsx';
import Thumb from '../components/Thumb.jsx';
import { NEARBY_MAP_LEVEL } from '../app/config.js';
import { loadPlaces } from '../data/loadPlaces.js';
import { placeKind } from '../data/placeKind.js';
import { findSpot, useSpots } from '../destination.js';
import { driveText, minutesText } from '../driveTime.js';
import { useDriveRoute } from '../driveRoute.js';
import { featuredPhoto, findFeatured } from '../features/featured/featuredData.js';
import taxiMessages from '../i18n/taxi.js';
import { setVirtualLocation, useCurrentLocation } from '../location.js';
import { MyCourse } from '../myCourse.js';
import { useNames } from '../names/NamesProvider.jsx';
import { useDragSort } from '../useDragSort.js';

const noop = () => {};
const koOf = (stop) => stop.koName ?? stop.name; // 번역된 이름이면 한국어 이름으로 본다

export default function MyCourseScreen({ t, theme, onOpen, onSearch }) {
  const m = t.myCourse;
  const here = useCurrentLocation();
  const { stops, name: courseName, remove, move } = useContext(MyCourse);
  const { lang, nameOf, koLine } = useNames();
  const [editing, setEditing] = useState(false);
  const [places, setPlaces] = useState([]); // 장소 종류를 알기 위한 저장 데이터
  useEffect(() => {
    loadPlaces('ko') // 종류는 한국어 이름으로 찾는다
      .then(setPlaces)
      .catch((err) => console.error(err.message));
  }, []);

  const spots = useSpots(lang);
  // 사진 없이 담긴 곳(바로 가기 등)은 피처드나 비짓제주 사진으로
  const photoOf = useCallback(
    (stop) => {
      if (stop.photo) return stop.photo;
      const target = { name: koOf(stop), placeId: stop.id, lat: stop.lat, lng: stop.lng };
      const own = findFeatured(target);
      return own ? featuredPhoto(own.page, 0).url : findSpot(spots, target)?.photo;
    },
    [spots],
  );

  const hasCourse = stops.length > 0;
  // 편집 중에는 장소를 꾹 눌러 끌어서 순서를 바꾼다
  const sort = useDragSort(editing && hasCourse, move, '.next-card');

  // 현재 위치에서 1번, 그다음은 이전 장소에서 다음 장소까지의 구간 시간.
  // 길찾기를 경유지로 한 번에 불러 순서대로 잇는다. 못 불러오면 직선 어림, 선도 직선
  const located = useMemo(() => stops.filter((stop) => stop.lat && stop.lng), [stops]);
  const routePoints = useMemo(() => (located.length ? [here, ...located] : []), [here, located]);
  const legs = useDriveRoute(routePoints);
  const legTime = (item) => {
    const at = located.indexOf(item);
    if (at < 0) return null;
    return legs ? minutesText(t.course.minute, legs[at].minutes) : driveText(t.course.minute, at ? located[at - 1] : here, item);
  };
  const routeLines = useMemo(() => legs?.map((leg) => leg.path).filter((line) => line.length > 1), [legs]);

  // 좌표가 없는 곳은 핀을 빼되 번호는 그대로
  const pins = useMemo(
    () =>
      stops
        .map((stop, i) => ({ id: stop.id, number: i + 1, lat: stop.lat, lng: stop.lng, photo: photoOf(stop) }))
        .filter((pin) => pin.lat && pin.lng),
    [stops, photoOf],
  );
  const pick = useCallback(
    (id) => {
      const stop = stops.find((item) => item.id === id);
      if (stop) setVirtualLocation(stop);
    },
    [stops],
  );

  const open = (stop) => onOpen({ name: koOf(stop), lat: stop.lat, lng: stop.lng, photo: photoOf(stop), placeId: stop.id });

  return (
    <div className="course-today">
      <section className="card map-area">
        <BrowseMap
          pins={pins}
          path={hasCourse}
          routeLines={routeLines}
          me={here}
          level={NEARBY_MAP_LEVEL}
          onMapClick={setVirtualLocation}
          onPick={pick}
          onView={noop}
          theme={theme}
          errorText={t.map.mapError}
        />
      </section>

      <section className="card next-card">
        <header className="my-course-head">
          <div className="my-course-title">
            <h2 className="my-course-name">{m.today}</h2>
            {hasCourse && (
              <p className="next-status">
                {courseName && <span lang={courseName[lang] ? lang : 'ko'}>{courseName[lang] ?? courseName.ko} · </span>}
                {t.course.places.replace('{n}', stops.length)}
              </p>
            )}
          </div>
          {hasCourse && (
            <button type="button" className="my-course-edit" aria-pressed={editing} onClick={() => setEditing(!editing)}>
              {editing ? m.done : m.edit}
            </button>
          )}
        </header>

        {!hasCourse && (
          <div className="trip-empty">
            <p>{m.empty}</p>
            <button type="button" className="taxi-button" onClick={onSearch}>
              {taxiMessages[lang].trip.pick}
            </button>
          </div>
        )}
        {hasCourse && <p className="next-status next-hint">{editing ? m.dragHint : m.openHint}</p>}
        <ul ref={sort.listRef} className={editing && hasCourse ? 'next-list is-sorting' : 'next-list'}>
          {stops.map((item, i) => (
            <li key={item.id} data-id={item.id} className={sort.dragId === item.id ? 'next-item is-dragging' : 'next-item'}>
              <button
                type="button"
                className="next-row"
                onPointerDown={(event) => sort.onPointerDown(event, item.id)}
                onContextMenu={editing ? (event) => event.preventDefault() : undefined}
                onClick={() => !editing && !sort.wasDragged() && open(item)}
              >
                <Thumb photo={photoOf(item)} className="course-photo-large">
                  <b className="next-number">{i + 1}</b>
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
                    {courseName && !item.fromCourse && <span className="next-own">{m.own}</span>}
                    {t.kinds[placeKind(koOf(item), places)]}
                  </span>
                  {!editing && legTime(item) && (
                    <span className="drive-time">
                      <Icon name="car" size={16} />
                      <span className="sr-only">{t.course.modes.car}</span>
                      {legTime(item)}
                    </span>
                  )}
                </span>
              </button>
              {editing && (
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
  );
}
