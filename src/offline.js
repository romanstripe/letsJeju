// 오프라인 준비: 서비스 워커를 등록한다. 빌드한 앱에서만 동작한다.
// 화면 파일과 public/api-data 는 서비스 워커가 설치될 때 저장한다 (vite.config.js).
// 이야기 음성(/audio/featured/)은 저장하지 않는다. 인터넷이 없으면 이야기는 나오지 않는다.
import { registerSW } from 'virtual:pwa-register';

export function prepareOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  registerSW({ immediate: true });
}
