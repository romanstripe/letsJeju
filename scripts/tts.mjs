// 구글 Text-to-Speech 로 글을 mp3 로 만드는 곳. 혼자 실행하는 파일이 아니다.
// scripts/build-featured.mjs(한국어)와 scripts/translate-featured.mjs(다른 언어)가 쓴다.
// 목소리나 빠르기를 바꾸면 음성 해시가 달라져서 다음에 돌릴 때 전부 다시 만든다.
export const VOICE = 'ko-KR-Chirp3-HD-Achernar';
export const SPEAKING_RATE = 0.95;

// 언어별 목소리 (키는 음성 파일 이름의 언어 코드). 대만 중국어는 Chirp3 목소리가 없어 Wavenet
export const VOICES = {
  kr: { languageCode: 'ko-KR', name: VOICE },
  en: { languageCode: 'en-US', name: 'en-US-Chirp3-HD-Achernar' },
  jp: { languageCode: 'ja-JP', name: 'ja-JP-Chirp3-HD-Achernar' },
  cn: { languageCode: 'cmn-CN', name: 'cmn-CN-Chirp3-HD-Achernar' },
  zh: { languageCode: 'cmn-TW', name: 'cmn-TW-Wavenet-A' },
};

// 글 하나를 mp3 로. key 는 GOOGLE_TTS_KEY
export async function synthesize(key, text, locale = 'kr') {
  const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: { 'X-Goog-Api-Key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: VOICES[locale],
      audioConfig: { audioEncoding: 'MP3', speakingRate: SPEAKING_RATE },
    }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}\n${body}`);
  return Buffer.from(JSON.parse(body).audioContent, 'base64');
}
