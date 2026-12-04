// 택시 버전 화면 글자: 목적지 고르기, 오늘의 목적지, 피처드, 도착
export default {
  ko: {
    start: { title: '어디로 가세요?', search: '목적지를 말하거나 입력해 주세요', mic: '말하기', noResult: '찾는 곳이 없어요', hot: '이번 주 HOT 5', hotHint: '누르면 바로 목적지가 돼요', hotEmpty: '[이번 주 뜨는 곳]', hotReason: '[뜨는 이유]', airport: '제주공항' },
    trip: { label: '오늘의 목적지', change: '목적지 바꾸기', until: '목적지까지', minutes: '{n}분', why: '요즘 여기가 뜨는 이유', about: '이런 곳이에요', noWhy: '[뜨는 이유]', story: '가는 동안 사진과 이야기 보기', onWayLabel: '가는 길에 만나요', onWay: '{dest} 가는 길, {n}분 거리에 {place}{ga} 있어요', noNear: '가는 길 근처에는 준비된 이야기가 아직 없어요', arriveHint: '목적지 핀을 누르면 가상 도착' },
    arrival: { label: '도착했어요', noAbout: '[소개]', tip: '사진 이렇게 찍어요', noTip: '[사진 찍는 팁]', nearby: '근처에서 같이 하기 좋아요', noNearby: '[근처 장소]', walk: '걸어서 약 {n}분', drive: '차로 약 {n}분', again: '다음 목적지 고르기' },
    play: '재생', pause: '일시정지', prev: '이전', next: '다음', close: '닫기', stop: '이야기 끄기', photo: '사진', error: '음성을 재생하지 못했어요', missing: '준비된 이야기가 없어요',
    takeToPhone: '내리기 전에\n폰으로 가져가기',
    parts: ['여기가 특별한 이유', '무엇이 보이나요', '사진 이렇게 찍어요', '근처에 같이', '곧 도착해요'],
  },
  en: {
    start: { title: 'Where are you going?', search: 'Say or type your destination', mic: 'Speak', noResult: 'No places found', hot: 'This week HOT 5', hotHint: 'Tap to set it as your destination', hotEmpty: '[Trending place]', hotReason: '[Why it is trending]', airport: 'Jeju Airport' },
    trip: { label: "Today's destination", change: 'Change', until: 'To destination', minutes: '{n} min', why: 'Why it is trending', about: 'About this place', noWhy: '[Why it is trending]', story: 'Photos and stories on the way', onWayLabel: 'On your way', onWay: 'On the way to {dest}, {place} is {n} min away', noNear: 'No story is ready near your route yet', arriveHint: 'Tap the destination pin to simulate arrival' },
    arrival: { label: 'You have arrived', noAbout: '[About]', tip: 'How to take the photo', noTip: '[Photo tip]', nearby: 'Good to pair nearby', noNearby: '[Nearby place]', walk: 'About {n} min on foot', drive: 'About {n} min by car', again: 'Choose next destination' },
    play: 'Play', pause: 'Pause', prev: 'Previous', next: 'Next', close: 'Close', stop: 'Turn off the story', photo: 'Photo', error: 'Could not play the audio', missing: 'No story is ready',
    takeToPhone: 'Before you get off,\ntake it on your phone',
    parts: ['Why it is special', 'What you see', 'How to take the photo', 'Nearby', 'Almost there'],
  },
  ja: {
    start: { title: 'どちらへ行きますか？', search: '目的地を話すか入力してください', mic: '話す', noResult: '見つかりません', hot: '今週の HOT 5', hotHint: 'タップするとそのまま目的地になります', hotEmpty: '[今週の話題の場所]', hotReason: '[話題の理由]', airport: '済州空港' },
    trip: { label: '今日の目的地', change: '目的地を変える', until: '目的地まで', minutes: '{n}分', why: '今ここが話題の理由', about: 'こんな場所です', noWhy: '[話題の理由]', story: '移動中に写真と物語を見る', onWayLabel: '道の途中で', onWay: '{dest}へ行く途中、{n}分の距離に{place}があります', noNear: '道の近くの物語はまだありません', arriveHint: '目的地のピンを押すと仮の到着' },
    arrival: { label: '到着しました', noAbout: '[紹介]', tip: '写真はこう撮ります', noTip: '[撮影のコツ]', nearby: '近くで一緒に楽しめます', noNearby: '[近くの場所]', walk: '徒歩約{n}分', drive: '車で約{n}分', again: '次の目的地を選ぶ' },
    play: '再生', pause: '一時停止', prev: '前へ', next: '次へ', close: '閉じる', stop: '物語を止める', photo: '写真', error: '音声を再生できませんでした', missing: '物語はまだありません',
    takeToPhone: '降りる前に\nスマホに保存',
    parts: ['ここが特別な理由', '何が見えるか', '写真はこう撮ります', '近くの立ち寄り先', 'まもなく到着'],
  },
  'zh-CN': {
    start: { title: '您要去哪里？', search: '请说出或输入目的地', mic: '语音输入', noResult: '没有找到', hot: '本周 HOT 5', hotHint: '点击即可设为目的地', hotEmpty: '[本周热门地点]', hotReason: '[热门理由]', airport: '济州机场' },
    trip: { label: '今天的目的地', change: '更换目的地', until: '距目的地', minutes: '{n}分钟', why: '最近这里为什么热门', about: '这是个这样的地方', noWhy: '[热门理由]', story: '路上看照片和故事', onWayLabel: '顺路看看', onWay: '去{dest}的路上，{n}分钟车程就是{place}', noNear: '沿途附近暂时没有准备好的故事', arriveHint: '点击目的地图钉模拟到达' },
    arrival: { label: '已经到达', noAbout: '[介绍]', tip: '照片这样拍', noTip: '[拍照技巧]', nearby: '附近可以一起逛', noNearby: '[附近地点]', walk: '步行约{n}分钟', drive: '开车约{n}分钟', again: '选择下一个目的地' },
    play: '播放', pause: '暂停', prev: '上一段', next: '下一段', close: '关闭', stop: '关闭故事', photo: '图片', error: '无法播放语音', missing: '故事尚未准备好',
    takeToPhone: '下车前\n带到手机上',
    parts: ['这里为何特别', '能看到什么', '照片这样拍', '附近一起逛', '马上到达'],
  },
  'zh-TW': {
    start: { title: '您要去哪裡？', search: '請說出或輸入目的地', mic: '語音輸入', noResult: '找不到地點', hot: '本週 HOT 5', hotHint: '點一下即可設為目的地', hotEmpty: '[本週熱門地點]', hotReason: '[熱門理由]', airport: '濟州機場' },
    trip: { label: '今天的目的地', change: '更換目的地', until: '距目的地', minutes: '{n}分鐘', why: '最近這裡為什麼熱門', about: '這是個這樣的地方', noWhy: '[熱門理由]', story: '路上看照片和故事', onWayLabel: '順路看看', onWay: '前往{dest}的路上，{n}分鐘車程就是{place}', noNear: '沿途附近暫時沒有準備好的故事', arriveHint: '點目的地圖釘模擬抵達' },
    arrival: { label: '已經抵達', noAbout: '[介紹]', tip: '照片這樣拍', noTip: '[拍照技巧]', nearby: '附近可以一起逛', noNearby: '[附近地點]', walk: '步行約{n}分鐘', drive: '開車約{n}分鐘', again: '選擇下一個目的地' },
    play: '播放', pause: '暫停', prev: '上一段', next: '下一段', close: '關閉', stop: '關閉故事', photo: '圖片', error: '無法播放語音', missing: '故事尚未準備好',
    takeToPhone: '下車前\n帶到手機上',
    parts: ['這裡為何特別', '能看到什麼', '照片這樣拍', '附近一起逛', '即將抵達'],
  },
};
