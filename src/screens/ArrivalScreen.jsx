// "이런 곳이에요" (design/navi 3): 맨 위에 이름과 버튼, 그 아래 사진과 소개를 나란히, 근처에서 같이 하기 좋은 곳.
// 더 알아보기에서 장소를 열면 나온다: 검색·둘러보기·나의 코스에서 장소를 눌렀을 때, 이야기를 끝까지 봤을 때.
import { useContext } from 'react';
import Icon from '../components/Icon.jsx';
import Thumb from '../components/Thumb.jsx';
import { sunMarks } from '../browseItems.js';
import { findSpot, fromPlace, koTitle, meters, useSpots } from '../destination.js';
import { sameName } from '../placeName.js';
import { driveMinutes } from '../driveTime.js';
import { featuredPhoto, featuredText, findFeatured } from '../features/featured/featuredData.js';
import { messages } from '../i18n/index.js';
import taxiMessages from '../i18n/taxi.js';
import { MyCourse } from '../myCourse.js';
import { useNames } from '../names/NamesProvider.jsx';
import { sunLine, visibleTags } from '../placeInfo.js';

const NEAR_M = 3000;
const WALK_M = 800;
const NEAR_COUNT = 3;
const TIP_PART = 2; // 대본의 세 번째 구간이 사진 포인트: 그 사진과 글을 쓴다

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

// 아래 버튼은 어디서 열었든 같다: (이야기가 있으면) 이야기 보기, 나의 코스에 추가(담은 뒤에는 나의 코스 보기).
// 근처 제목 오른쪽의 "근처 보기 ›"는 이 장소를 기준점으로 근처 보기 지도를 연다
export default function ArrivalScreen({ lang, destination, onChoose, onNearby, onFeatured, onMyCourse }) {
  const t = taxiMessages[lang];
  const main = messages[lang];
  const a = t.arrival;
  const { nameOf, koLine } = useNames();
  const spots = useSpots(lang) ?? [];
  const spot = findSpot(spots, destination);
  const own = findFeatured(destination);
  const story = own?.page;
  const tipPhoto = story && featuredPhoto(story, TIP_PART);
  const tip = story?.parts[TIP_PART] && featuredText(story.parts[TIP_PART], lang);
  const photo = tipPhoto?.url ?? destination.photo ?? spot?.photo;
  const near = nearbySpots(spots, destination, spot);
  // 상세 패널(PlacePanel)과 같은 해돋이, 해넘이 시각과 태그
  const sun = sunLine(spot, main);
  const tags = visibleTags(spot, main);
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
      <header className="arrival-head">
        <div>
          <h1 lang={lang}>{nameOf(destination.name)}</h1>
          {koLine(destination.name) && (
            <span className="ko-name" lang="ko">
              {destination.name}
            </span>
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
        </div>
      </header>

      <div className="arrival-photo">
        {photo && <img src={photo} alt="" referrerPolicy="no-referrer" />}
        {tipPhoto && (
          <p>
            {t.photo}: {tipPhoto.source}
          </p>
        )}
      </div>

      <div className="arrival-box">
        <p lang={spot?.introduction ? (spot.introLang ?? lang) : lang}>{spot?.introduction || a.noAbout}</p>
        {sun && (
          <p className="panel-sun">
            {sunMarks(spot.tags)?.map((name) => (
              <Icon key={name} name={name} size={20} />
            ))}
            {sun}
          </p>
        )}
        {tags.length > 0 && (
          <ul className="panel-tags">
            {tags.map((label) => (
              <li key={label} className="chip">
                {label}
              </li>
            ))}
          </ul>
        )}
        {/* 이야기가 있는 곳만: 대본의 사진 포인트 */}
        {tip && (
          <section className="arrival-tip">
            <h2>{a.tip}</h2>
            <p lang={tip.lang}>{tip.text}</p>
          </section>
        )}
      </div>

      <section className="arrival-near">
        <header>
          <h2>{a.nearby}</h2>
          {destination.lat && destination.lng && (
            <button type="button" className="row-more" onClick={() => onNearby(destination)}>
              {main.nav.browse}
              <Icon name="next" />
            </button>
          )}
        </header>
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
