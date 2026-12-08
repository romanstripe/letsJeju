import { useEffect, useState } from 'react';
import { SHOW_COURSE, TAXI_SCREENS } from '../app/config.js';
import Icon from './Icon.jsx';

// 왼쪽 메뉴: 시계, 화면들, 아래에 지도 켬/끔, 밝기, 언어, 번역. 모든 화면 공통.
const TABS = (TAXI_SCREENS ? ['search', 'myCourse', 'course', 'browse', 'here'] : ['here', 'myCourse', 'course', 'browse']).filter(
  (id) => SHOW_COURSE || id !== 'course',
);
const ICONS = { search: 'browse', here: 'here', myCourse: 'course', course: 'course', browse: 'map' };
// 택시 버전에서는 'here' 자리가 "더 알아보기"
const labelKey = (id) => (TAXI_SCREENS && id === 'here' ? 'learn' : id);

const timeInKorea = () =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());

function Clock() {
  const [time, setTime] = useState(timeInKorea);
  useEffect(() => {
    const timer = setInterval(() => setTime(timeInKorea()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <time className="side-clock">{time}</time>;
}

function Item({ icon, label, active, ...props }) {
  return (
    <button type="button" className="side-item" aria-current={active ? 'page' : undefined} {...props}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}

export default function SideNav({ t, tab, onSelect, mapOn, onToggleMap, onToggleTheme, onChangeLanguage }) {
  const h = t.header;
  return (
    <nav className="side-nav">
      <Clock />
      {TABS.map((id) => (
        <Item key={id} icon={ICONS[id]} label={t.nav[labelKey(id)]} active={tab === id} onClick={() => onSelect(id)} />
      ))}
      <span className="side-space" />
      <Item icon="map" label={mapOn ? h.mapOn : h.mapOff} aria-pressed={mapOn} onClick={onToggleMap} />
      <Item icon="brightness" label={t.nav.theme} aria-label={h.toggleTheme} onClick={onToggleTheme} />
      <Item icon="globe" label={t.nav.language} aria-label={`${h.changeLanguage}: ${t.nativeName}`} onClick={onChangeLanguage} />
      <Item icon="translate" label={t.nav.translate} active={tab === 'translate'} onClick={() => onSelect('translate')} />
    </nav>
  );
}
