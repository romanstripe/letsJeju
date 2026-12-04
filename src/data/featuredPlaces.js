// 피처드(가는 동안 사진과 이야기)가 있는 장소 목록. 넣고 빼는 곳은 이 파일 하나다.
// id      : src/data/featured/<id>.json 과 같은 이름 (음성, 자막, 사진이 거기 있다). 주소는 /featured/<id>
// name    : 한국어 장소 이름. 목적지 이름이 이것과 같으면 이 장소로 본다
// placeId : 비짓제주 contentsid
// reason  : 목적지 카드의 "요즘 여기가 뜨는 이유" 한 줄. 비우면 비짓제주 소개를 보여준다
export const featuredPlaces = [
  { id: 'yongduam', name: '용두암', placeId: 'CONT_000000000500469', lat: 33.5149624, lng: 126.5116869, reason: '' },
];
