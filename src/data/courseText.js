// 추천 코스의 제목과 걷기 팁 번역. 키는 courses.js 의 코스 id. 한국어는 courses.js 에 있다.
// 2026-12-01 에 Claude 가 번역했고 원어민 검수는 받지 않았다. 장소 이름은 비짓제주 표기를 따랐다.
const title = (en, ja, cn, tw) => ({ en, ja, 'zh-CN': cn, 'zh-TW': tw });

export const courseText = {
  'day-1': { name: title('East coast: Seongsan to Pyoseon', '城山から表善まで 東の海', '从城山到表善的东部海岸', '從城山到表善的東部海岸') },
  'day-2': { name: title('West waters: Hyeopjae to Sinchang', '挟才から新昌まで 西の海の色', '从挟才到新昌的西部碧波', '從挾才到新昌的西部碧波') },
  'day-3': { name: title('Soesokkak to old downtown Seogwipo', 'セソカクから西帰浦の旧市街まで', '从牛沼河口到西归浦老城区', '從牛沼河口到西歸浦舊城區') },
  'day-4': { name: title('Northeast coast: Hamdeok to Sehwa', '咸徳から細花まで 北東の海岸', '从咸德到细花的东北海岸', '從咸德到細花的東北海岸') },
  'day-5': {
    name: title('Back to the airport: Jeju City sea and old town', '空港へ戻る道、済州市の海と旧市街', '回机场的路上：济州市海景与老城区', '回機場的路上：濟州市海景與舊城區'),
  },
  'meal-1': { name: title('A meal with a view of Sanbangsan', '山房山を眺める一食', '望着山房山吃一餐', '望著山房山吃一餐') },
  'meal-2': { name: title('Sehwa sea and abalone rice', '細花の海とアワビご飯', '细花海景与鲍鱼饭', '細花海景與鮑魚飯') },
  'meal-3': { name: title('A break by the Aewol sea', '涯月の海でひと休み', '在涯月海边小憩', '在涯月海邊小憩') },
  'meal-4': { name: title('A loop along the Jungmun sea', '中文の海をひと回り', '中文海岸一圈', '中文海岸一圈') },
  'meal-5': { name: title('Hyeopjae sea and Hallim desserts', '挟才の海と翰林のデザート', '挟才海景与翰林甜点', '挾才海景與翰林甜點') },
  'drive-1': { name: title('West along the Aewol coast', '涯月の海岸に沿って西へ', '沿涯月海岸向西', '沿涯月海岸向西') },
  'drive-2': { name: title('Blue sea from Gimnyeong to Sehwa', '金寧から細花まで 青い海', '从金宁到细花的蔚蓝大海', '從金寧到細花的蔚藍大海') },
  'drive-3': { name: title('From Sanbangsan to Songaksan', '山房山から松岳山まで', '从山房山到松岳山', '從山房山到松嶽山') },
  'drive-4': { name: title('Mid-mountain forests and oreum', '中山間の森とオルム', '中山间的森林与寄生火山', '中山間的森林與寄生火山') },
  'drive-5': { name: title('South coast: Pyoseon to Namwon', '表善から南元へ 南の海岸', '从表善到南元的南部海岸', '從表善到南元的南部海岸') },
  'olle-1': {
    name: title('Olle Course 1 toward Seongsan', '城山へ向かうオルレ1コース', '走向城山的偶来1号路线', '走向城山的偶來1號路線'),
    tip: title(
      'The first climb, Malmi Oreum, may leave you short of breath. A separate 4.6 km wheelchair section runs from the old Jongdal-ri salt fields to the Seongsan floodgate entrance. The sections below add up to about 4 hours 30 minutes of activity; allow 5 to 6 hours with photos and breaks. If you need to return to the start, arrange your transport back separately.',
      '最初の上り坂のマルミオルムでは息が切れることがあります。鐘達里の旧塩田から城山の水門入口までは、別に案内されている車いす利用区間が4.6kmあります。下の区間ごとの活動時間は約4時間30分です。写真撮影と休憩を含めて5～6時間をみてください。出発地点に戻る場合は、帰りの交通手段を別に確保してください。',
      '第一段上坡马尾峰可能会让人气喘。从终达里旧盐田到城山闸门入口，另设有4.6公里的轮椅通行路段。下列各段活动时间合计约4小时30分，加上拍照和休息请预留5至6小时。如需返回起点，请另行安排返程交通。',
      '第一段上坡馬尾峰可能會讓人氣喘。從終達里舊鹽田到城山水門入口，另設有4.6公里的輪椅通行路段。下列各段活動時間合計約4小時30分，加上拍照和休息請預留5至6小時。如需返回起點，請另行安排回程交通。',
    ),
  },
  'olle-2': {
    name: title('Olle Course 6: Soesokkak to Seogwipo', 'セソカクから西帰浦まで 6コース', '从牛沼河口到西归浦的6号路线', '從牛沼河口到西歸浦的6號路線'),
    tip: title(
      'Even with a one-star difficulty, it is over 10 km. The sections below add up to about 4 hours of activity; allow 4 to 5 hours with photos and breaks. If you are staying in downtown Seogwipo, it is easy to continue from the finish. The wheelchair section is listed separately from the full course, so check that section.',
      '難易度は星一つでも距離は10kmを超えます。下の区間ごとの活動時間は約4時間です。写真撮影と休憩を含めて4～5時間を確保してください。西帰浦市内に泊まるなら、終点からの移動が便利です。車いす利用区間は全コースとは別に案内されているので、該当区間を確認してください。',
      '虽然难度只有一颗星，全程仍超过10公里。下列各段活动时间约4小时，加上拍照和休息请预留4至5小时。如果住在西归浦市区，从终点衔接行程很方便。轮椅通行路段与全程分开公布，请确认相应路段。',
      '雖然難度只有一顆星，全程仍超過10公里。下列各段活動時間約4小時，加上拍照和休息請預留4至5小時。如果住在西歸浦市區，從終點銜接行程很方便。輪椅通行路段與全程分開公告，請確認相應路段。',
    ),
  },
  'olle-3': {
    name: title('Olle Course 7 past Oedolgae', 'ウェドルゲを通る7コース', '途经独立岩的7号路线', '途經獨立岩的7號路線'),
    tip: title(
      'You walk along Subong-ro and the coast. The sections below add up to about 4 hours of activity; allow 4 to 5 hours with photos and breaks. The route around Beophwan Port has changed before, so follow the Olle markers on site and the latest course map.',
      'スボンロと海岸を通って歩きます。下の区間ごとの活動時間は約4時間です。写真撮影と休憩を含めて4～5時間を確保してください。法還浦口の一帯はルートが変更されたことがあるため、現地のオルレの標識と最新のコース地図に従ってください。',
      '途经秀峰路和海岸。下列各段活动时间约4小时，加上拍照和休息请预留4至5小时。法还浦口一带的路线曾有变更，请按现场的偶来标识和最新路线图行走。',
      '途經秀峰路和海岸。下列各段活動時間約4小時，加上拍照和休息請預留4至5小時。法還浦口一帶的路線曾有變更，請依現場的偶來標示和最新路線圖行走。',
    ),
  },
  'olle-4': {
    name: title('Olle Course 21: Hado to Jongdal', '下道から終達まで 21コース', '从下道到终达的21号路线', '從下道到終達的21號路線'),
    tip: title(
      'The stairs up Jimibong are the main climb. You can take a detour that avoids the climb, but the view will be different. The activity time below is about 4 hours; allow around 4 hours 30 minutes with breaks. If you plan to return to the start, you may need to walk further to the bus stop, so check your way back.',
      '地尾峰を登る階段が主な上り坂です。坂を避ける迂回路も選べますが、眺めは変わります。下の活動時間は約4時間です。休憩を含めて4時間30分前後をみてください。終点から出発地点へ戻る予定なら、バス停まで追加で歩く場合があるので、帰り道を確認してください。',
      '登地尾峰的台阶是主要爬坡路段。可以选择避开爬坡的绕行路，但风景会不同。下列活动时间约4小时，含休息请预留4小时30分左右。如果打算从终点返回起点，可能还需步行到公交车站，请事先确认返程路线。',
      '登地尾峰的階梯是主要爬坡路段。可以選擇避開爬坡的替代道路，但風景會不同。下列活動時間約4小時，含休息請預留4小時30分左右。如果打算從終點返回起點，可能還需步行到公車站，請事先確認回程路線。',
    ),
  },
  'olle-5': {
    name: title('Olle Course 9: Daepyeong to Hwasun', '大坪から和順まで 9コース', '从大坪到和顺的9号路线', '從大坪到和順的9號路線'),
    tip: title(
      'The sections below add up to about 4 hours of activity; it is best to allow 4 to 5 hours with photos and breaks. Follow the Olle markers on the oreum and valley trails, and check your transport back to the start in advance.',
      '下の区間ごとの活動時間は約4時間です。写真撮影と休憩を加えて4～5時間を確保するのがおすすめです。オルムと渓谷の道では現地のオルレの標識に従い、出発地点へ戻る交通手段を事前に確認してください。',
      '下列各段活动时间约4小时，加上拍照和休息建议预留4至5小时。在寄生火山和溪谷路段请按现场的偶来标识行走，并事先确认返回起点的交通方式。',
      '下列各段活動時間約4小時，加上拍照和休息建議預留4至5小時。在寄生火山和溪谷路段請依現場的偶來標示行走，並事先確認返回起點的交通方式。',
    ),
  },
};
