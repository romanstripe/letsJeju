import { useCallback, useContext, useMemo, useState } from 'react';
import BrowseMap from '../components/BrowseMap.jsx';
import Thumb from '../components/Thumb.jsx';
import { courseFilters, courses, DEFAULT_FILTER } from '../data/courses.js';
import { olleRoutes } from '../data/olleRoutes.js';
import { MyCourse } from '../myCourse.js';
import { useNames } from '../names/NamesProvider.jsx';

const noop = () => {};

// 분 → "1시간 20분"
function duration(total, c) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return [h && c.hour.replace('{n}', h), m && c.minute.replace('{n}', m)].filter(Boolean).join(' ');
}

// "8시간, 7곳" 또는 올레길의 거리와 난이도
function kind(course, c) {
  if (course.trail) {
    const { km, hours, level } = course.trail;
    return c.trail.replace('{km}', km).replace('{hours}', hours).replace('{level}', c.levels[level]);
  }
  return [course.minutes && duration(course.minutes, c), c.places.replace('{n}', course.stops.length)]
    .filter(Boolean)
    .join(', ');
}

const cover = (course) => course.stops.find((stop) => stop.photo)?.photo;

// 추천 코스: 큰 카드 목록, 카드를 누르면 지도와 순서가 있는 상세 (design/navi 40, 41 시안)
export default function CourseScreen({ lang, t, theme }) {
  const c = t.course;
  const myCourse = useContext(MyCourse);
  const { nameOf, koLine } = useNames();
  const [filter, setFilter] = useState(DEFAULT_FILTER);
  const [courseId, setCourseId] = useState(null);
  const [stopIndex, setStopIndex] = useState(0);
  const [info, setInfo] = useState(false);

  const list = courses.filter((course) => course.filters.includes(filter));
  const course = list.find((item) => item.id === courseId);
  // 코스 내용은 아직 한국어만 있어서, 없는 언어는 ko 를 보여주고 글꼴도 ko 로
  const text = (value) => value?.[lang] ?? value?.ko;
  const textLang = (value) => (value?.[lang] ? lang : 'ko');
  const words = (Tag, value, className) => (
    <Tag className={className} lang={textLang(value)}>
      {text(value)}
    </Tag>
  );

  // 좌표가 없는 지점은 핀을 빼되 번호는 그대로
  const pins = useMemo(
    () =>
      (course?.stops ?? [])
        .map((stop, index) => ({
          id: index,
          number: index + 1,
          lat: stop.lat,
          lng: stop.lng,
          photo: stop.photo,
          active: index === stopIndex,
        }))
        .filter((pin) => pin.lat && pin.lng),
    [course, stopIndex],
  );
  const route = course && olleRoutes[course.id];
  const pickStop = useCallback((index) => setStopIndex(index), []);

  function open(id) {
    setCourseId(id);
    setStopIndex(0);
    setInfo(false);
  }

  if (!course) {
    return (
      <div className="course-home">
        <div className="browse-top">
          {courseFilters.map((id) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {c.filters[id]}
            </button>
          ))}
        </div>
        {list.length === 0 && <p className="row-message">{c.empty}</p>}
        <ul className="course-cards" key={filter}>
          {list.map((item) => {
            const photo = cover(item);
            return (
              <li key={item.id}>
                <button type="button" className="row-card" onClick={() => open(item.id)}>
                  <Thumb photo={photo} className="course-photo" />
                  {words('span', item.name, 'row-name')}
                  {item.trail || !item.summary ? (
                    <span className="row-sub">{kind(item, c)}</span>
                  ) : (
                    <span className="row-sub" lang={lang}>
                      {item.summary.ko.split(' / ').map(nameOf).join(', ')}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const start = () =>
    myCourse.start(
      course.stops.map((stop, index) => ({
        id: `${course.id}:${index}`,
        name: stop.name.ko,
        lat: stop.lat,
        lng: stop.lng,
        photo: stop.photo,
      })),
      course.name, // 언어별 이름 그대로 담아 화면 언어로 보여준다
    );

  return (
    <div className="course-detail">
      <section className="card map-area">
        <BrowseMap
          pins={pins}
          path={!route}
          lines={route?.segments}
          onPick={pickStop}
          onView={noop}
          theme={theme}
          errorText={t.map.mapError}
        />
      </section>

      <div className="course-side">
        <button type="button" className="course-back" onClick={() => open(null)}>
          ‹ {c.filters[filter]}
        </button>
        {words('h2', course.name, 'course-title')}
        <p className="course-kind">{kind(course, c)}</p>

        <div className="course-body" key={`${course.id}-${info}`}>
          {info ? (
            <div className="course-info">
              {course.tip && (
                <p>
                  <strong>{c.tip}</strong>
                  <span lang={textLang(course.tip)}>{text(course.tip)}</span>
                </p>
              )}
              <p>{c.notice}</p>
              {/* OpenStreetMap 경로의 출처. 도보 검색 경로는 공식 올레길과 다를 수 있다는 안내도 함께 */}
              {route && <p className="course-credit">{route.source === 'trail' ? c.routeTrail : c.routeWalk}</p>}
              <p className="course-credit">{t.events.allPhotoCredit}</p>
            </div>
          ) : (
            <ol className="course-stops">
              {course.stops.map((stop, index) => (
                <li key={index}>
                  <button type="button" aria-pressed={index === stopIndex} onClick={() => setStopIndex(index)}>
                    <b>{index + 1}</b>
                    <span>
                      <span lang={lang}>{nameOf(stop.name.ko)}</span>
                      {koLine(stop.name.ko) && (
                        <span className="ko-name" lang="ko">
                          {stop.name.ko}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="course-actions">
          {/* 내 코스에 담는다 */}
          <button type="button" className="course-start" onClick={start}>
            {c.start}
          </button>
          <button
            type="button"
            className="course-info-button"
            aria-label={c.info}
            aria-pressed={info}
            onClick={() => setInfo(!info)}
          >
            i
          </button>
        </div>
      </div>
    </div>
  );
}
