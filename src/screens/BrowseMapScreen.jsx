import { useCallback, useMemo, useState } from 'react';
import { arrange, NOW_COUNT, useBrowseItems } from '../browseItems.js';
import BrowseMap from '../components/BrowseMap.jsx';
import EventDetail from '../components/EventDetail.jsx';
import Icon from '../components/Icon.jsx';
import PlacePanel from '../components/PlacePanel.jsx';
import Thumb from '../components/Thumb.jsx';
import { NEARBY_MAP_LEVEL } from '../app/config.js';
import { INDOOR_BUTTONS } from '../data/browseButtons.js';
import { isMarketDay } from '../data/marketDays.js';
import { useCurrentLocation } from '../location.js';

const PAGE_SIZE = 4;

function Card({ item, number, framed, active, onOpen, driveLabel, sunLabel }) {
  const Box = item.open ? 'button' : 'div';
  const press = item.open ? { type: 'button', onClick: onOpen } : {};
  return (
    <Box className={['browse-card', framed && 'is-framed', active && 'is-active', item.wrap && 'is-wrap'].filter(Boolean).join(' ')} {...press}>
      <Thumb photo={item.photo} className="browse-photo">
        {number && <span className="browse-number">{number}</span>}
        {item.sun && (
          <span className="browse-sun" role="img" aria-label={sunLabel}>
            {item.sun.map((name) => (
              <Icon key={name} name={name} size={20} />
            ))}
          </span>
        )}
        {item.badge && <span className="browse-badge">{item.badge}</span>}
        {item.drive && (
          <span className="browse-drive">
            <Icon name="car" size={16} />
            <span className="sr-only">{driveLabel}</span>
            {item.drive}
          </span>
        )}
      </Thumb>
      <span className="browse-text">
        <span className="browse-name" lang={item.nameLang}>
          {item.name}
        </span>
        {item.koName && (
          <span className="ko-name" lang="ko">
            {item.koName}
          </span>
        )}
        <span className="browse-meta">
          {item.meta}
          {item.tags?.length > 0 && <span className="browse-tags">{item.tags.join(' ')}</span>}
        </span>
      </span>
    </Box>
  );
}

// "전체 보기"를 누르면 나오는 지도와 카드 4장. button 은 보여줄 분류.
export default function BrowseMapScreen({ button, title, backLabel, onBack, onLearn, initialPage = 0, initialOlleId = null, lang, t, theme }) {
  const b = t.browse;
  const here = useCurrentLocation();
  const [view, setView] = useState(null);
  const [page, setPage] = useState(initialPage);
  const [selected, setSelected] = useState(null);
  const [indoorOnly, setIndoorOnly] = useState(false);
  const [todayOnly, setTodayOnly] = useState(false);
  const [olleId, setOlleId] = useState(initialOlleId);

  const isOlle = button === 'olle';
  const isNow = button === 'now';
  const canIndoor = INDOOR_BUTTONS.includes(button);
  const indoor = indoorOnly && canIndoor;
  const marketOnly = todayOnly && button === 'market';
  const { items, notice, day } = useBrowseItems(button, { lang, t, here, indoor });

  // 오늘 장 서는 곳은 지도 범위나 쪽과 상관없이 위에 알려준다
  const marketsToday =
    button === 'market' ? items.filter((i) => isMarketDay(i.id, day)).map((i) => i.name) : [];

  // 올레(이미 가까운 순)는 지도 범위와 상관없이 모두 보여준다.
  // 요즘 제주는 지도를 움직이기 전에는 정한 순서대로, 움직이면 다른 탭처럼 보이는 범위의 곳을 보여준다.
  const { list, visible } = useMemo(() => {
    if (isOlle) return { list: items, visible: items.length };
    // 오늘 장 서는 곳만: 지도 범위 밖이어도 모두 보여준다
    if (marketOnly) {
      const open = items.filter((i) => isMarketDay(i.id, day));
      return { list: open, visible: open.length };
    }
    if (!isNow) return arrange(items, view, here);
    const result = view?.moved ? arrange(items, view, here) : { list: items, visible: items.length };
    return { list: result.list.slice(0, NOW_COUNT), visible: Math.min(result.visible, NOW_COUNT) };
  }, [isOlle, isNow, marketOnly, day, items, view, here]);
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const first = current * PAGE_SIZE;
  const shown = useMemo(() => list.slice(first, first + PAGE_SIZE), [list, first]);

  // 고른 올레 구간(없으면 이 쪽의 첫 번째)에 지도를 맞춘다
  const activeOlle = isOlle ? (shown.find((i) => i.id === olleId) ?? shown[0]) : null;
  const sections = useMemo(
    () =>
      isOlle
        ? shown.map((i, index) => ({ id: i.id, number: index + 1, points: i.line, dashed: i.approx, active: i.id === activeOlle?.id }))
        : undefined,
    [isOlle, shown, activeOlle],
  );

  const pins = useMemo(() => {
    if (isOlle) return [];
    const located = shown.filter((i) => i.lat && i.lng);
    return located.map((i, index) => ({
      id: i.id,
      number: index + 1,
      lat: i.lat,
      lng: i.lng,
      photo: i.photo,
      active: i.id === selected?.id, // 상세를 연 곳만 강조
    }));
  }, [isOlle, shown, selected]);

  // 이번 쪽에 없는 나머지 곳은 지도에 작은 점으로
  const others = useMemo(() => {
    if (isOlle) return undefined;
    const onPage = new Set(shown.map((i) => i.id));
    return list.slice(0, visible).filter((i) => !onPage.has(i.id) && i.lat && i.lng);
  }, [isOlle, list, visible, shown]);

  // 지도를 움직이면 첫 쪽부터 다시.
  // 올레는 목록이 지도 범위와 상관없고, 쪽을 넘기면 지도가 그 구간으로 옮겨 가므로 쪽을 되돌리지 않는다.
  // (isOlle 가 바뀔 때는 아래 BrowseMap 의 key 도 바뀌어 지도를 새로 만든다)
  const handleView = useCallback(
    (next) => {
      setView(next);
      if (!isOlle) setPage(0);
    },
    [isOlle],
  );
  const handlePick = useCallback(
    (id) => {
      const item = items.find((i) => i.id === id);
      if (item?.open?.type === 'olle') setOlleId(id);
      else setSelected(item?.open ? item : null); // 상세 정보가 없는 곳은 패널을 열지 않는다
    },
    [items],
  );

  let order = null;
  if (isOlle) {
    order = b.olleOrder
      .replace('{from}', first + 1)
      .replace('{to}', Math.min(first + PAGE_SIZE, visible))
      .replace('{total}', visible);
  } else if (marketOnly || (isNow && !view?.moved)) {
    order = null; // 가까운 순이 아니다
  } else if (view && first < visible) {
    order = (view.moved ? b.order : b.orderHere)
      .replace('{from}', first + 1)
      .replace('{to}', Math.min(first + PAGE_SIZE, visible))
      .replace('{total}', visible.toLocaleString());
  } else if (view && shown.some((i) => i.open)) {
    order = b.noLocation;
  }

  const close = () => setSelected(null);

  return (
    <div className="browse">
      <div className="tabs">
        <button type="button" className="tab browse-back" onClick={onBack}>
          ‹ {backLabel}
        </button>
        <h2 className="browse-title">{title}</h2>
      </div>

      <section className="card map-area">
        {/* 올레는 지도를 구간에 맞추므로 따로 만든다 (직접 움직인 상태가 다른 탭에 남지 않게) */}
        <BrowseMap
          key={isOlle ? 'olle' : isNow ? 'now' : marketOnly ? 'today-markets' : 'places'}
          fit={marketOnly ? list : undefined}
          pins={pins}
          others={others}
          sections={sections}
          me={here}
          locateLabel={b.locate}
          level={isNow ? undefined : NEARBY_MAP_LEVEL} // 요즘 제주는 섬 전체
          onPick={handlePick}
          onView={handleView}
          theme={theme}
          errorText={t.map.mapError}
        />
      </section>

      {selected?.open.type === 'place' ? (
        <PlacePanel place={selected.open.data} t={t} onClose={close} onLearn={onLearn} />
      ) : selected?.open.type === 'event' ? (
        <EventDetail event={selected.open.data} lang={lang} t={t} onClose={close} />
      ) : (
        <div className="browse-side">
          {/* 실내만: 쓸 수 있는 탭에서만, 안내 문구 자리에 */}
          {canIndoor && (
            <button
              type="button"
              className="indoor-toggle"
              aria-pressed={indoor}
              onClick={() => {
                setIndoorOnly(!indoorOnly);
                setPage(0);
              }}
            >
              {indoor ? b.indoorOn : b.indoorOnly}
            </button>
          )}
          {/* 오늘 장 서는 곳: 누르면 그곳만 */}
          {marketsToday.length > 0 && (
            <button
              type="button"
              className="indoor-toggle"
              aria-pressed={marketOnly}
              onClick={() => {
                setTodayOnly(!todayOnly);
                setPage(0);
              }}
            >
              {marketOnly ? b.marketTodayOn : b.marketTodayList.replace('{names}', marketsToday.join(', '))}
            </button>
          )}
          {/* 고른 코스의 주요 동선 */}
          {activeOlle?.via && (
            <div className="browse-notice olle-via" role="status">
              <b>
                {activeOlle.name}
                , {b.olleVia}
              </b>
              <p lang="ko">{activeOlle.via.stops.join(' → ')}</p>
              {activeOlle.approx && <p>{b.olleApproxNote}</p>}
              {activeOlle.via.note && <p>{b[activeOlle.via.note]}</p>}
            </div>
          )}
          {notice && (
            <p className="browse-notice" role="status">
              {notice}
            </p>
          )}
          {!notice && !isOlle && view && shown.length === 0 && (
            <p className="browse-notice" role="status">
              {b.noneInView}
            </p>
          )}
          <ul className="browse-grid">
            {shown.map((item) => {
              const pin = pins.find((p) => p.id === item.id);
              return (
                <li key={item.id}>
                  <Card
                    item={item}
                    number={isOlle ? shown.indexOf(item) + 1 : pin?.number}
                    framed={isOlle}
                    active={isOlle && item.id === activeOlle?.id}
                    driveLabel={t.course.modes.car}
                    sunLabel={t.tags.sunriseSunset}
                    onOpen={() => handlePick(item.id)}
                  />
                </li>
              );
            })}
          </ul>
          <div className="browse-pager">
            <p className="browse-summary">{order}</p>
            <button
              type="button"
              className="page-button"
              aria-label={b.prev}
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="page-button is-primary"
              aria-label={b.next}
              disabled={current >= pageCount - 1}
              onClick={() => setPage(current + 1)}
            >
              ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
