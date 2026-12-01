import { useContext } from 'react';
import { useNames } from '../names/NamesProvider.jsx';
import { Narration } from '../narrationPlayer.jsx';
import Icon from './Icon.jsx';

// "지금 여기"의 설명. 재생은 앱의 재생기(narrationPlayer)가 한다.
export default function NarrationCard({ place, t }) {
  const h = t.here;
  const player = useContext(Narration);
  const { lang, nameOf, koLine } = useNames();
  const loaded = player.id === place.id;
  const status = loaded ? player.status : 'ready';
  const playing = status === 'playing';

  return (
    <section className="narration">
      <div className="narration-photo">
        <img src={place.photo} alt="" />
      </div>
      <p className="narration-caption" role="status">
        {h.status[status]}, {h.voice}
      </p>
      <div className="narration-name">
        <h2 className="narration-title" lang={lang}>
          {nameOf(place.name)}
        </h2>
        {koLine(place.name) && (
          <p className="ko-name" lang="ko">
            {place.name}
          </p>
        )}
      </div>
      <div className="narration-player">
        <button type="button" className="play-button" aria-label={playing ? h.pause : h.play} onClick={() => player.toggle(place.id)}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <span className="progress-track">
          <span className="progress-fill" style={{ width: `${loaded ? player.progress * 100 : 0}%` }} />
        </span>
      </div>
    </section>
  );
}
