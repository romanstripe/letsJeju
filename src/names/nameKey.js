// names.json 의 키: 띄어쓰기와 대소문자를 무시한 한국어 이름
export const nameKey = (name) => name.toLowerCase().replace(/\s/g, '');
