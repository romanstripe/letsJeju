// 피처드 이야기 재생기. 앱에 하나만 두어서 피처드를 닫고 다른 화면에 가도 계속 나온다.
// 구간이 끝나면 다음 구간을 잇는다. 언어 고르기로 돌아가면(다음 승객) 함께 사라져 멈춘다.
import { createContext, useRef, useState } from 'react';
import { featuredAudio, featuredPage } from './featuredData.js';

export const Story = createContext(null);

const EMPTY = { id: null, index: 0, playing: false, ended: false, failed: false, progress: 0 };

export function StoryProvider({ children, lang }) {
  const audio = useRef(null);
  const now = useRef(EMPTY); // 지금 불러온 곳과 구간 (그리기 전에도 바로 읽으려고)
  const [state, setState] = useState(EMPTY);
  const update = (changes) => {
    now.current = { ...now.current, ...changes };
    setState(now.current);
  };

  const start = () =>
    audio.current.play().catch((err) => {
      // 빨리 넘기면 앞의 재생이 취소되고, 주소로 바로 열면 누르기 전 자동 재생이 막힌다
      if (!['AbortError', 'NotAllowedError'].includes(err.name)) console.error(err.message);
    });

  function load(id, index, play) {
    const page = featuredPage(id);
    if (!page?.parts[index]) return;
    audio.current.src = featuredAudio(page.parts[index], lang);
    update({ ...EMPTY, id, index, playing: play && now.current.playing });
    if (play) start();
  }

  // 같은 이야기를 이미 불러왔으면 그대로 둔다
  const open = (id) => now.current.id !== id && load(id, 0, true);
  const go = (index, play = now.current.playing) => load(now.current.id, index, play);
  const isLast = () => now.current.index === featuredPage(now.current.id).parts.length - 1;

  function toggle() {
    if (!audio.current.paused) audio.current.pause();
    else if (now.current.ended && isLast()) load(now.current.id, 0, true);
    else {
      if (now.current.failed) {
        audio.current.load(); // 다시 받아 본다
        update({ failed: false });
      }
      start();
    }
  }

  function stop() {
    audio.current.pause();
    audio.current.removeAttribute('src');
    audio.current.load();
    update(EMPTY);
  }

  return (
    <Story value={{ ...state, open, go, toggle, stop }}>
      <audio
        ref={audio}
        className="story-audio"
        preload="auto"
        onPlay={() => update({ playing: true, ended: false })}
        onPause={() => update({ playing: false })}
        onEnded={() => (isLast() ? update({ playing: false, ended: true }) : load(now.current.id, now.current.index + 1, true))}
        onTimeUpdate={({ currentTarget: a }) => update({ progress: a.duration ? a.currentTime / a.duration : 0 })}
        onError={() => now.current.id && update({ failed: true, playing: false })}
      />
      {children}
    </Story>
  );
}
