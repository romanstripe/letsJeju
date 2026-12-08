import { useContext, useState } from 'react';
import { sunMarks } from '../browseItems.js';
import { fromPlace } from '../destination.js';
import Icon from './Icon.jsx';
import { MyCourse } from '../myCourse.js';
import { useNames } from '../names/NamesProvider.jsx';
import { useLeaveAfterAdd } from './useLeaveAfterAdd.js';
import { marketDays, marketDaysText } from '../data/marketDays.js';
import { todayInKorea } from '../data/events.js';
import { sunClock, sunMinutes, sunSpot } from '../data/sunTimes.js';
import { themeGroups, amenityGroups, detailOnlyTags } from '../data/tagGroups.js';

// alltag 는 tagGroups 를 거쳐서만 보여준다
function visibleTags(place, t) {
  const has = (group) => group.tags.some((tag) => place.tags.includes(tag));
  return [
    ...themeGroups.filter(has).map((g) => t.tags[g.id]),
    ...amenityGroups.filter(has).map((g) => t.tags[g.id]),
    ...detailOnlyTags.filter((tag) => place.tags.includes(tag)).map((tag) => t.detailTags[tag]),
  ];
}

function Photo({ place, fallback }) {
  const [broken, setBroken] = useState(false);
  if (!place.photo || broken) return <div className="panel-photo">{fallback}</div>;
  return <img className="panel-photo" src={place.photo} alt={place.title} onError={() => setBroken(true)} />;
}

// 해돋이, 해넘이 명소면 오늘 그곳의 시각 한 줄
function sunLine(place, t) {
  const { rise, set } = sunSpot(place.tags);
  if (!place.lat || !place.lng || !(rise || set)) return null;
  const today = todayInKorea();
  const times = sunMinutes(today, place.lat, place.lng);
  const line = rise && set ? t.browse.sunBoth : rise ? t.browse.sunrise : t.browse.sunset;
  const clock = (minutes) => sunClock(today, minutes, document.documentElement.lang);
  return line.replace('{rise}', clock(times.rise)).replace('{set}', clock(times.set));
}

// onLearn 을 주면 "더 알아보기" 버튼이 나온다: 그 장소의 "이런 곳이에요"를 연다
export default function PlacePanel({ place, t, onClose, onLearn }) {
  const sun = sunLine(place, t);
  const m = t.map;
  const course = useContext(MyCourse);
  const koName = place.koTitle ?? place.title; // 같은 곳인지는 한국어 이름으로 본다
  const textLang = place.textLang ?? 'ko';
  const koLine = useNames().koLine(koName, place.title);
  const added = course.has(koName);
  const { leave, boxProps } = useLeaveAfterAdd(place.id, onClose);
  const addPlace = () => {
    course.add({ id: place.id, name: koName, lat: place.lat, lng: place.lng, photo: place.photo });
    leave();
  };

  return (
    <aside {...boxProps('card panel')}>
      <Photo key={place.id} place={place} fallback={m.noPhoto} />
      <div className="panel-body" key={`body-${place.id}`}>
        {onClose && (
          <button type="button" className="text-button panel-close" onClick={onClose}>
            {t.events.close}
          </button>
        )}
        <p className="panel-meta">
          {m.categories[place.category]}
          {place.region.length > 0 && <span lang={place.regionLang ?? 'ko'}>, {place.region.join(' ')}</span>}
        </p>
        <h2 className="panel-title" lang={textLang}>
          {place.title}
        </h2>
        {koLine && (
          <p className="ko-name" lang="ko">
            {koLine}
          </p>
        )}
        {marketDays[place.id] && (
          <p className="panel-meta">{t.browse.marketDays.replace('{days}', marketDaysText(place.id))}</p>
        )}
        {sun && (
          <p className="panel-sun">
            {sunMarks(place.tags)?.map((name) => (
              <Icon key={name} name={name} size={20} />
            ))}
            {sun}
          </p>
        )}
        <p className="panel-intro" lang={place.introLang ?? 'ko'}>
          {place.introduction}
        </p>
        <ul className="panel-tags">
          {visibleTags(place, t).map((label) => (
            <li key={label} className="chip">
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="panel-actions">
        <button type="button" className="primary-button" disabled={added} onClick={addPlace}>
          {added ? t.myCourse.inCourse : m.addToCourse}
        </button>
        {onLearn && (
          <button type="button" className="secondary-button" onClick={() => onLearn(fromPlace(place))}>
            {t.nav.learn}
          </button>
        )}
      </div>
    </aside>
  );
}
