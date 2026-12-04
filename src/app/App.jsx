import { useEffect, useLayoutEffect, useState } from 'react';
import { DEFAULT_LANG, LANGS, messages } from '../i18n/index.js';
import Icon from '../components/Icon.jsx';
import { MapSwitch } from '../mapSwitch.js';
import { MyCourse, useMyCourse } from '../myCourse.js';
import { useCurrentLocation } from '../location.js';
import CourseNotice from '../components/CourseNotice.jsx';
import { load, save } from '../storage.js';
import { useWakeLock } from '../useWakeLock.js';
import { NamesProvider } from '../names/NamesProvider.jsx';
import LanguageScreen from '../screens/LanguageScreen.jsx';
import HereScreen from '../screens/HereScreen.jsx';
import CourseScreen from '../features/course/CourseScreen.jsx';
import BrowseScreen from '../screens/BrowseScreen.jsx';
import LogScreen from '../features/trip-log/LogScreen.jsx';
import TranslateScreen from '../screens/TranslateScreen.jsx';
import SideNav from '../components/SideNav.jsx';
import { TAXI_SCREENS } from './config.js';
import MiniPlayer from '../components/MiniPlayer.jsx';
import { NarrationProvider } from '../narrationPlayer.jsx';
import StartScreen from '../screens/StartScreen.jsx';
import DestinationScreen from '../screens/DestinationScreen.jsx';
import ArrivalScreen from '../screens/ArrivalScreen.jsx';
import MyCourseScreen from '../screens/MyCourseScreen.jsx';
import taxiMessages from '../i18n/taxi.js';
import FeaturedPage from '../features/featured/FeaturedPage.jsx';
import StoryBar from '../features/featured/StoryBar.jsx';
import { StoryProvider } from '../features/featured/storyPlayer.jsx';
import { useTrip } from '../useTrip.js';

// 번역에서 승객이 고를 수 있는 언어 (기사님은 한국어)
const PASSENGER_LANGS = ['en', 'ja', 'zh-CN', 'zh-TW'];

export default function App() {
  useWakeLock(); // 앱이 켜져 있는 동안 화면이 꺼지지 않게
  const [lang, setLang] = useState(() => {
    const saved = load('lang');
    return LANGS.includes(saved) ? saved : null;
  });
  const [theme, setTheme] = useState(() => (load('themeChoice') === 'dark' ? 'dark' : 'light'));
  const { tab, select, destination, arrived, viewed, featuredId, view, choose, arrive, openFeatured, closeFeatured, finishFeatured, reset } = useTrip();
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
    reset(); // 다음 승객은 목적지 고르기부터
    myCourse.close();
    setPassengerChoice(null);
    setChoosing(false);
  }

  // 피처드 주소(/featured/<id>)로 바로 열면 언어를 고르기 전에도 보여준다
  if ((!lang && tab !== 'featured') || choosing) {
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
      <NamesProvider lang={current}>
      <MapSwitch value={{ on: mapOn, offText: t.header.mapDisabled }}>
        <MyCourse value={myCourse.actions}>
          <NarrationProvider>
          <StoryProvider lang={current}>
          <div className="shell">
            <SideNav
              t={t}
              tab={tab === 'featured' ? 'here' : tab}
              onSelect={select}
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
              {tab === 'featured' ? (
                <FeaturedPage key={featuredId} id={featuredId} lang={current} onClose={closeFeatured} onFinish={finishFeatured} />
              ) : tab === 'search' ? (
                <StartScreen lang={current} onChoose={choose} />
              ) : tab === 'myCourse' ? (
                <MyCourseScreen t={t} theme={theme} onOpen={view} onSearch={() => select('search')} />
              ) : tab === 'here' && !TAXI_SCREENS ? (
                <HereScreen t={t} theme={theme} />
              ) : tab === 'here' && viewed ? (
                <ArrivalScreen
                  key={viewed.name}
                  lang={current}
                  destination={viewed}
                  onChoose={choose}
                  backText={
                    viewed.from === 'myCourse'
                      ? taxiMessages[current].arrival.backToCourse
                      : taxiMessages[current].arrival[destination ? 'backToTrip' : 'toSearch']
                  }
                  onBack={() => select(viewed.from === 'myCourse' ? 'myCourse' : destination ? 'here' : 'search')}
                  onFeatured={openFeatured}
                />
              ) : tab === 'here' && !destination ? (
                <div className="trip-empty">
                  <p>{taxiMessages[current].trip.none}</p>
                  <button type="button" className="taxi-button" onClick={() => select('search')}>
                    {taxiMessages[current].trip.pick}
                  </button>
                </div>
              ) : tab === 'here' && arrived ? (
                <ArrivalScreen lang={current} destination={destination} onChoose={choose} onReset={reset} />
              ) : tab === 'here' ? (
                <DestinationScreen
                  lang={current}
                  t={t}
                  theme={theme}
                  destination={destination}
                  onArrive={arrive}
                  onFeatured={openFeatured}
                  onAdd={myCourse.addDestination}
                  onReset={reset}
                />
              ) : tab === 'course' ? (
                <CourseScreen lang={lang} t={t} theme={theme} />
              ) : tab === 'browse' ? (
                <BrowseScreen lang={lang} t={t} theme={theme} />
              ) : tab === 'log' ? (
                <LogScreen t={t} theme={theme} />
              ) : (
                <TranslateScreen key={passenger} passenger={passenger} />
              )}
              {/* 피처드를 내려도 이야기는 계속 나오고, 어느 화면에서나 아래 막대로 끈다 */}
              {tab !== 'featured' && <StoryBar lang={current} t={t} onOpen={openFeatured} />}
              {/* 예전 설명의 재생 막대는 예전 "지금 여기"를 켰을 때만 */}
              {!TAXI_SCREENS && tab !== 'here' && <MiniPlayer t={t} onOpen={() => select('here')} />}
            </main>
            <CourseNotice course={myCourse} t={t} onGo={tab === 'myCourse' ? undefined : () => select('myCourse')} />
          </div>
          </StoryProvider>
          </NarrationProvider>
        </MyCourse>
      </MapSwitch>
      </NamesProvider>
    </div>
  );
}
