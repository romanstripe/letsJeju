// 택시 승객용 피처드 화면 (design/navi 2). 사진을 크게 보여주고, 대본 구간마다 자막과 사진이 넘어간다.
// 소리는 앱의 이야기 재생기(storyPlayer)가 낸다. X 로 화면을 내려도 계속 나온다.
// 보는 중에 이야기가 끝나면 화면이 내려가고 그 장소의 "이런 곳이에요"가 이어서 나온다.
import { useContext, useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import taxiMessages from '../../i18n/taxi.js';
import { useNames } from '../../names/NamesProvider.jsx';
import { featuredAudio, featuredPage, featuredPhoto, featuredText } from './featuredData.js';
import { Story } from './storyPlayer.jsx';
import './featured.css';

// 일본어·중국어는 마침표(。) 뒤에 띄어쓰기가 없다
const splitSentences = (text) => text.match(/.+?(?:[.!?](?=\s|$)|[。！？]|$)/g).map((s) => s.trim()).filter(Boolean);

// 음성에는 문장 시각이 없어서 글자 수 비율로 지금 읽는 문장을 어림한다
function sentenceAt(sentences, progress) {
  const total = sentences.reduce((sum, s) => sum + s.length, 0);
  let passed = 0;
  const index = sentences.findIndex((s) => (passed += s.length) / total > progress);
  return sentences[index === -1 ? sentences.length - 1 : index];
}

export default function FeaturedPage({ id, lang, onClose, onFinish }) {
  const t = taxiMessages[lang];
  const page = featuredPage(id);
  if (!page) {
    return (
      <div className="featured featured-missing">
        <p>{t.missing}</p>
        <button type="button" className="taxi-button" onClick={onClose}>
          {t.close}
        </button>
      </div>
    );
  }
  return <Viewer id={id} page={page} t={t} onClose={onClose} onFinish={onFinish} />;
}

function Viewer({ id, page, t, onClose, onFinish }) {
  const story = useContext(Story);
  const { lang, nameOf } = useNames();
  const mine = story.id === id;
  const index = mine ? story.index : 0;
  const progress = mine ? story.progress : 0;
  const playing = mine && story.playing;
  const [closing, setClosing] = useState(false);
  const [finished, setFinished] = useState(false); // 끝까지 들어서 내려가는 중
  const ended = mine && story.ended;
  const wasEnded = useRef(ended); // 이미 끝난 이야기를 다시 연 것은 넘기지 않는다
  const [broken, setBroken] = useState(() => new Set()); // 열리지 않은 사진 주소
  // 겹쳐 놓은 사진: 앞 구간(아래)과 지금 구간(위에서 서서히 나타남)
  const [layers, setLayers] = useState(() => [{ key: 0, index }]);

  const last = page.parts.length - 1;
  const shown = featuredPhoto(page, layers.at(-1).index, broken);
  const caption = featuredText(page.parts[index], lang);

  // 들어오면 튼다. 이미 듣던 이야기면 그대로
  useEffect(() => {
    story.open(id);
  }, [id]);

  useEffect(() => {
    setLayers((old) => (old.at(-1).index === index ? old : [old.at(-1), { key: old.at(-1).key + 1, index }]));
  }, [index]);

  useEffect(() => {
    if (ended && !wasEnded.current) {
      setFinished(true);
      setClosing(true);
    }
    wasEnded.current = ended;
  }, [ended]);

  function skip() {
    setFinished(true);
    setClosing(true);
  }

  function leave() {
    if (!finished) return onClose();
    story.stop(); // 다 들었으니 아래 막대도 남기지 않는다
    onFinish();
  }

  // 다음 사진을 미리 받는다
  useEffect(() => {
    new Image().src = featuredPhoto(page, Math.min(index + 1, last), broken).url;
  }, [page, index, last, broken]);

  return (
    <div
      className={`featured${playing ? ' is-playing' : ''}${closing ? ' is-closing' : ''}`}
      // 아래로 내려간 뒤에 닫는다
      onAnimationEnd={(event) => closing && event.target === event.currentTarget && leave()}
    >
      {layers.map((layer) => {
        const { url } = featuredPhoto(page, layer.index, broken);
        return (
          <img
            key={layer.key}
            className="featured-photo"
            src={url}
            alt={page.parts[layer.index].scene}
            referrerPolicy="no-referrer"
            onError={() => setBroken((old) => new Set(old).add(url))}
          />
        );
      })}
      <div className="featured-shade" />
      {/* 화면을 세로로 3등분한 보이지 않는 터치 영역: 이전, 정지/재생, 다음 */}
      <div className="featured-zones">
        <button type="button" onClick={() => story.go(index - 1)} disabled={index === 0} aria-label={t.prev} />
        <button type="button" onClick={story.toggle} aria-label={playing ? t.pause : t.play} />
        <button type="button" onClick={() => story.go(index + 1)} disabled={index === last} aria-label={t.next} />
      </div>
      {!playing && (
        <span className="featured-paused" aria-hidden="true">
          <Icon name="play" size={48} />
        </span>
      )}

      <header className="featured-top">
        <ol className="featured-steps" aria-hidden="true">
          {page.parts.map((p, i) => (
            <li key={featuredAudio(p, lang) || i}>
              <span style={{ width: `${i < index ? 100 : i === index ? progress * 100 : 0}%` }} />
            </li>
          ))}
        </ol>
        <div className="featured-title">
          <h1 lang={lang}>{nameOf(page.name)}</h1>
          <span>
            {index + 1} / {page.parts.length}
          </span>
          <p className="featured-credit">
            {t.photo}: {shown.source}
          </p>
          <button type="button" aria-label={t.close} onClick={() => setClosing(true)}>
            <Icon name="close" size={36} />
          </button>
        </div>
      </header>

      <div className="featured-bottom">
        <div className="featured-story">
          {t.parts[index] && <p className="featured-label">{t.parts[index]}</p>}
          <p className="featured-caption" lang={caption.lang}>
            {sentenceAt(splitSentences(caption.text), progress)}
          </p>
          {mine && story.failed && <p className="featured-label">{t.error}</p>}
        </div>
        {/* 건너뛰기: 다 들은 것처럼 이야기를 끄고 그 장소의 "이런 곳이에요"로 */}
        <button type="button" className="featured-skip" onClick={skip}>
          {t.skip}
          <Icon name="next" size={20} />
        </button>
      </div>
    </div>
  );
}
