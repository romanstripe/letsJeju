import { useEffect, useLayoutEffect, useState } from 'react';
import { DEFAULT_LANG, LANGS, messages } from './i18n/index.js';
import Icon from './components/Icon.jsx';
import { MapSwitch } from './mapSwitch.js';
import { MyCourse, useMyCourse } from './myCourse.js';
import { useCurrentLocation } from './location.js';
import CourseNotice from './components/CourseNotice.jsx';
import { load, save } from './storage.js';
import { useWakeLock } from './useWakeLock.js';
import { NamesProvider } from './names/NamesProvider.jsx';
import LanguageScreen from './screens/LanguageScreen.jsx';
import HereScreen from './screens/HereScreen.jsx';
import CourseScreen from './screens/CourseScreen.jsx';
import BrowseScreen from './screens/BrowseScreen.jsx';
import LogScreen from './screens/LogScreen.jsx';
import TranslateScreen from './screens/TranslateScreen.jsx';
import SideNav from './components/SideNav.jsx';
import MiniPlayer from './components/MiniPlayer.jsx';
import { NarrationProvider } from './narrationPlayer.jsx';

// 번역에서 승객이 고를 수 있는 언어 (기사님은 한국어)
const PASSENGER_LANGS = ['en', 'ja', 'zh-CN', 'zh-TW'];

export default function App() {
  useWakeLock(); // 앱이 켜져 있는 동안 화면이 꺼지지 않게
  const [lang, setLang] = useState(() => {
    const saved = load('lang');
    return LANGS.includes(saved) ? saved : null;
  });
  const [theme, setTheme] = useState(() => (load('themeChoice') === 'dark' ? 'dark' : 'light'));
  const [tab, setTab] = useState('here');
  const [choosing, setChoosing] = useState(false);
  const [mapOn, setMapOn] = useState(() => load('mapChoice') !== 'off');
  const [passengerChoice, setPassengerChoice] = useState(null);

  const myCourse = useMyCourse(useCurrentLocation());

  const current = lang ?? DEFAULT_LANG;
  const t = messages[current];

  useEffect(() => {
    document.documentElement.lang = current;
    document.title = t.app.name;
  }, [current, t]);

  // 지도 마커가 CSS 색을 읽기 전에 적용되어야 해서 useLayoutEffect
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function chooseLanguage(code) {
    setLang(code);
    save('lang', code);
    setTab('here');
    setPassengerChoice(null);
    setChoosing(false);
  }

  if (!lang || choosing) {
    return (
      <div className="stage">
        <LanguageScreen current={current} onChoose={chooseLanguage} />
      </div>
    );
  }

  // 직접 누른 경우에만 저장한다. 안 눌렀으면 기본값(라이트)
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    save('themeChoice', next);
  };
  const toggleMap = () => {
    setMapOn(!mapOn);
    save('mapChoice', mapOn ? 'off' : 'on');
  };

  // 화면 언어가 한국어면 승객은 영어부터
  const passenger = passengerChoice ?? (PASSENGER_LANGS.includes(lang) ? lang : 'en');
  const passengerButton = (
    <button
      type="button"
      className="pill-button"
      aria-label={t.translate.switchLang}
      onClick={() => setPassengerChoice(PASSENGER_LANGS[(PASSENGER_LANGS.indexOf(passenger) + 1) % PASSENGER_LANGS.length])}
    >
      {messages[passenger].nativeName}
      <Icon name="swap" size={18} />
      {messages.ko.nativeName}
    </button>
  );

  return (
    <div className="stage">
      <NamesProvider lang={lang}>
      <MapSwitch value={{ on: mapOn, offText: t.header.mapDisabled }}>
        <MyCourse value={myCourse.actions}>
          <NarrationProvider>
          <div className="shell">
            <SideNav
              t={t}
              tab={tab}
              onSelect={setTab}
              mapOn={mapOn}
              onToggleMap={toggleMap}
              onToggleTheme={toggleTheme}
              onChangeLanguage={() => setChoosing(true)}
            />
            <main className="content">
              {/* 번역 화면만 제목과 승객 언어 버튼이 위에 있다 */}
              {tab === 'translate' && (
                <header className="translate-bar">
                  <h1>{t.translate.title}</h1>
                  {passengerButton}
                </header>
              )}
              {tab === 'here' ? (
                <HereScreen t={t} theme={theme} />
              ) : tab === 'course' ? (
                <CourseScreen lang={lang} t={t} theme={theme} />
              ) : tab === 'browse' ? (
                <BrowseScreen lang={lang} t={t} theme={theme} />
              ) : tab === 'log' ? (
                <LogScreen t={t} theme={theme} />
              ) : (
                <TranslateScreen key={passenger} passenger={passenger} />
              )}
              {/* 지금 여기에는 큰 재생기가 있으므로 다른 화면에서만 */}
              {tab !== 'here' && <MiniPlayer t={t} onOpen={() => setTab('here')} />}
            </main>
            <CourseNotice course={myCourse} t={t} onGo={tab === 'here' ? undefined : () => setTab('here')} />
          </div>
          </NarrationProvider>
        </MyCourse>
      </MapSwitch>
      </NamesProvider>
    </div>
  );
}
