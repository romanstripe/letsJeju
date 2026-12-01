// 장소 목록을 불러오는 곳은 여기 하나.
// 미리 만들어 둔 파일 (public/api-data, npm run data). ko 는 전체 값이고,
// 다른 언어 파일에는 그 언어 이름(공식 또는 음역)과, 번역이 있는 지역, 소개글만 있다.
// 파일이 없으면 한국어를 쓴다.
const requests = new Map();

// 파일이 없으면 null. (개발 서버는 없는 파일에 index.html 을 200 으로 보내므로 형식까지 본다)
function loadFile(url) {
  if (!requests.has(url)) {
    requests.set(
      url,
      fetch(url)
        .then((res) => {
          if (res.status === 404 || (res.ok && !res.headers.get('content-type')?.includes('json'))) return null;
          if (!res.ok) throw new Error(`${url} ${res.status}`);
          return res.json();
        })
        .catch((err) => {
          requests.delete(url); // 다음에 다시 시도
          throw err;
        }),
    );
  }
  return requests.get(url);
}

async function loadKorean(name) {
  const list = await loadFile(`/api-data/ko/${name}.json`);
  if (!list) throw new Error(`/api-data/ko/${name}.json 이 없습니다 (npm run data)`);
  return list;
}

const loadOther = (name, lang) =>
  lang === 'ko'
    ? Promise.resolve(null)
    : loadFile(`/api-data/${lang}/${name}.json`).catch((err) => {
        console.error(err.message);
        return null;
      });

// 장소, 식당·카페: 한국어 위에 번역된 글자를 덮는다.
// koTitle 은 아래에 작게 보여주고 같은 곳인지 볼 때, textLang, regionLang, introLang 은 글꼴(lang 속성)에 쓴다.
const merged = new Map();
function loadTranslated(name, lang = 'ko') {
  const key = `${name}:${lang}`;
  if (!merged.has(key)) {
    merged.set(
      key,
      Promise.all([loadKorean(name), loadOther(name, lang)])
        .then(([korean, other]) => {
          if (!other) return korean;
          const byId = new Map(other.map((item) => [item.id, item]));
          return korean.map((item) => {
            const found = byId.get(item.id);
            if (!found) return item;
            return {
              ...item,
              title: found.title,
              region: found.region ?? item.region,
              introduction: found.introduction ?? item.introduction,
              koTitle: item.title,
              textLang: lang,
              regionLang: found.region ? lang : 'ko',
              introLang: found.introduction ? lang : 'ko',
            };
          });
        })
        .catch((err) => {
          merged.delete(key);
          throw err;
        }),
    );
  }
  return merged.get(key);
}

export const loadPlaces = (lang) => loadTranslated('places', lang);
export const loadGourmet = (lang) => loadTranslated('gourmet', lang);

// 한국어 이름 → 공식 외국어 이름
export const loadNames = async (lang) => (await loadOther('names', lang)) ?? {};

// 행사: 그 언어 파일이 있으면 그것, 없으면 한국어
export const loadEventList = async (lang = 'ko') => (await loadOther('events', lang)) ?? loadKorean('events');

// 요즘 뜨는 곳은 구글 시트를 읽는 함수 (api/trends.js)
let trendsRequest;

export function loadTrends() {
  trendsRequest ??= fetch('/api/trends')
    .then((res) => {
      if (!res.ok) throw new Error(`/api/trends ${res.status}`);
      return res.json();
    })
    .catch((err) => {
      trendsRequest = undefined;
      throw err;
    });
  return trendsRequest;
}
