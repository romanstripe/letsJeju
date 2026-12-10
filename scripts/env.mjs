// .env.local 을 읽는 곳. 키가 필요한 스크립트와 엔진(engine/openai.mjs)이 모두 여기를 거친다.
// 키 이름과 만드는 곳은 README.md 의 "키", 빈 양식은 .env.example
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = new URL('../.env.local', import.meta.url);

// 적어 준 이름의 값을 돌려준다. 하나라도 없으면 무엇이 없는지 알리고 끝낸다.
// 파일이 없어도 환경 변수에 값이 있으면 그대로 쓴다
export function env(...names) {
  if (existsSync(FILE)) process.loadEnvFile(fileURLToPath(FILE));
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length) {
    console.error(`.env.local 에 ${missing.join(', ')} 가 없습니다. (README.md 의 "키" 참고)`);
    process.exit(1);
  }
  return Object.fromEntries(names.map((name) => [name, process.env[name]]));
}
