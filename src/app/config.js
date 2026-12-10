// 다크 모드에서 카카오 지도 타일에 씌울 필터. 값만 바꾸면 된다.
// 'A': 색 반전  invert(1) hue-rotate(180deg) brightness(0.95) contrast(0.9)
// 'B': 어둡게    brightness(0.7) saturate(0.8)
export const DARK_MAP_FILTER = "A";

// 개발용 가짜 현재 위치(제주국제공항). 실제로 읽는 곳은 src/location.js
export const DEV_LOCATION = { lat: 33.5066, lng: 126.493 };

// "근처 보기" 지도의 처음 확대 정도 (숫자가 작을수록 확대). 카카오 지도 축척: 5=250m, 6=500m, 7=1km, 8=2km, 9=4km
export const NEARBY_MAP_LEVEL = 6;

// true 면 지도를 눌렀을 때 그곳을 "현재 위치"로 삼는다 (테스트용 가상 위치). 읽는 곳은 src/location.js
export const VIRTUAL_ARRIVAL = true;
// true 면 실제 GPS(navigator.geolocation)로 현재 위치를 갱신한다. 제주 밖에서 시험할 때는 false 로 두고 지도를 눌러 옮긴다.
// 둘 다 true 면 지도를 눌러 옮긴 위치를 다음 GPS 값이 덮어쓴다. 실제 운행에서는 REAL_GPS true, VIRTUAL_ARRIVAL false
export const REAL_GPS = false;
// 현재 위치가 이야기(피처드)가 있는 곳에서 이 거리 안으로 들어오면 그 이야기를 바로 튼다 (m)
export const STORY_RADIUS_M = 500;
// 지도에서는 500m 가 손가락보다 작다. 지도를 눌러 위치를 옮길 때(테스트용, 모든 지도)
// 이야기가 있는 곳에서 이 거리 안을 누르면 그곳에 간 것으로 친다 (m). 실제 GPS 에는 쓰지 않는다
export const VIRTUAL_SNAP_M = 7000;

// 차로 걸리는 시간 어림 (src/driveTime.js). 직선 거리에 도로 굽은 정도를 곱해 평균 속도로 나눈다.
export const DRIVE_ROAD_FACTOR = 1.4;
export const DRIVE_SPEED_KMH = 40;

// 주소 뒤에 ?debug 를 붙여 열었을 때만 true (예: http://localhost:5173/?debug). 시험용 버튼을 보여 준다.
// 화면을 옮기면 주소에서 ?debug 가 사라지므로 처음 열 때 한 번만 읽는다. 끄려면 ?debug 없이 새로 연다
export const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');

// 왼쪽 메뉴의 "추천 코스". 화면 코드는 그대로 두고 메뉴에서만 숨긴다
export const SHOW_COURSE = false;
