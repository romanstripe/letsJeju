// 장소 이름 비교. 띄어쓰기와 대소문자는 보지 않는다
const squash = (name) => String(name ?? '').replace(/\s/g, '').toLowerCase();

export const sameName = (a, b) => squash(a) === squash(b);
export const nameMatches = (name, query) => squash(name).includes(squash(query));
