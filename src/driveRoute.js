import { useEffect, useState } from 'react';

// 장소들을 순서대로 이어 길찾기를 한 번에 부른다 (/api/route → 카카오모빌리티 경유지 길찾기).
// 돌려주는 값: 구간 목록 [{ minutes, meters, path }]. points 보다 하나 적다.
// 불러오는 중이거나 실패하면(오프라인 포함) null. 그때 화면은 직선 어림으로 대신 보여준다.
const cache = new Map();

const keyOf = (points) => points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join(' ');

export function useDriveRoute(points) {
  const key = points.length > 1 ? keyOf(points) : '';
  const [result, setResult] = useState({ key: '', legs: null });

  useEffect(() => {
    if (!key) return undefined;
    if (cache.has(key)) {
      setResult({ key, legs: cache.get(key) });
      return undefined;
    }
    const controller = new AbortController();
    fetch('/api/route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ points: points.map(({ lat, lng }) => ({ lat, lng })) }),
      signal: controller.signal,
    })
      .then((reply) => (reply.ok ? reply.json() : Promise.reject(new Error(`HTTP ${reply.status}`))))
      .then(({ legs }) => {
        cache.set(key, legs);
        setResult({ key, legs });
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setResult({ key, legs: null });
      });
    return () => controller.abort();
    // points 는 key 로 바뀐 것만 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return result.key === key ? result.legs : null;
}
