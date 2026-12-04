// 비짓제주에 없는 목적지(공항, 호텔, 주소)를 찾는다. /api/search (카카오 로컬 검색)
import { useEffect, useState } from 'react';

export async function searchPlaces(query, signal) {
  const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });
  if (!res.ok) throw new Error(`/api/search ${res.status}`);
  return res.json();
}

export const fromSearch = ({ name, lat, lng }) => ({ name, lat, lng, photo: null });

// 입력이 잠깐 멈추면 찾는다. 실패하면(오프라인) 빈 목록
export function usePlaceSearch(query) {
  const [result, setResult] = useState({ query: '', list: [] });
  useEffect(() => {
    if (query.length < 2) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchPlaces(query, controller.signal)
        .then((list) => setResult({ query, list }))
        .catch((err) => {
          if (err.name !== 'AbortError') console.error(err.message);
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  return result.query === query ? result.list : [];
}
