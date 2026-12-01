// 설명 음성 재생기. 화면을 옮겨도 끊기지 않게 앱에 하나만 둔다.
// 언어 고르기로 돌아가면(다음 승객) 함께 사라져 멈춘다.
import { createContext, useCallback, useRef, useState } from 'react';
import { narrations } from './data/narrations.js';

export const Narration = createContext(null);

export function NarrationProvider({ children }) {
  const audio = useRef(null);
  const [id, setId] = useState(null); // 불러온 장소. 아직 없으면 null
  const [status, setStatus] = useState('ready');
  const [progress, setProgress] = useState(0); // 0~1

  // 실패하면 onError 가 알리거나, 멈춘 상태로 남는다
  const start = () => audio.current.play().catch((err) => console.error(err.message));

  // 다른 장소면 처음부터 튼다. 같은 장소면 그대로 둔다.
  // 브라우저는 누르기 전의 자동 재생을 막으므로 누른 자리에서 바로 부른다.
  const play = useCallback((next) => {
    const place = narrations.find((item) => item.id === next);
    if (!place || audio.current.dataset.id === String(next)) return;
    audio.current.dataset.id = String(next);
    audio.current.src = place.audio;
    setId(next);
    setStatus('ready');
    setProgress(0);
    start();
  }, []);

  // 재생 버튼: 아직 안 불러온 장소면 틀고, 같은 장소면 멈춤과 이어 듣기
  function toggle(target) {
    if (audio.current.dataset.id !== String(target)) play(target);
    else if (!audio.current.paused) audio.current.pause();
    else {
      if (status === 'error') audio.current.load(); // 다시 받아 본다
      start();
    }
  }

  return (
    <Narration value={{ id, status, progress, play, toggle }}>
      <audio
        ref={audio}
        preload="metadata"
        onTimeUpdate={({ currentTarget: a }) => setProgress(a.duration ? a.currentTime / a.duration : 0)}
        onPlay={() => setStatus('playing')}
        onPause={({ currentTarget: a }) => setStatus(a.ended ? 'ended' : 'paused')}
        onEnded={() => setStatus('ended')}
        onError={() => setStatus('error')}
      />
      {children}
    </Narration>
  );
}
