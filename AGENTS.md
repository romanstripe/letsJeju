# 레츠제주: 제주 관광 태블릿 웹앱

- 한국어로 설명해줘. 바꾼 파일과 이유를 짧게 요약해줘.
- 한 번에 한 단계만. 끝나면 내가 확인할 방법을 알려주고 멈춰.
- Vite + React. 라이브러리 추가는 먼저 물어봐.
- 화면: 태블릿 가로 1280x800 기준. 세로 모드는 신경 안 씀. 터치 버튼은 최소 44px.
- 디자인은 design/navi 폴더의 시안 이미지를 따라 (git 에는 없고 이 PC 에만 있다). 화면을 만들기 전에 해당 이미지를 먼저 열어 봐.
  0_맨 처음 시작, 1_지금여기, 2_피처드, 3. 도착시 뜨는 화면
  시안의 지도 그림은 자리 표시일 뿐, 실제는 카카오 지도로.
- 사용자: 제주 택시 승객, 렌터카 관광객. 그래서 다국어가 기본.
  - 지원 언어: ko, en, ja, zh-CN, zh-TW. 화면 글자는 src/i18n/ 에 언어별 파일로. 하드코딩 금지.
  - 비짓제주 locale 매핑: ko→kr, en→en, ja→jp, zh-CN→cn, zh-TW→zh
- 다크/라이트 모드. 색은 CSS 변수로만 (아래 토큰).
- API 키는 절대 화면 코드에 넣지 마. VITE_KAKAO_JS_KEY만 예외.
  카카오 REST, 구글 번역, 구글 시트는 /api/... 를 거쳐서 부른다. 비짓제주(https)와 관광공사는 스크립트로 미리 받아 둔다.
  명령, 키 이름과 만드는 곳은 README.md. 스크립트의 키는 scripts/env.mjs 하나로 읽고, OpenAI 요청과 모델은 engine/openai.mjs 하나.
  장소, 식당·카페, 행사는 미리 만든 public/api-data/<언어>/*.json (원본을 새로 받으면 npm run data).
  ko 는 전체 값, 다른 언어는 번역된 글자만. 파일이 없으면 화면이 ko 를 읽는다.
  오프라인: 서비스 워커(vite-plugin-pwa, vite.config.js)가 화면 파일, api-data 를 저장. 이야기 음성은 저장하지 않는다. 빌드본에서만 동작.
  장소 이름: 비짓제주 → TourAPI 다국어(활용 신청 후 scripts/fetch-tourapi-langs.mjs) 공식 이름, 없으면 음역(src/names/transliterate.js).
  외국어 화면은 그 언어 이름을 크게, 한국어 이름을 아래에 작게.
  트렌드(주 1회, 손으로): npm run trends → public/trend-candidates.csv → 커밋. 시트 후보 탭이 IMPORTDATA 로 읽고, 고른 줄만 게시 탭에.
  커밋과 푸시는 사용자가 직접 한다.
  번역, 요즘 뜨는 곳, 길찾기, 장소·주소 검색은 Vercel 함수 api/translate.js, api/trends.js, api/route.js, api/search.js (개발 서버도 server/devApi.js 로 같은 파일을 쓴다).
  키를 쓰는 함수(translate, route, search)는 맨 앞에서 api/_guard.js 를 거친다: 우리 주소(lets-jeju.vercel.app, 그 배포의 Vercel 주소, localhost)에서 온 요청만, IP 마다 1분에 30번까지.
  피처드가 있는 장소 목록은 src/data/featuredPlaces.js 하나에서 관리.
  Vercel 환경 변수: VITE_KAKAO_JS_KEY, KAKAO_REST_KEY, GOOGLE_TRANSLATE_KEY(없으면 GOOGLE_TTS_KEY), TRENDS_SHEET_ID(구글 시트 "게시" 탭).
- 실제 데이터가 없는 자리는 [ ]로 비워 두고, 지어낸 가게 이름이나 숫자 넣지 마.
- 브랜드 이름, 로고 쓰지 마.

## 색 토큰

다크: bg #121517, card #1B2023, chip #1D2225, item #22282B, line #3A4146,
text #F2F0EB, sub #C9C6BF, faint #9E9B94, accent #F28C28(감귤), teal #4FB3BF, on-accent #121517
라이트(제주 바다): bg #EEF6FA, card #FFFFFF, chip #E3EFF6, item #F1F7FB, line #C3D7E3,
text #0F2A3A, sub #46606F, faint #5B7483, accent #0A6EAD, teal #0E7C86, on-accent #FFFFFF
글꼴: 한국어/영어 Pretendard, 일본어 Pretendard JP, 중국어 Noto Sans SC/TC

## 화면 구성

왼쪽 메뉴: 위에 시계, 검색하기, 나의 코스, 근처 보기, 더 알아보기.
아래에 밝기, 언어, 번역. 설정 화면 없이 모두 밖에 둔다.
지도 켬/끔 버튼은 주소 뒤에 ?debug 를 붙여 열었을 때만 보인다 (config.js DEBUG). 없으면 지도는 항상 켬.
화면 id (App.jsx 맨 위에 표): search 검색하기(StartScreen), myCourse 나의 코스, browse 근처 보기, learn 더 알아보기, featured 이야기, translate 번역, course 추천 코스(SHOW_COURSE 로 숨김).
근처 보기 탭: 요즘 제주, 보러 가기, 놀러 가기, 먹으러 가기. "전체 보기"를 누르면 지도 화면.
전체 보기 목록은 내 위치에서 거리순: 250m → "더 멀리 보기"로 500m, 1km, 3km, 그 뒤는 가까운 곳 몇 개씩 (BrowseMapScreen RANGES_M). 지도를 움직여도 목록은 그대로. 올레, 요즘 제주, 시장은 예전 방식.
글자 크기: 상단 탭 24, 줄 제목과 카드 이름 22, 카드 설명 17, 왼쪽 메뉴 15, 지금 여기 장소 이름 36.
그 밖의 글씨는 16 아래로 내리지 않는다.
처음 켜면 언어 고르기 화면.
장소를 누르는 것만으로 목적지가 정해지지 않는다. 코스는 "나의 코스에 추가"로만 바뀐다.
어디서든 장소를 열면 더 알아보기의 "이런 곳이에요"(ArrivalScreen). 위 버튼은 (있으면) 이야기 보기, 나의 코스에 추가 (이미 담긴 곳이면 같은 자리가 "나의 코스 보기"로 바뀌어 나의 코스로 간다). 근처 제목 오른쪽의 "근처 보기 ›"는 그 장소를 기준점으로 근처 보기 지도를 연다 (관광지, 식당·카페를 섞어 거리순).
더 알아보기 첫 화면: 큰 지도 + 이야기(피처드)가 있는 곳 카드(가까운 순) → 미리보기(PreviewScreen, 여기서만 씀).
앱의 소리는 피처드 이야기 하나다. 닫아도 계속 나오고 아래 막대에서 끈다.
이야기가 있는 곳 500m(STORY_RADIUS_M) 안에 들어오면 어느 화면이든 바로 튼다. 자동으로 튼 곳은 한 번만 (features/featured/NearbyStory.jsx).
현재 위치는 src/location.js 하나. 실제 GPS 는 config.js REAL_GPS(기본 꺼짐), 시험할 때는 지도를 눌러 옮긴다(VIRTUAL_ARRIVAL, 기본 제주공항).
피처드 다른 언어 음성·자막: npm run featured:langs (scripts/translate-featured.mjs, OpenAI 번역 + Google TTS).
앱 화면에 이모지 쓰지 마. 아이콘은 components/Icon.jsx 의 선 아이콘.
예전 "지금 여기" 화면, 예전 설명 나레이션(음성 10개와 재생기), "오늘 기록" 화면은 지웠다. 다시 필요하면 git 기록에서 찾는다.

## API 메모

- 비짓제주: 5,943건. 장소 정보의 기본 출처. kr 과 en, jp, cn, zh 를 전부 받아 둠 (data/visitjeju_*.json, git 에 없음).
  요청: GET https://api.visitjeju.net/vsjApi/contents/searchList?apiKey=&locale=&page=
  검색 조건이 page, cid 뿐. 한 페이지 100개. 전부 받아서 저장해 두고 쓴다.
  쓸 필드: contentsid, contentscd(분류), title, region1cd/region2cd, address, roadaddress,
  alltag/tag(테마·편의시설·소요시간), introduction, latitude, longitude, phoneno, repPhoto
  좌표 없는 항목 883건 → 나중에 TourAPI 이름 매칭, 안 되면 카카오 주소 검색으로 채움.
  alltag 에 편의시설·난이도·테마가 섞여 있음. 쓸 때는 반드시 src/data/tagGroups.js 를 거쳐.
  숙박(숙소, 펜션, 바비큐 등)은 이 앱에서 안 씀.
- TourAPI: KorService2. 제주는 lDongRegnCd=50 (제주시 110, 서귀포시 130). areaCode 쓰지 마.
  행사(searchFestival2)는 날짜가 있어서 행사 화면의 출처. 비짓제주 행사(c5)는 날짜가 없어서 행사 화면에 안 씀.
  다국어 서비스(Eng/Jpn/Chs/Cht)는 아직 미신청 → 지금은 한국어만.
  좌표가 전부 있으니 좌표 보충용으로도 씀.
- 행사와 제철은 따로 화면이 없고 근처 보기의 "요즘 제주"에 함께 나온다 (src/browseItems.js): "행사"(TourAPI 날짜 기준, 지금 진행 중이거나 예정) + "제철"(월별로 직접 적은 목록, src/data/seasonal.js).
  행사가 0건이어도 따로 알리지 않고 요즘 뜨는 곳과 제철만 보여준다. 행사를 불러오지 못했을 때만 안내 문구.
- 카카오: 지도는 JavaScript SDK, 길찾기·주소검색은 REST 키로 서버에서만.
