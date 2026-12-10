// 피처드(가는 동안 사진과 이야기)를 앱에 내보낼 장소. 넣고 빼는 곳은 이 파일 하나다.
// 적는 것은 id 뿐: src/data/featured/<id>.json 과 같은 이름 (이름, 좌표, 비짓제주 번호, 음성, 자막, 사진이 거기 있다)
// 그 파일은 npm run featured -- <id> 가 content/places/<id>.json 에서 만든다. 주소는 /featured/<id>
export const featuredPlaces = ['yongduam', 'gwangchigi', 'seopjikoji', 'hamdeok', 'jusangjeolli', '1100goji', 'eongalhaean', 'baengnokdam'];
