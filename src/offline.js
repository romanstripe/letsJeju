// 오프라인 준비: 서비스 워커를 등록한다. 빌드한 앱에서만 동작한다.
// 화면 파일과 public/api-data 는 서비스 워커가 설치될 때 저장하고,
// 이야기 음성(/audio/featured/)은 한 번 들은 것만 저장해서 다시 들을 수 있게 한다 (vite.config.js).
import { registerSW } from 'virtual:pwa-register';

export function prepareOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  registerSW({ immediate: true });
}
