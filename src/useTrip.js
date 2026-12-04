// 택시 한 번의 흐름: 어느 화면인지, 목적지, 도착했는지, 설명만 열어 본 장소.
// 피처드는 주소(/featured/<id>)도 같이 바꾼다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ARRIVAL_RADIUS_M, TAXI_SCREENS } from './app/config.js';
import { destinationFromName, meters } from './destination.js';
import { featuredPage, findFeatured } from './features/featured/featuredData.js';
import { useCurrentLocation } from './location.js';

const HOME = TAXI_SCREENS ? 'search' : 'here'; // 처음 화면

const featuredInPath = () => window.location.pathname.match(/^\/featured\/([a-z0-9-]+)\/?$/)?.[1] ?? null;

export function useTrip() {
  const [featuredId, setFeaturedId] = useState(featuredInPath);
  const [tab, setTab] = useState(() => (featuredInPath() ? 'featured' : HOME));
  const [destination, setDestination] = useState(() => {
    const page = featuredPage(featuredInPath());
    return page ? destinationFromName(page.name) : null;
  });
  const [arrived, setArrived] = useState(false);
  const [viewed, setViewed] = useState(null); // 설명만 보는 장소 { ..., from: 돌아갈 화면 }. 목적지는 바꾸지 않는다
  const back = useRef('here'); // 피처드를 닫으면 돌아갈 화면
  const here = useCurrentLocation();
  const before = useRef(here);

  // 위치가 목적지 안으로 들어오면 도착. 목적지를 고르는 것만으로는 도착이 아니다
  useEffect(() => {
    if (before.current === here) return;
    before.current = here;
    if (destination?.lat && !arrived && meters(here, destination) <= ARRIVAL_RADIUS_M) {
      setArrived(true);
      setViewed(null);
      setTab('here');
    }
  }, [here, destination, arrived]);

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

  // 왼쪽 메뉴로 옮기면 열어 본 장소는 닫는다
  const select = useCallback((id) => {
    setViewed(null);
    setTab(id);
  }, []);
  const view = useCallback((place) => {
    setViewed({ ...place, from: 'myCourse' });
    setTab('here');
  }, []);
  const choose = useCallback((next) => {
    setViewed(null);
    setDestination(next);
    setArrived(false);
    setTab('here');
  }, []);
  // 목적지를 비우고 "어디로 가세요?" 로
  const reset = useCallback(() => {
    setViewed(null);
    setDestination(null);
    setArrived(false);
    setTab(HOME);
  }, []);
  const arrive = useCallback(() => setArrived(true), []);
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
    const isIt = (place) => Boolean(place) && findFeatured(place)?.id === featuredId;
    if (arrived && isIt(destination)) setViewed(null); // 도착한 목적지면 도착 화면이 그 화면
    else if (!isIt(viewed)) setViewed({ ...destinationFromName(name), from: viewed?.from ?? back.current });
    setTab('here');
  }, [featuredId, arrived, destination, viewed]);

  return { tab, select, destination, arrived, viewed, featuredId, view, choose, arrive, openFeatured, closeFeatured, finishFeatured, reset };
}
