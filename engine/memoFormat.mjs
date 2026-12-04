// 메모 파일의 모양. memo.mjs 가 쓰고 generate.mjs 가 읽는다.

export const CANDIDATES = '현장 디테일 후보';

// 대본을 만들 AI 에게 보낼 메모: 주석과 출처 링크를 빼고, 후보는 [x] 로 체크한 것만 "현장 디테일"로 바꾼다
export function memoForScript(source) {
  let checked = 0;
  let unchecked = 0;
  const memo = source
    .replace(/\r\n/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/^(?=## )/m)
    .map((section) => {
      if (!section.startsWith(`## ${CANDIDATES}`)) return section;
      const picked = [];
      for (const line of section.split('\n')) {
        const found = line.match(/^\s*[-*]\s*\[\s*([xX]?)\s*\]\s*(.+)$/);
        if (!found) continue;
        if (found[1]) picked.push(`- ${found[2]}`);
        else unchecked += 1;
      }
      checked = picked.length;
      return picked.length ? `## 현장 디테일\n\n${picked.join('\n')}\n\n` : '';
    })
    .join('')
    .replace(/^- 출처:.*$/gm, '')
    .replace(/\s*\(\[[^\]]*\]\([^\s]*\)\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { memo, checked, unchecked };
}
