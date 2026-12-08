// 더 알아보기의 미리보기 (design/navi 1): 왼쪽은 지도와 차로 걸리는 시간, 오른쪽은 큰 사진.
// 버튼 둘: "이야기 듣기"(피처드 전체 화면), "더 알아보기"(이런 곳이에요). 이 화면은 더 알아보기에서만 쓴다.
// 지도를 누르면 그곳이 가상 위치가 된다 (테스트용).
import { useMemo } from 'react';
import BrowseMap from '../components/BrowseMap.jsx';
import Icon from '../components/Icon.jsx';
import { NEARBY_MAP_LEVEL } from '../app/config.js';
import { findSpot, useSpots } from '../destination.js';
import { driveMinutes } from '../driveTime.js';
import { useDriveRoute } from '../driveRoute.js';
import taxiMessages from '../i18n/taxi.js';
import { setVirtualLocation, useCurrentLocation } from '../location.js';
import { useNames } from '../names/NamesProvider.jsx';

const noop = () => {};

// place: 피처드 장소 { id, name, lat, lng, placeId, reason, photo }
export default function PreviewScreen({ lang, t, theme, place, onClose, onStory, onLearn }) {
  const text = taxiMessages[lang];
  const trip = text.trip;
  const here = useCurrentLocation();
  const { nameOf, koLine } = useNames();
  const spot = findSpot(useSpots(lang), place);
  const { lat, lng, photo } = place;

  const points = useMemo(() => [here, { lat, lng }], [here, lat, lng]);
  const legs = useDriveRoute(points);
  const minutes = legs?.[0].minutes || driveMinutes(here, place);
  // 길찾기를 못 부르면 직선
  const lines = useMemo(() => {
    const path = legs?.[0].path;
    return [path?.length > 1 ? path : points.map((p) => [p.lat, p.lng])];
  }, [legs, points]);
  const pins = useMemo(() => [{ id: 'place', lat, lng, photo, active: true }], [lat, lng, photo]);

  // 뜨는 이유가 적혀 있으면 그것, 없으면 비짓제주 소개
  const line = place.reason
    ? { label: trip.why, text: place.reason, lang: 'ko' }
    : { label: trip.about, text: spot?.introduction?.replace(/\s+/g, ' ').trim() || text.arrival.noAbout, lang: spot?.introduction ? (spot.introLang ?? lang) : lang };

  return (
    <div className="trip">
      <section className="card map-area">
        <BrowseMap
          pins={pins}
          lines={lines}
          me={here}
          level={NEARBY_MAP_LEVEL}
          onMapClick={setVirtualLocation}
          onPick={noop}
          onView={noop}
          theme={theme}
          errorText={t.map.mapError}
        />
        <div className="trip-until">
          <span>{trip.until}</span>
          <b>{minutes ? trip.minutes.replace('{n}', minutes) : '[N]'}</b>
        </div>
      </section>

      <div className="trip-side">
        <header className="trip-head">
          <div>
            <h1 lang={lang}>{nameOf(place.name)}</h1>
            {koLine(place.name) && (
              <span className="ko-name" lang="ko">
                {place.name}
              </span>
            )}
          </div>
          <button type="button" className="taxi-button" onClick={onClose}>
            {text.close}
          </button>
        </header>

        <div className="trip-card">
          <img src={photo} alt="" referrerPolicy="no-referrer" />
          <div>
            <p>{line.label}</p>
            <b lang={line.lang}>{line.text}</b>
          </div>
        </div>

        <div className="trip-buttons">
          <button type="button" className="trip-story" onClick={onStory}>
            <Icon name="play" />
            {trip.listen}
          </button>
          <button type="button" className="trip-story trip-more" onClick={onLearn}>
            {t.nav.learn}
          </button>
        </div>
      </div>
    </div>
  );
}
