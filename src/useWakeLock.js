// 앱이 켜져 있는 동안 화면이 꺼지지 않게 (Screen Wake Lock API).
// 다른 탭이나 앱에 갔다 오면 브라우저가 잠금을 풀기 때문에 다시 요청한다.
// https 또는 localhost 에서만 되고, 지원하지 않는 브라우저에서는 아무 일도 하지 않는다.
import { useEffect } from 'react';

export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return undefined;
    let lock = null;
    let pending = false;
    let stopped = false;

    async function request() {
      if (stopped || pending || (lock && !lock.released) || document.visibilityState !== 'visible') return;
      pending = true;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (stopped) lock.release();
      } catch (err) {
        // 절전 모드 등으로 거절될 수 있다. 다음에 돌아오거나 화면을 누를 때 다시 시도
        console.warn(`화면 켜짐 유지 실패: ${err.message}`);
      } finally {
        pending = false;
      }
    }

    request();
    document.addEventListener('visibilitychange', request);
    // 누르기 전에는 허용하지 않는 브라우저가 있고, 중간에 풀릴 수도 있다
    document.addEventListener('pointerdown', request);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', request);
      document.removeEventListener('pointerdown', request);
      lock?.release();
    };
  }, []);
}
