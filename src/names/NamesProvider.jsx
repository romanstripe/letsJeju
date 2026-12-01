// 장소 이름을 화면 언어로. 공식 이름(public/api-data/<언어>/names.json)이 있으면 쓰고 없으면 음역.
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { loadNames } from '../data/loadPlaces.js';
import { nameKey } from './nameKey.js';
import { transliterate } from './transliterate.js';

const Names = createContext({ lang: 'ko', nameOf: (ko) => ko, koLine: () => null, official: {} });

export function NamesProvider({ lang, children }) {
  const [official, setOfficial] = useState({});
  useEffect(() => {
    let cancelled = false;
    loadNames(lang).then((names) => !cancelled && setOfficial(names));
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const value = useMemo(() => {
    const nameOf = (ko) => (lang === 'ko' || !ko ? ko : (official[nameKey(ko)] ?? transliterate(ko, lang)));
    // 아래에 작게 보여줄 한국어 이름. 큰 이름과 같으면(한국어 화면 등) 없음
    const koLine = (ko, shown = nameOf(ko)) => (lang !== 'ko' && ko && ko !== shown ? ko : null);
    return { lang, nameOf, koLine, official };
  }, [lang, official]);

  return <Names value={value}>{children}</Names>;
}

export const useNames = () => useContext(Names);
