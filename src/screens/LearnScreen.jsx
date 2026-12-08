// 더 알아보기 (아무 장소도 안 고른 상태): 큰 지도와, 이야기(피처드)가 있는 곳 카드.
// 카드는 현재 위치에서 가까운 순이고, 둘러보기의 줄처럼 옆으로 넘겨 더 본다. 카드나 핀을 누르면 미리보기(PreviewScreen).
// 지도를 누르면 그곳이 가상 위치가 된다 (테스트용).
import { useMemo } from 'react';
import BrowseMap from '../components/BrowseMap.jsx';
import { VIRTUAL_SNAP_M } from '../app/config.js';
import { meters } from '../destination.js';
import { driveText } from '../driveTime.js';
import { featured, featuredPhoto } from '../features/featured/featuredData.js';
import taxiMessages from '../i18n/taxi.js';
import { canMoveLocation, setVirtualLocation, useCurrentLocation } from '../location.js';
import { useNames } from '../names/NamesProvider.jsx';
import PreviewScreen from './PreviewScreen.jsx';

const noop = () => {};

// 지도를 누른 곳이 이야기가 있는 곳 근처면 그곳으로 간 것으로 친다 (핀 둘레를 넉넉하게)
function moveTo(point) {
  const near = featured
    .filter((place) => meters(point, place) <= VIRTUAL_SNAP_M)
    .sort((a, b) => meters(point, a) - meters(point, b))[0];
  setVirtualLocation(near ?? point);
}

// previewId, onPreview: 미리보기로 연 장소 (useTrip 이 들고 있다)
export default function LearnScreen({ lang, t, theme, previewId, onPreview, onStory, onLearn }) {
  const trip = taxiMessages[lang].trip;
  const here = useCurrentLocation();
  const { nameOf, koLine } = useNames();

  const places = useMemo(
    () =>
      featured
        .map((place) => ({ ...place, photo: featuredPhoto(place.page, 0).url }))
        .sort((a, b) => meters(here, a) - meters(here, b)),
    [here],
  );
  const pins = useMemo(() => places.map((p, i) => ({ id: p.id, number: i + 1, lat: p.lat, lng: p.lng, photo: p.photo })), [places]);
  const fit = useMemo(() => [here, ...places], [here, places]);

  const preview = places.find((place) => place.id === previewId);
  if (preview) {
    return (
      <PreviewScreen
        lang={lang}
        t={t}
        theme={theme}
        place={preview}
        onClose={() => onPreview(null)}
        onStory={() => onStory(preview.id)}
        onLearn={() => onLearn({ name: preview.name, lat: preview.lat, lng: preview.lng, photo: preview.photo, placeId: preview.placeId })}
      />
    );
  }

  return (
    <div className="learn">
      <section className="card map-area">
        <BrowseMap
          pins={pins}
          fit={fit}
          me={here}
          onMapClick={moveTo}
          onPick={onPreview}
          onView={noop}
          theme={theme}
          errorText={t.map.mapError}
        />
        {canMoveLocation && <p className="trip-hint">{trip.testHint}</p>}
      </section>

      <ul className="learn-cards">
        {places.map((place, i) => {
          const name = nameOf(place.name);
          return (
            <li key={place.id}>
              <button type="button" onClick={() => onPreview(place.id)}>
                <span className="learn-photo">
                  <img src={place.photo} alt="" referrerPolicy="no-referrer" />
                  <b className="browse-number">{i + 1}</b>
                </span>
                <span className="row-name" lang={lang}>
                  {name}
                </span>
                {koLine(place.name, name) && (
                  <span className="ko-name" lang="ko">
                    {place.name}
                  </span>
                )}
                <span className="row-sub">{driveText(trip.drive, here, place)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
