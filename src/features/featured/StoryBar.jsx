// 피처드를 닫은 뒤 다른 화면 아래에 보이는 이야기 재생 막대. 누르면 다시 크게 보고, X 로 끈다.
import { useContext } from 'react';
import Icon from '../../components/Icon.jsx';
import taxiMessages from '../../i18n/taxi.js';
import { useNames } from '../../names/NamesProvider.jsx';
import { featuredPage, featuredPhoto } from './featuredData.js';
import { Story } from './storyPlayer.jsx';

export default function StoryBar({ lang, t, onOpen }) {
  const story = useContext(Story);
  const { nameOf } = useNames();
  const page = story.id && featuredPage(story.id);
  if (!page) return null;
  const text = taxiMessages[lang];
  const status = story.failed ? 'error' : story.playing ? 'playing' : story.ended ? 'ended' : 'paused';
  const done = (story.index + story.progress) / page.parts.length;

  return (
    <div className="mini-player">
      <button type="button" className="mini-info" onClick={() => onOpen(story.id)}>
        <img src={featuredPhoto(page, story.index).url} alt="" referrerPolicy="no-referrer" />
        <span>
          <b lang={lang}>{nameOf(page.name)}</b> {t.here.status[status]}, {story.index + 1} / {page.parts.length}
        </span>
      </button>
      <button type="button" className="mini-toggle" aria-label={story.playing ? text.pause : text.play} onClick={story.toggle}>
        <Icon name={story.playing ? 'pause' : 'play'} />
      </button>
      <button type="button" className="mini-toggle" aria-label={text.stop} onClick={story.stop}>
        <Icon name="close" />
      </button>
      <span className="mini-progress" style={{ width: `${done * 100}%` }} />
    </div>
  );
}
