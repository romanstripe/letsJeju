import { useEffect, useState } from 'react';
import { SHOW_COURSE } from '../app/config.js';
import Icon from './Icon.jsx';

// 왼쪽 메뉴: 시계, 화면 3개, 아래에 번역과 설정. 모든 화면 공통 (design/navi 35~41 시안).
const TABS = ['here', 'myCourse', 'course', 'browse'].filter((id) => SHOW_COURSE || id !== 'course');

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
        <Item key={id} icon={id === 'myCourse' ? 'course' : id} label={t.nav[id]} active={tab === id} onClick={() => onSelect(id)} />
      ))}
      <span className="side-space" />
      <Item icon="map" label={mapOn ? h.mapOn : h.mapOff} aria-pressed={mapOn} onClick={onToggleMap} />
      <Item icon="brightness" label={t.nav.theme} aria-label={h.toggleTheme} onClick={onToggleTheme} />
      <Item icon="globe" label={t.nav.language} aria-label={`${h.changeLanguage}: ${t.nativeName}`} onClick={onChangeLanguage} />
      <Item icon="translate" label={t.nav.translate} active={tab === 'translate'} onClick={() => onSelect('translate')} />
    </nav>
  );
}
