// 택시 한 번의 흐름: 어느 화면인지, "더 알아보기"에서 열어 본 장소.
// 장소를 누르는 것만으로 목적지가 정해지지 않는다. 코스는 "나의 코스에 추가"로만 바뀐다.
// 피처드는 주소(/featured/<id>)도 같이 바꾼다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { TAXI_SCREENS } from './app/config.js';
import { destinationFromName } from './destination.js';
import { featuredPage, findFeatured } from './features/featured/featuredData.js';

const HOME = TAXI_SCREENS ? 'search' : 'here'; // 처음 화면

const featuredInPath = () => window.location.pathname.match(/^\/featured\/([a-z0-9-]+)\/?$/)?.[1] ?? null;

export function useTrip() {
  const [featuredId, setFeaturedId] = useState(featuredInPath);
  const [tab, setTab] = useState(() => (featuredInPath() ? 'featured' : HOME));
  // "이런 곳이에요"를 열어 본 장소 { name, lat, lng, photo, placeId? }
  const [viewed, setViewed] = useState(() => {
    const page = featuredPage(featuredInPath());
    return page ? destinationFromName(page.name) : null;
  });
  // 더 알아보기 첫 화면에서 미리보기로 연 피처드 장소 id. 이야기를 듣다 닫으면 미리보기로 돌아오게 여기 둔다
  const [previewId, setPreviewId] = useState(null);
  // 근처 보기 지도의 기준점으로 삼은 장소. "이런 곳이에요"의 "근처 보기 ›"로 들어왔을 때만 있다
  const [anchor, setAnchor] = useState(null);
  const back = useRef('here'); // 피처드를 닫으면 돌아갈 화면

  useEffect(() => {
    const path = tab === 'featured' ? `/featured/${featuredId}` : '/';
    if (window.location.pathname.replace(/(.)\/$/, '$1') !== path) window.history.pushState(null, '', path);
  }, [tab, featuredId]);

  useEffect(() => {
    const onPop = () => {
      const id = featuredInPath();
      if (id) setFeaturedId(id);
      setTab(id ? 'featured' : back.current);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // 왼쪽 메뉴로 옮기면 열어 본 장소와 미리보기는 닫는다
  const select = useCallback((id) => {
    setViewed(null);
    setAnchor(null);
    setPreviewId(null);
    setTab(id);
  }, []);
  // 그 장소의 "이런 곳이에요"를 더 알아보기에서 연다
  const view = useCallback((place) => {
    setAnchor(null);
    setViewed(place);
    setTab('here');
  }, []);
  // 그 장소 주변을 근처 보기 지도로
  const openNearby = useCallback((place) => {
    setAnchor(place);
    setTab('browse');
  }, []);
  // 다음 승객: 처음 화면으로
  const reset = useCallback(() => {
    setViewed(null);
    setAnchor(null);
    setPreviewId(null);
    setTab(HOME);
  }, []);
  const openFeatured = useCallback(
    (id) => {
      if (tab !== 'featured') back.current = tab;
      setFeaturedId(id);
      setTab('featured');
    },
    [tab],
  );
  const closeFeatured = useCallback(() => setTab(back.current), []);
  // 이야기를 끝까지 보면 그 장소의 "이런 곳이에요"로
  const finishFeatured = useCallback(() => {
    const name = featuredPage(featuredId).name;
    setViewed((old) => (old && findFeatured(old)?.id === featuredId ? old : destinationFromName(name)));
    setTab('here');
  }, [featuredId]);

  return { tab, select, viewed, anchor, openNearby, previewId, setPreviewId, featuredId, view, openFeatured, closeFeatured, finishFeatured, reset };
}
