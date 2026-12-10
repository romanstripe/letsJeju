// 근처 보기(화면 id: browse) 첫 화면. 위에 탭(요즘 제주, 보러 가기, 놀러 가기, 먹으러 가기), 탭마다 옆으로 넘기는 카드 줄.
// 줄의 "전체 보기"를 누르거나 기준 장소(anchor)를 받으면 이 화면 대신 지도 화면(BrowseMapScreen)을 그린다.
// 탭과 줄의 구성은 src/data/browseButtons.js, 카드에 들어갈 목록은 src/browseItems.js
import { useState } from 'react';
import { arrange, NOW_COUNT, useBrowseItems } from '../browseItems.js';
import EventDetail from '../components/EventDetail.jsx';
import Icon from '../components/Icon.jsx';
import PlacePanel from '../components/PlacePanel.jsx';
import Thumb from '../components/Thumb.jsx';
import { browseTabs } from '../data/browseButtons.js';
import { useCurrentLocation } from '../location.js';
import { useNames } from '../names/NamesProvider.jsx';
import BrowseMapScreen from './BrowseMapScreen.jsx';

const ROW_COUNT = 12; // 옆으로 넘겨 보는 카드 수. 나머지는 "전체 보기"
const PAGE_SIZE = 4; // 지도 화면 한 쪽의 카드 수

const rowTitle = (id, t) => (id === 'now' ? t.browse.hot : (t.browse.labels[id] ?? t.tags[id]));

// 첫 화면의 순서: 요즘 뜨는 곳은 정한 순서, 올레는 이미 가까운 순, 나머지는 가까운 순
function ordered(id, items, here) {
  if (id === 'now') return items.slice(0, NOW_COUNT);
  if (id === 'olle') return items;
  const { list } = arrange(items, null, here);
  // 시장은 오늘 서는 곳부터
  return id === 'market' ? [...list].sort((a, b) => Number(Boolean(b.badge)) - Number(Boolean(a.badge))) : list;
}

function Row({ id, lang, t, here, onMore, onOpen }) {
  const { items, notice } = useBrowseItems(id, { lang, t, here });
  const list = ordered(id, items, here).slice(0, ROW_COUNT);
  return (
    <section>
      <header className="row-head">
        <h2>{rowTitle(id, t)}</h2>
        <button type="button" className="row-more" onClick={() => onMore(id)}>
          {t.browse.seeAll}
          <Icon name="next" />
        </button>
      </header>
      {notice && (
        <p className="row-message" role="status">
          {notice}
        </p>
      )}
      <ul className="row-scroll">
        {list.map((item, index) => {
          const Box = item.open ? 'button' : 'div';
          const press = item.open ? { type: 'button', onClick: () => onOpen(id, item, index) } : {};
          return (
            <li key={item.id}>
              <Box className="row-card" {...press}>
                <Thumb photo={item.photo} className="row-photo">
                  {item.sun && (
                    <span className="browse-sun" role="img" aria-label={t.tags.sunriseSunset}>
                      {item.sun.map((name) => (
                        <Icon key={name} name={name} size={20} />
                      ))}
                    </span>
                  )}
                  {item.badge && <span className="browse-badge">{item.badge}</span>}
                </Thumb>
                <span className="row-name" lang={item.nameLang}>
                  {item.name}
                </span>
                {item.koName && (
                  <span className="ko-name" lang="ko">
                    {item.koName}
                  </span>
                )}
                <span className="row-sub">{item.sub ?? item.meta}</span>
              </Box>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function BrowseScreen({ lang, t, theme, onLearn, anchor }) {
  const here = useCurrentLocation();
  const { nameOf } = useNames();
  const [tabId, setTabId] = useState(browseTabs[0].id);
  const [map, setMap] = useState(null); // 지도 화면: { button, initialPage?, initialOlleId? }
  const [selected, setSelected] = useState(null); // 상세를 연 카드
  const tab = browseTabs.find((item) => item.id === tabId);
  const close = () => setSelected(null);

  // "이런 곳이에요"의 "근처 보기 ›": 그 장소를 기준점으로, 관광지와 식당·카페를 섞어 거리순으로
  if (anchor) {
    return (
      <BrowseMapScreen
        key={anchor.name}
        button="around"
        anchor={anchor}
        title={t.nav.browse}
        backLabel={nameOf(anchor.name)}
        onBack={() => onLearn(anchor)}
        onLearn={onLearn}
        lang={lang}
        t={t}
        theme={theme}
      />
    );
  }

  if (map) {
    return (
      <BrowseMapScreen
        {...map}
        title={rowTitle(map.button, t)}
        backLabel={t.browse.groups[tabId]}
        onBack={() => setMap(null)}
        onLearn={onLearn}
        lang={lang}
        t={t}
        theme={theme}
      />
    );
  }

  // 올레 카드는 지도 화면에서 그 구간을 바로 보여준다
  const open = (id, item, index) => {
    if (item.open.type === 'olle') setMap({ button: id, initialPage: Math.floor(index / PAGE_SIZE), initialOlleId: item.id });
    else setSelected(item);
  };

  return (
    <div className="browse-home">
      <div className="browse-top">
        {browseTabs.map(({ id }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tabId === id}
            onClick={() => {
              setTabId(id);
              close();
            }}
          >
            {t.browse.groups[id]}
          </button>
        ))}
      </div>
      <div className="browse-rows" key={tabId}>
        {tab.rows.map((id) => (
          <Row key={id} id={id} lang={lang} t={t} here={here} onMore={(button) => setMap({ button })} onOpen={open} />
        ))}
        {/* 사진 출처는 카드마다 달지 않고 여기 한 번만 */}
        <p className="photo-source">{t.events.allPhotoCredit}</p>
      </div>

      {selected && (
        <>
          <button type="button" className="overlay-backdrop" aria-label={t.events.close} onClick={close} />
          <div className="browse-overlay">
            {selected.open.type === 'event' ? (
              <EventDetail event={selected.open.data} lang={lang} t={t} onClose={close} />
            ) : (
              <PlacePanel place={selected.open.data} t={t} onClose={close} onLearn={onLearn} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
