// "이런 곳이에요" (design/navi 3): 사진, 소개, 사진 찍는 팁, 근처에서 같이 하기 좋은 곳.
// 더 알아보기에서 장소를 열면 나온다: 검색·둘러보기·나의 코스에서 장소를 눌렀을 때, 이야기를 끝까지 봤을 때.
import { useContext } from 'react';
import Icon from '../components/Icon.jsx';
import Thumb from '../components/Thumb.jsx';
import { findSpot, fromPlace, koTitle, meters, useSpots } from '../destination.js';
import { sameName } from '../placeName.js';
import { driveMinutes } from '../driveTime.js';
import { featuredPhoto, featuredText, findFeatured } from '../features/featured/featuredData.js';
import { messages } from '../i18n/index.js';
import taxiMessages from '../i18n/taxi.js';
import { MyCourse } from '../myCourse.js';
import { useNames } from '../names/NamesProvider.jsx';

const NEAR_M = 3000;
const WALK_M = 800;
const NEAR_COUNT = 3;
const TIP_PART = 2; // 대본의 세 번째 구간이 사진 포인트

// 가까운 관광지 둘과 식당·카페 하나. 모자라면 남은 곳으로 채운다
// 목적지 자신(own)은 이름 표기가 달라도 뺀다 (시트의 "아베베 베이커리 제주" = 목록의 "아베베베이커리")
function nearbySpots(spots, destination, own) {
  if (!destination.lat) return [];
  const around = spots
    .filter((p) => p.photo && p !== own && !sameName(koTitle(p), destination.name) && meters(p, destination) <= NEAR_M)
    .sort((a, b) => meters(a, destination) - meters(b, destination));
  const picked = [...around.filter((p) => p.category === 'c1').slice(0, 2), ...around.filter((p) => p.category === 'c4').slice(0, 1)];
  return [...picked, ...around.filter((p) => !picked.includes(p))].slice(0, NEAR_COUNT);
}

// 아래 버튼은 어디서 열었든 같다: (이야기가 있으면) 이야기 보기, 나의 코스에 추가(담은 뒤에는 나의 코스 보기), 둘러보기
export default function ArrivalScreen({ lang, destination, onChoose, onBrowse, onFeatured, onMyCourse }) {
  const t = taxiMessages[lang];
  const main = messages[lang];
  const a = t.arrival;
  const { nameOf, koLine } = useNames();
  const spots = useSpots(lang) ?? [];
  const spot = findSpot(spots, destination);
  const own = findFeatured(destination);
  const story = own?.page;
  const tip = story?.parts[TIP_PART] && featuredText(story.parts[TIP_PART], lang);
  const tipPhoto = story && featuredPhoto(story, TIP_PART);
  const photo = tipPhoto?.url ?? destination.photo ?? spot?.photo;
  const near = nearbySpots(spots, destination, spot);
  const course = useContext(MyCourse);
  const stopId = destination.placeId ?? `dest:${destination.name}`;
  const added = course.has(destination.name) || course.stops.some((stop) => stop.id === stopId);
  const add = () =>
    course.add({ id: stopId, name: destination.name, lat: destination.lat, lng: destination.lng, photo: destination.photo ?? spot?.photo ?? photo });

  const howFar = (place) => {
    const distance = meters(place, destination);
    // 걷는 시간은 직선 거리의 1.3배를 분속 67m 로 어림
    if (distance <= WALK_M) return a.walk.replace('{n}', Math.max(1, Math.round((distance * 1.3) / 67)));
    return a.drive.replace('{n}', driveMinutes(destination, place));
  };

  return (
    <div className="arrival">
      <div className="arrival-photo">
        {photo && <img src={photo} alt="" referrerPolicy="no-referrer" />}
        {tipPhoto && (
          <p>
            {t.photo}: {tipPhoto.source}
          </p>
        )}
      </div>

      <div className="arrival-info">
        <p className="arrival-label" role="status">
          {t.trip.about}
        </p>
        <h1 lang={lang}>{nameOf(destination.name)}</h1>
        {koLine(destination.name) && (
          <span className="ko-name" lang="ko">
            {destination.name}
          </span>
        )}
        <div className="arrival-box">
          <p className="arrival-about" lang={spot?.introduction ? (spot.introLang ?? lang) : lang}>
            {spot?.introduction || a.noAbout}
          </p>
          {tip && (
            <section className="arrival-tip">
              <h2>{a.tip}</h2>
              <p lang={tip.lang}>{tip.text}</p>
            </section>
          )}
        </div>
        <div className="arrival-actions">
          {own && (
            <button type="button" className="arrival-story" onClick={() => onFeatured(own.id)}>
              <Icon name="play" size={20} />
              {a.story}
            </button>
          )}
          {/* 담은 뒤에는 같은 자리에서 나의 코스로 간다 */}
          <button type="button" className="taxi-button" onClick={added ? onMyCourse : add}>
            {added ? main.myCourse.viewCourse : main.myCourse.addDest}
          </button>
          <button type="button" className="taxi-button" onClick={onBrowse}>
            {main.nav.browse}
          </button>
        </div>
      </div>

      <section className="arrival-near">
        <h2>{a.nearby}</h2>
        <ul>
          {near.map((place) => (
            <li key={place.id}>
              <button type="button" onClick={() => onChoose(fromPlace(place))}>
                <Thumb photo={place.photo} className="near-photo" />
                <span>
                  <b lang={place.textLang}>{place.title}</b>
                  <span lang={place.introLang}>
                    {howFar(place)}
                    {place.introduction && `, ${place.introduction}`}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!near.length && <li className="near-none">{a.noNearby}</li>}
        </ul>
      </section>
    </div>
  );
}
