// 근처에 가면 자동 재생: 현재 위치가 이야기(피처드)가 있는 곳의 STORY_RADIUS_M 안으로 들어오면 그 이야기를 튼다.
// 어느 화면에 있든 재생하고, 화면은 바꾸지 않는다 (아래 막대가 뜬다).
// 같은 곳은 한 번만: 자동이든 직접 틀었든 한 번 튼 곳은 다시 틀지 않는다.
// 언어 고르기로 돌아가면(다음 승객) 이 기억도 함께 사라진다.
import { useContext, useEffect, useRef } from 'react';
import { STORY_RADIUS_M } from '../../app/config.js';
import { meters } from '../../destination.js';
import { useCurrentLocation } from '../../location.js';
import { featured } from './featuredData.js';
import { Story } from './storyPlayer.jsx';

export default function NearbyStory() {
  const story = useContext(Story);
  const here = useCurrentLocation();
  const played = useRef(new Set()); // 이미 튼 장소 id
  const open = useRef(story.open);
  open.current = story.open;

  useEffect(() => {
    if (story.id) played.current.add(story.id);
  }, [story.id]);

  useEffect(() => {
    const near = featured
      .filter((place) => !played.current.has(place.id) && meters(here, place) <= STORY_RADIUS_M)
      .sort((a, b) => meters(here, a) - meters(here, b))[0];
    if (!near) return;
    played.current.add(near.id);
    open.current(near.id);
  }, [here]);

  return null;
}
