import { useContext, useState } from 'react';
import { sunMarks } from '../browseItems.js';
import { fromPlace } from '../destination.js';
import Icon from './Icon.jsx';
import { MyCourse } from '../myCourse.js';
import { useNames } from '../names/NamesProvider.jsx';
import { useLeaveAfterAdd } from './useLeaveAfterAdd.js';
import { marketDays, marketDaysText } from '../data/marketDays.js';
import { sunLine, visibleTags } from '../placeInfo.js';

function Photo({ place, fallback }) {
  const [broken, setBroken] = useState(false);
  if (!place.photo || broken) return <div className="panel-photo">{fallback}</div>;
  return <img className="panel-photo" src={place.photo} alt={place.title} onError={() => setBroken(true)} />;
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
