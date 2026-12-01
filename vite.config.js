import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import devApi from './server/devApi.js';

export default defineConfig(({ mode }) => {
  // VITE_ 가 아닌 키는 서버에서만 쓴다. 화면 코드에는 들어가지 않는다.
  const env = loadEnv(mode, process.cwd(), '');
  // api/ 함수가 읽는 값. 배포에서는 Vercel 환경 변수
  for (const name of ['GOOGLE_TRANSLATE_KEY', 'GOOGLE_TTS_KEY', 'TRENDS_SHEET_ID']) {
    if (env[name]) process.env[name] = env[name];
  }
  return {
    plugins: [react(), devApi()],
    // 카카오에 등록한 도메인이 localhost:5173 이라 포트를 고정한다.
    // 이미 쓰는 중이면 다른 포트로 넘어가지 않고 에러를 낸다.
    server: { port: 5173, strictPort: true },
  };
});
