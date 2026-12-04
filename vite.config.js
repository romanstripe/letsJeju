import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import devApi from "./server/devApi.js";

export default defineConfig(({ mode }) => {
  // VITE_ 가 아닌 키는 서버에서만 쓴다. 화면 코드에는 들어가지 않는다.
  const env = loadEnv(mode, process.cwd(), "");
  // api/ 함수가 읽는 값. 배포에서는 Vercel 환경 변수
  for (const name of [
    "GOOGLE_TRANSLATE_KEY",
    "GOOGLE_TTS_KEY",
    "TRENDS_SHEET_ID",
    "KAKAO_REST_KEY",
  ]) {
    if (env[name]) process.env[name] = env[name];
  }
  // 피처드 페이지 사진. PHOTO_SOURCE=web 일 때만 인터넷 사진(시험용), 배포(Vercel)는 항상 비짓제주
  const photoSource =
    env.PHOTO_SOURCE === "web" && !process.env.VERCEL ? "web" : "visitjeju";
  return {
    define: { __PHOTO_SOURCE__: JSON.stringify(photoSource) },
    plugins: [
      react(),
      devApi(),
      // 오프라인용 서비스 워커. 빌드한 앱(배포, npm run preview)에서만 동작한다
      VitePWA({
        registerType: "autoUpdate", // 새로 배포하면 다음에 열 때 바꾼다
        injectRegister: false, // 등록은 src/offline.js
        // 홈 화면 설치용 설정. 빌드하면 manifest.webmanifest 가 만들어지고 index.html 에 링크가 들어간다
        includeAssets: ["icons/apple-touch-icon.png"],
        manifest: {
          name: "레츠제주",
          short_name: "레츠제주",
          start_url: "/",
          display: "fullscreen",
          orientation: "landscape",
          background_color: "#F3F5F6",
          theme_color: "#F3F5F6",
          icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            {
              src: "/icons/icon-maskable-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        workbox: {
          // 화면 파일과 장소·행사 데이터는 설치할 때 모두 저장
          globPatterns: ["**/*.{js,css,html}", "api-data/**/*.json"],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // 설명 음성. 파일은 src/offline.js 가 미리 넣어 둔다
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin && url.pathname.startsWith("/audio/"),
              handler: "CacheFirst",
              options: {
                cacheName: "narration-audio",
                rangeRequests: true,
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              // 글꼴은 커서 한 번 쓴 것만 저장
              urlPattern: ({ request, sameOrigin }) =>
                sameOrigin && request.destination === "font",
              handler: "CacheFirst",
              options: {
                cacheName: "fonts",
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
      }),
    ],
    // 카카오에 등록한 도메인이 localhost:5173 이라 포트를 고정한다.
    // 이미 쓰는 중이면 다른 포트로 넘어가지 않고 에러를 낸다.
    server: { port: 5173, strictPort: true },
  };
});
