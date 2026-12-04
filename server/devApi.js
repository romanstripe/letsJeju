// 개발/미리보기 서버에서도 배포와 같은 api/ 함수를 쓴다
import route from '../api/route.js';
import search from '../api/search.js';
import trends from '../api/trends.js';
import translate from '../api/translate.js';

// 같은 주소에서 빌드본을 열었으면 그 서비스 워커가 남아, 개발 서버를 켜도 옛 화면이 나온다.
// 개발 서버의 /sw.js 는 남은 워커와 저장한 것을 지우고 화면을 다시 여는 워커다.
const REMOVE_SW = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
`;

const removeOldWorker = (req, res) => {
  res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(REMOVE_SW);
};

export default function devApi() {
  const use = (server) => {
    server.middlewares.use('/api/trends', trends);
    server.middlewares.use('/api/translate', translate);
    server.middlewares.use('/api/route', route);
    server.middlewares.use('/api/search', search);
  };
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use('/sw.js', removeOldWorker); // 개발 서버만
      use(server);
    },
    configurePreviewServer: use,
  };
}
