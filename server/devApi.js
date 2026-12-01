// 개발/미리보기 서버에서도 배포와 같은 api/ 함수를 쓴다
import trends from '../api/trends.js';
import translate from '../api/translate.js';

export default function devApi() {
  const use = (server) => {
    server.middlewares.use('/api/trends', trends);
    server.middlewares.use('/api/translate', translate);
  };
  return { name: 'dev-api', configureServer: use, configurePreviewServer: use };
}
