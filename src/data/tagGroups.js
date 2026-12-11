// 비짓제주 alltag 를 묶는 기준표. alltag 는 반드시 이 파일을 거쳐서 쓴다.
// tags 값은 API 원문 태그(완전 일치). pattern 이 있는 묶음은 그 표기를 포함한 태그도 같은 뜻으로 본다.
// 화면에 보일 이름은 id 를 키로 src/i18n/ 에 둔다.
// 묶음에 드는지는 inGroup, 데이터에 남길 태그인지는 isUsedTag 로 본다.

// 테마
export const themeGroups = [
  { id: 'nature', tags: ['자연경관'] }, // 자연·풍경
  { id: 'oreum', tags: ['오름'] }, // 오름
  { id: 'sea', tags: ['해변', '해수욕장'] }, // 바다
  { id: 'photo', tags: ['포토스팟', '경관/포토'] }, // 사진 명소
  { id: 'rest', tags: ['휴식/힐링', '휴식'] }, // 쉬어가기
  { id: 'cafe', tags: ['카페'] }, // 카페
  { id: 'activity', tags: ['체험', '어트랙션'] }, // 놀거리·체험
  { id: 'walk', tags: ['도보여행', '도보'] }, // 걷기
  { id: 'culture', tags: ['문화관광'] }, // 문화·역사
  { id: 'withKids', tags: ['아이', '어린이'] }, // 아이와
  { id: 'withParents', tags: ['부모'] }, // 부모님과
  { id: 'withPartner', tags: ['커플'] }, // 연인과
  { id: 'withFriends', tags: ['친구'] }, // 친구와
  { id: 'solo', tags: ['혼자'] }, // 혼자
  { id: 'rainyDay', tags: ['실내', '실내+실외', '실내관광지'] }, // 비 오는 날
  { id: 'sunriseSunset', tags: ['일출', '일몰', '일몰명소'] }, // 일출·일몰
  { id: 'market', tags: ['전통시장', '오일장'] }, // 시장
  { id: 'olle', tags: ['올레', '올레길', '제주올레', '제주올레길'] }, // 올레길 (올레시장은 제외)
];

// 편의 필터
export const amenityGroups = [
  { id: 'restroom', tags: ['화장실'] }, // 화장실
  { id: 'parking', tags: ['공용주차장', '주차장'] }, // 주차장
  { id: 'wifi', tags: ['무료 WIFI', '공공와이파이존'] }, // 와이파이
  { id: 'convenienceStore', tags: ['편의점'] }, // 편의점
  { id: 'cardPayment', tags: ['카드결제'] }, // 카드결제
  {
    id: 'barrierFree', // 무장애
    tags: ['장애인 화장실', '장애인 전용 주차장', '단차없음', '승강기', '무장애관광'],
  },
];

// 인증: 공식 인증 표시만. 가게가 붙인 '향토음식', '제주향토음식' 같은 해시태그와 착한가격은 넣지 않는다.
// 필터나 탭 없이 카드와 상세에 작은 태그로만 보여준다.
export const certGroups = [
  { id: 'localFoodCert', tags: ['향토음식인증', '향토음식점'] }, // 향토음식 인증
];

// 소요시간: "1~2시간 소요 예상"처럼 보여준다
export const durationGroups = [
  { id: 'under1h', tags: ['1시간 미만'] },
  { id: 'about1to2h', tags: ['1~2시간'] },
  { id: 'about2to3h', tags: ['2~3시간'] },
];

// 특징. 필터나 탭 없이 상세에 작은 태그로만 보여준다.
export const featureGroups = [
  // 반려동물 동반: 반려동물동반_관광지, 반려동물동반_식당카페처럼 종류가 붙은 표기까지.
  // 애견미용실, 애견호텔, 애견유치원, 반려동물병원, 반려동물보호소는 동반할 수 있는 곳이 아니라서 넣지 않는다.
  { id: 'petFriendly', tags: ['반려동물동반입장', '반려동물동반', '애견동반'], pattern: /^반려동물동반_/ },
  // 바다 전망: 오션뷰, 오션뷰카페, 제주오션뷰카페, 바다전망, 바다뷰처럼 가게마다 다르게 적는다
  { id: 'oceanView', tags: [], pattern: /오션\s?뷰|바다\s?전망|바다\s?뷰/ },
];

// 상세 화면에서만 보여주는 태그
export const detailOnlyTags = ['영어', '중국어'];

const allGroups = [...themeGroups, ...amenityGroups, ...certGroups, ...durationGroups, ...featureGroups];

// 장소의 태그 가운데 이 묶음에 드는 것이 있는지
export const inGroup = (group, tags = []) => tags.some((tag) => group.tags.includes(tag) || Boolean(group.pattern?.test(tag)));

// 앱이 쓰는 태그인지 (데이터를 만들 때 이것만 남긴다)
export const isUsedTag = (tag) => detailOnlyTags.includes(tag) || allGroups.some((group) => inGroup(group, [tag]));

