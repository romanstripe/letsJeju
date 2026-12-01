import { useContext } from 'react';
import { narrations } from '../data/narrations.js';
import { useNames } from '../names/NamesProvider.jsx';
import { Narration } from '../narrationPlayer.jsx';
import Icon from './Icon.jsx';

// 다른 화면 아래의 재생 막대. 설명을 듣는 중이거나 잠시 멈춘 동안 보인다.
export default function MiniPlayer({ t, onOpen }) {
  const h = t.here;
  const player = useContext(Narration);
  const { lang, nameOf } = useNames();
  const place = narrations.find((item) => item.id === player.id);
  if (!place || !['playing', 'paused'].includes(player.status)) return null;
  const playing = player.status === 'playing';

  return (
    <div className="mini-player">
      {/* 누르면 "지금 여기"로 */}
      <button type="button" className="mini-info" onClick={onOpen}>
        <img src={place.photo} alt="" />
        <span>
          <b lang={lang}>{nameOf(place.name)}</b> {h.status[player.status]}
        </span>
      </button>
      <button type="button" className="mini-toggle" aria-label={playing ? h.pause : h.play} onClick={() => player.toggle(place.id)}>
        <Icon name={playing ? 'pause' : 'play'} />
      </button>
      <span className="mini-progress" style={{ width: `${player.progress * 100}%` }} />
    </div>
  );
}
