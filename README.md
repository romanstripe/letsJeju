# 레츠제주

제주 택시 승객과 렌터카 관광객을 위한 태블릿(가로 1280x800) 관광 웹앱. Vite + React.

## 실행

```
npm install
npm run dev       # 개발 서버 (/api/... 는 server/devApi.js 가 처리)
npm run build     # 빌드
npm run preview   # 빌드본 확인 (오프라인 저장은 빌드본에서만 동작)
```

## 키 

`.env.example` 을 `.env.local`(git 제외)로 복사하고 `이름=값` 의 값을 채운다. 스크립트는 모두 `scripts/env.mjs` 로 이 파일을 읽고, 필요한 키가 없으면 어떤 키가 없는지 알려 준다.
"앱"은 화면이나 `/api/...` 가 읽는 키라서 Vercel 환경 변수에도 넣어야 한다. "스크립트"는 이 PC 에서 명령을 돌릴 때만 필요하다.

| 이름 | 만드는 곳 | 구분 |
|---|---|---|
| `VITE_KAKAO_JS_KEY` | 카카오 개발자 사이트 | 앱 |
| `KAKAO_REST_KEY` | 카카오 개발자 사이트 | 앱 + 스크립트 |
| `GOOGLE_TTS_KEY` | 구글 클라우드 콘솔 | 앱 + 스크립트 |
| `GOOGLE_TRANSLATE_KEY` (선택) | 구글 클라우드 콘솔 | 앱 |
| `GOOGLE_YOUTUBE_KEY` | 구글 클라우드 콘솔 | 스크립트 |
| `TRENDS_SHEET_ID` | 구글 시트 주소 (키가 아님) | 앱 |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | 네이버 클라우드 API HUB | 스크립트 |
| `OPENAI_API_KEY`, `OPENAI_MODEL` (선택) | OpenAI 플랫폼 | 스크립트 |
| `VISITJEJU_API_KEY` | 비짓제주 | 스크립트 (원본 받을 때만) |
| `TOURAPI_KEY` | 공공데이터포털 | 스크립트 (원본 받을 때만) |

### 카카오

한 앱에서 키 두 개가 나온다.

- `VITE_KAKAO_JS_KEY`: JavaScript 키. 화면의 지도(`src/map/kakao.js`)가 쓴다. 화면 코드에 들어가는 유일한 키라서, 카카오 개발자 사이트의 웹 플랫폼에 개발 주소와 배포 주소를 등록해 그 주소에서만 쓰이게 한다.
- `KAKAO_REST_KEY`: REST API 키. 서버와 스크립트만 쓴다.
  - 길찾기: 카카오모빌리티 `waypoints/directions` (`api/route.js`)
  - 장소·주소 검색: 로컬 검색 (`api/search.js`)
  - 피처드 사진 후보: 다음 이미지 검색 (`npm run featured`)

### 구글

구글 클라우드 콘솔의 "API 및 서비스 → 사용자 인증 정보"에서 만드는 API 키다.
키 자체에는 종류가 없고, 프로젝트에서 **사용 설정한 API** 와 키의 **API 제한**이 무엇을 부를 수 있는지를 정한다.
그래서 이름이 셋이어도 값은 고르기 나름이다. 키 하나에 API 세 개를 허용해 세 이름에 같은 값을 넣어도 되고, 용도별로 따로 만들어도 된다.

| 이름 | 사용 설정할 API | 쓰는 곳 |
|---|---|---|
| `GOOGLE_TTS_KEY` | Cloud Text-to-Speech API | 음성 만들기 (`npm run featured`, `npm run featured:langs`) |
| `GOOGLE_TRANSLATE_KEY` | Cloud Translation API | 번역 화면 (`api/translate.js`) |
| `GOOGLE_YOUTUBE_KEY` | YouTube Data API v3 | 트렌드 검색 (`npm run trends`) |

- `GOOGLE_TRANSLATE_KEY` 가 없으면 번역 화면은 `GOOGLE_TTS_KEY` 를 대신 쓴다. 지금은 이 방식이라, `GOOGLE_TTS_KEY` 로 쓰는 키에 Cloud Translation API 도 허용되어 있어야 번역이 된다.
- 키를 나눌 때의 기준: 앱(Vercel)에 올라가는 키와 이 PC 에서만 쓰는 키를 따로 두면, 하나가 새도 나머지는 그대로 쓸 수 있다.
- `TRENDS_SHEET_ID` 는 키가 아니라 시트 주소의 `/d/` 와 `/edit` 사이 글자다. 시트는 "링크가 있는 모든 사용자: 뷰어"로 공유되어 있어야 하고, 앱은 "게시" 탭만 읽는다. 열 이름은 `api/trends.js` 맨 위에 적혀 있다.

### 네이버

`NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`: 네이버 클라우드 API HUB 의 Application 에서 나오는 Client ID 와 Secret. 네이버 개발자센터의 오픈 API 키와는 다른 것이다.
트렌드 검색(`npm run trends`)이 검색(블로그, 뉴스, 지역)과 데이터랩 검색어트렌드를 부른다.

### OpenAI

- `OPENAI_API_KEY`: 메모(웹 검색 포함), 대본, 사진 고르기, 대본 번역. 타 API 사용 가능.
- `OPENAI_MODEL`: 쓸 모델 이름. 비우면 `engine/openai.mjs` 의 `DEFAULT_MODEL`. OpenAI 요청은 전부 이 파일을 거치므로 모델은 여기 한 곳만 바꾸면 된다.

### 비짓제주, 공공데이터포털

- `VISITJEJU_API_KEY`: 비짓제주에서 받은 API 키. 원본을 새로 받을 때만 쓴다 (`scripts/check-visitjeju.mjs`, `scripts/fetch-visitjeju-locales.mjs`).
- `TOURAPI_KEY`: 공공데이터포털에서 한국관광공사 국문 관광정보 서비스(KorService2)를 활용 신청하고 받은 인증키 (`scripts/check-tourapi.mjs`).
  다국어 서비스(Eng, Jpn, Chs, Cht)는 서비스마다 따로 활용 신청해야 `scripts/fetch-tourapi-langs.mjs` 가 동작한다.

## 명령 한눈에

| 명령 | 하는 일 | 결과 |
|---|---|---|
| `npm run data` | 저장해 둔 원본에서 화면용 데이터 만들기 | `public/api-data/<언어>/*.json` |
| `npm run trends` | 요즘 뜨는 곳 후보 검색 | `public/trend-candidates.csv` |
| `npm run engine:memo -- <id 또는 이름>` | 장소 메모 만들기 | `engine/memos/<id>.md` |
| `npm run engine -- <id>` | 메모로 대본 만들기 | `content/places/<id>.json` |
| `npm run engine:check [-- <id>]` | 대본 검사 | 화면 출력만 |
| `npm run featured -- <id>` | 대본으로 한국어 음성과 사진 만들기 | `src/data/featured/<id>.json`, `public/audio/featured/` |
| `npm run featured:langs [-- <id>]` | 대본을 다른 언어로 옮기고 음성 만들기 | 위 파일에 en, jp, cn, zh 추가 |

커밋과 푸시는 직접 한다.

## 1. 장소 데이터

원본은 `data/` 에 받아 두고(git 제외), 화면은 `public/api-data/` 만 읽는다.

1. 원본 받기
   - `node scripts/check-visitjeju.mjs` → `data/visitjeju_kr.json`
   - `node scripts/check-tourapi.mjs` → `data/tourapi_jeju_ko.json`, `data/tourapi_jeju_festivals_ko.json`
   - `node scripts/fetch-visitjeju-locales.mjs [en|jp|cn|zh]` → `data/visitjeju_<locale>.json`
   - `node scripts/fetch-tourapi-langs.mjs` → `data/tourapi_jeju_<언어>.json` (다국어 서비스 활용 신청 후)
2. `npm run data` → `public/api-data/<언어>/` 를 다시 만든다. ko 는 전체 값, 다른 언어는 번역된 글자만.
3. 결과를 커밋한다.

`node scripts/check-tags.mjs` 는 태그 묶음(`src/data/tagGroups.js`) 점검용. API 를 부르지 않는다.

## 2. 요즘 뜨는 곳 

1. `npm run trends`
   네이버 블로그·뉴스와 유튜브에서 글을 모아 가게 이름 후보를 뽑고, 네이버 지역 검색으로 제주 장소인지 확인한 뒤, 8주 검색량 추세를 붙인다.
   결과: `data/trend-candidates.json`(원본, git 제외), `public/trend-candidates.csv`
2. CSV 의 "근거글" 링크로 후보를 확인한다. 일반 단어가 가게 이름으로 잡히는 일이 있다.
3. CSV 를 커밋·푸시한다. 구글 시트 "후보" 탭이 IMPORTDATA 로 읽는다.
4. 고른 줄만 "게시" 탭에 붙이고 이유, 끝나는날, 외국어 이름을 적는다. 앱은 `api/trends.js` 로 게시 탭을 읽는다.

검색 없이 CSV 만 다시 만들기: `node scripts/trend-csv.mjs`

## 3. 이야기(피처드) 만들기

메모 → 대본 → 검사 → 음성·사진 → 다른 언어 → 앱에 내보내기 순서.
`content/` 와 `engine/raw/` 는 git 제외라서, 앱이 읽는 값은 `src/data/featured/<id>.json` 에 옮겨 적힌다.

1. **메모**: `npm run engine:memo -- <id 또는 장소 이름> [--force]`
   비짓제주 기본 사실과 웹 검색으로 `engine/memos/<id>.md` 를 만든다. `content/places` 에 없는 장소면 지점 파일도 만든다.
   이미 있는 메모는 `--force` 일 때만 다시 만든다 (이전 메모는 `engine/raw/` 에).
   웹 검색으로 만든 것이라 틀릴 수 있으니 읽고 고친다. "현장 디테일 후보"는 쓸 것만 `[x]` 로 체크한다. 체크한 것만 대본에 들어간다.
   손으로 쓸 때는 `engine/memos/_template.md` 를 복사한다.
2. **대본**: `npm run engine -- <id>`
   메모, `engine/prompts/script.txt`, `engine/examples/*.json` 으로 대본을 만들어 `content/places/<id>.json` 에 저장하고 바로 검사한다.
   덮어쓰기 전 파일과 AI 응답은 `engine/raw/` 에 남는다. "합치거나 바꾼 기존 항목"이 나오면 빠진 것이 없는지 확인한다.
3. **검사**: `npm run engine:check` (전부) 또는 `npm run engine:check -- <id>`
   길이(약 60초), 구간 수, 문장 수 같은 규칙을 본다. 대본을 손으로 고친 뒤 다시 돌린다.
4. **음성·사진**: `npm run featured -- <id>`
   구간별 한국어 음성(`public/audio/featured/`)과 `src/data/featured/<id>.json` 을 만든다. 사진은 파일을 저장하지 않고 주소와 출처만 적는다.
   사진만 다시 고르고 싶을 때도 같은 명령을 다시 돌린다. 대본이 그대로면 음성은 다시 만들지 않는다.
5. **다른 언어**: `npm run featured:langs` (전부) 또는 `npm run featured:langs -- <id>`
   en, jp, cn, zh 자막과 음성을 더한다. 한국어 대본이 바뀐 구간만 다시 번역하고, 번역이 바뀐 음성만 다시 만든다.
6. **앱에 내보내기**: `src/data/featuredPlaces.js` 에 id 를 적고, 바뀐 파일을 커밋한다.

## 그 밖의 스크립트

| 실행 | 하는 일 |
|---|---|
| `node scripts/tts-test.mjs` | 음성 목소리 시험. `audio-test/` 에 저장 (git 제외) |
| `scripts/env.mjs` | `.env.local` 읽기. 다른 스크립트가 불러 쓴다 |
| `scripts/tts.mjs` | 글을 음성으로 만들기(목소리, 빠르기). `npm run featured`, `npm run featured:langs` 가 불러 쓴다 |
