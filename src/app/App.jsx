// 앱 전체: 언어, 밝기, 지도 켬/끔을 들고 있고, 왼쪽 메뉴(SideNav)와 화면 하나를 그린다.
// 어느 화면인지는 useTrip 의 tab 이 정한다.
//   search    검색하기 (StartScreen). 처음 화면
//   myCourse  나의 코스 (MyCourseScreen)
//   browse    근처 보기 (BrowseScreen). "전체 보기"나 anchor 가 있으면 그 안에서 지도 화면(BrowseMapScreen)
//   learn     더 알아보기 (LearnScreen). 장소를 열어 봤으면(viewed) "이런 곳이에요"(ArrivalScreen)
//   featured  이야기 전체 화면 (FeaturedPage). 주소도 /featured/<id> 로 바뀐다
//   translate 번역 (TranslateScreen)
//   course    추천 코스 (CourseScreen). config.js SHOW_COURSE 가 false 라 메뉴에는 없다
// 이야기 음성은 StoryProvider 하나가 틀어서 화면을 옮겨도 끊기지 않는다.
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
import CourseScreen from '../features/course/CourseScreen.jsx';
import BrowseScreen from '../screens/BrowseScreen.jsx';
import TranslateScreen from '../screens/TranslateScreen.jsx';
import SideNav from '../components/SideNav.jsx';
import { DEBUG } from './config.js';
import StartScreen from '../screens/StartScreen.jsx';
import ArrivalScreen from '../screens/ArrivalScreen.jsx';
import LearnScreen from '../screens/LearnScreen.jsx';
import MyCourseScreen from '../screens/MyCourseScreen.jsx';
import FeaturedPage from '../features/featured/FeaturedPage.jsx';
import StoryBar from '../features/featured/StoryBar.jsx';
import NearbyStory from '../features/featured/NearbyStory.jsx';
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
  const { tab, select, viewed, anchor, openNearby, previewId, setPreviewId, featuredId, view, openFeatured, closeFeatured, finishFeatured, reset } = useTrip();
  const [choosing, setChoosing] = useState(false);
  // 지도 켬/끔 버튼은 ?debug 일 때만 보인다. 버튼이 없을 때는 예전에 꺼 둔 값이 있어도 지도를 켠다
  const [mapOn, setMapOn] = useState(() => !DEBUG || load('mapChoice') !== 'off');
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
    reset(); // 다음 승객은 처음 화면부터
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
          <StoryProvider lang={current}>
          <NearbyStory />
          <div className="shell">
            <SideNav
              t={t}
              tab={tab === 'featured' ? 'learn' : tab}
              onSelect={select}
              mapOn={mapOn}
              onToggleMap={DEBUG ? toggleMap : null}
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
                <StartScreen lang={current} onChoose={view} onBrowse={() => select('browse')} />
              ) : tab === 'myCourse' ? (
                <MyCourseScreen t={t} theme={theme} onOpen={view} onSearch={() => select('search')} />
              ) : tab === 'learn' && viewed ? (
                <ArrivalScreen
                  key={viewed.name}
                  lang={current}
                  destination={viewed}
                  onChoose={view}
                  onNearby={openNearby}
                  onFeatured={openFeatured}
                  onMyCourse={() => select('myCourse')}
                />
              ) : tab === 'learn' ? (
                <LearnScreen lang={current} t={t} theme={theme} previewId={previewId} onPreview={setPreviewId} onStory={openFeatured} onLearn={view} />
              ) : tab === 'course' ? (
                <CourseScreen lang={lang} t={t} theme={theme} />
              ) : tab === 'browse' ? (
                <BrowseScreen lang={lang} t={t} theme={theme} onLearn={view} anchor={anchor} />
              ) : (
                <TranslateScreen key={passenger} passenger={passenger} />
              )}
              {/* 피처드를 내리거나 근처에 가서 자동으로 틀어도 이야기는 계속 나오고, 어느 화면에서나 아래 막대로 끈다 */}
              {tab !== 'featured' && <StoryBar lang={current} t={t} onOpen={openFeatured} />}
            </main>
            <CourseNotice course={myCourse} t={t} onGo={tab === 'myCourse' ? undefined : () => select('myCourse')} />
          </div>
          </StoryProvider>
        </MyCourse>
      </MapSwitch>
      </NamesProvider>
    </div>
  );
}
