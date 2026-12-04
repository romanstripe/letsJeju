// 택시 한 번의 흐름: 어느 화면인지, 목적지, 도착했는지. 피처드는 주소(/featured/<id>)도 같이 바꾼다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ARRIVAL_RADIUS_M } from './app/config.js';
import { destinationFromName, meters } from './destination.js';
import { featuredPage } from './features/featured/featuredData.js';
import { useCurrentLocation } from './location.js';

const featuredInPath = () => window.location.pathname.match(/^\/featured\/([a-z0-9-]+)\/?$/)?.[1] ?? null;

export function useTrip() {
  const [featuredId, setFeaturedId] = useState(featuredInPath);
  const [tab, setTab] = useState(() => (featuredInPath() ? 'featured' : 'here'));
  const [destination, setDestination] = useState(() => {
    const page = featuredPage(featuredInPath());
    return page ? destinationFromName(page.name) : null;
  });
  const [arrived, setArrived] = useState(false);
  const back = useRef('here'); // 피처드를 닫으면 돌아갈 화면
  const here = useCurrentLocation();
  const before = useRef(here);

  // 위치가 목적지 안으로 들어오면 도착. 목적지를 고르는 것만으로는 도착이 아니다
  useEffect(() => {
    if (before.current === here) return;
    before.current = here;
    if (destination?.lat && !arrived && meters(here, destination) <= ARRIVAL_RADIUS_M) {
      setArrived(true);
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

  const choose = useCallback((next) => {
    setDestination(next);
    setArrived(false);
    setTab('here');
  }, []);
  const reset = useCallback(() => choose(null), [choose]);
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

  return { tab, setTab, destination, arrived, featuredId, choose, arrive, openFeatured, closeFeatured, reset };
}
