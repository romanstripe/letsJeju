// 지금 여기 (design/navi 1): 왼쪽은 지도와 남은 시간, 오른쪽은 오늘의 목적지 카드.
// 지도를 누르면 그곳이 가상 위치가 된다. 예전 설명 음성은 택시 화면에서 쓰지 않는다.
import { useCallback, useContext, useMemo } from 'react';
import BrowseMap from '../components/BrowseMap.jsx';
import Icon from '../components/Icon.jsx';
import { NEARBY_MAP_LEVEL } from '../app/config.js';
import { destinationTier, findSpot, nearestFeatured, useSpots } from '../destination.js';
import { driveMinutes } from '../driveTime.js';
import { useDriveRoute } from '../driveRoute.js';
import { featuredPhoto, findFeatured } from '../features/featured/featuredData.js';
import taxiMessages from '../i18n/taxi.js';
import { setVirtualLocation, useCurrentLocation } from '../location.js';
import { MyCourse } from '../myCourse.js';
import { useNames } from '../names/NamesProvider.jsx';

const noop = () => {};

// 한국어 문장의 "이/가": 이름의 마지막 글자에 받침이 있으면 "이"
const subjectMark = (name) => {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 ? '이' : '가';
};

export default function DestinationScreen({ lang, t, theme, destination, onArrive, onFeatured, onAdd, onReset }) {
  const trip = taxiMessages[lang].trip;
  const here = useCurrentLocation();
  const { nameOf, koLine } = useNames();
  const spots = useSpots(lang);
  const spot = findSpot(spots, destination);
  const tier = destinationTier(destination, spots);
  const own = findFeatured(destination);
  const photo = own ? featuredPhoto(own.page, 0).url : tier === 2 ? (spot.photo ?? destination.photo) : destination.photo;
  const { lat, lng } = destination;
  // 목적지를 고르는 것만으로는 담지 않는다. 보기만 할 수도 있어서 버튼을 눌러야 담긴다
  const course = useContext(MyCourse);
  const stopId = destination.placeId ?? `dest:${destination.name}`;
  const added = course.has(destination.name) || course.stops.some((stop) => stop.id === stopId);
  const add = () => onAdd({ id: stopId, name: destination.name, lat, lng, photo });

  const points = useMemo(() => (lat ? [here, { lat, lng }] : []), [here, lat, lng]);
  const legs = useDriveRoute(points);
  const minutes = legs?.[0].minutes || (points.length ? driveMinutes(here, destination) : null);
  // 길찾기를 못 부르면 직선
  const lines = useMemo(() => {
    if (!points.length) return undefined;
    const path = legs?.[0].path;
    return [path?.length > 1 ? path : points.map((p) => [p.lat, p.lng])];
  }, [legs, points]);

  const pins = useMemo(() => (lat ? [{ id: 'destination', lat, lng, photo, active: true }] : []), [lat, lng, photo]);

  // 지도를 누르면 그곳이 가상 위치. 목적지 핀을 누르면 도착
  const pick = useCallback(() => {
    setVirtualLocation(destination);
    onArrive();
  }, [destination, onArrive]);

  const about = spot?.introduction
    ? { label: trip.about, text: spot.introduction.replace(/\s+/g, ' ').trim(), lang: spot.introLang ?? lang }
    : null;
  const why = destination.reason || own?.reason;
  // 1단계는 뜨는 이유(없으면 소개), 2단계는 소개만
  const line = (tier === 1 && why ? { label: trip.why, text: why, lang: 'ko' } : about) ?? { label: trip.about, text: trip.noWhy, lang };

  // 3단계: 가는 길이나 목적지 근처의 피처드 장소
  const other = tier === 3 ? nearestFeatured(destination, lines?.[0]) : undefined;
  const sentence =
    other &&
    trip.onWay
      .replace('{dest}', nameOf(destination.name))
      .replace('{n}', other.minutes)
      .replace('{place}', nameOf(other.name))
      .replace('{ga}', subjectMark(other.name));
  const card =
    tier === 3
      ? other && { photo: featuredPhoto(other.page, 0).url, label: trip.onWayLabel, text: sentence, lang }
      : tier && { photo, ...line };
  const storyId = own?.id ?? other?.id;

  return (
    <div className="trip">
      <section className="card map-area">
        <BrowseMap
          pins={pins}
          lines={lines}
          me={here}
          level={NEARBY_MAP_LEVEL}
          onMapClick={setVirtualLocation}
          onPick={pick}
          onView={noop}
          theme={theme}
          errorText={t.map.mapError}
        />
        <div className="trip-until">
          <span>{trip.until}</span>
          <b>{minutes ? trip.minutes.replace('{n}', minutes) : '[N]'}</b>
        </div>
        {lat && <p className="trip-hint">{trip.arriveHint}</p>}
      </section>

      <div className="trip-side">
        <header className="trip-head">
          <div>
            <p>{trip.label}</p>
            <h1 lang={lang}>{nameOf(destination.name)}</h1>
            {koLine(destination.name) && (
              <span className="ko-name" lang="ko">
                {destination.name}
              </span>
            )}
          </div>
          <div className="trip-head-buttons">
            <button type="button" className="taxi-button trip-add" onClick={add} disabled={added}>
              {added ? t.myCourse.inCourse : t.myCourse.addDest}
            </button>
            <button type="button" className="taxi-button" onClick={onReset}>
              {trip.change}
            </button>
          </div>
        </header>

        <div className="trip-card" data-tier={tier ?? undefined}>
          {card ? (
            <>
              {card.photo && <img src={card.photo} alt="" referrerPolicy="no-referrer" />}
              <div>
                <p>{card.label}</p>
                <b lang={card.lang}>{card.text}</b>
              </div>
            </>
          ) : (
            tier === 3 && <span className="trip-none">{trip.noNear}</span>
          )}
        </div>

        {storyId && (
          <button type="button" className="trip-story" onClick={() => onFeatured(storyId)}>
            <Icon name="play" />
            {trip.story}
          </button>
        )}
      </div>
    </div>
  );
}
