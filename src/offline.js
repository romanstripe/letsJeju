// 오프라인 준비: 서비스 워커를 등록하고 설명 음성을 미리 받아 둔다. 빌드한 앱에서만 동작한다.
// 화면 파일과 public/api-data 는 서비스 워커가 설치될 때 저장한다 (vite.config.js).
import { registerSW } from 'virtual:pwa-register';
import { narrations } from './data/narrations.js';

// vite.config.js 의 음성 캐시 이름과 같아야 한다
const AUDIO_CACHE = 'narration-audio';

// 음성은 이어 듣기(Range 요청) 때문에 따로 둔다. 파일 전체를 한 번 넣어 두면 서비스 워커가 잘라서 준다.
async function saveNarrations() {
  const cache = await caches.open(AUDIO_CACHE);
  for (const { audio } of narrations) {
    try {
      if (!(await cache.match(audio))) await cache.add(audio);
    } catch (err) {
      console.warn(`음성을 저장하지 못했습니다 (${audio}): ${err.message}`);
    }
  }
}

export function prepareOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  registerSW({ immediate: true });
  navigator.serviceWorker.ready.then(saveNarrations);
  // 받다가 끊겼으면 다시 연결됐을 때 마저 받는다
  window.addEventListener('online', saveNarrations);
}
