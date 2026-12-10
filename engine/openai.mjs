// OpenAI 요청은 모두 여기를 거친다 (메모, 대본, 피처드 사진 고르기, 대본 번역).
// 모델을 바꾸려면 .env.local 의 OPENAI_MODEL 을 적거나 아래 DEFAULT_MODEL 을 고친다
import { env } from '../scripts/env.mjs';

const API = 'https://api.openai.com/v1/responses';
const DEFAULT_MODEL = 'gpt-6.2-sol';

// 안내 문구만 보여 주고 끝낼 에러
export class Stop extends Error {}

export const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const list = (items) => ({ type: 'array', items });
export const text = { type: 'string' };
export const integer = { type: 'integer' };

// .env.local 도 여기서 읽는다
export function openaiConfig() {
  const { OPENAI_API_KEY: key } = env('OPENAI_API_KEY');
  return { key, model: process.env.OPENAI_MODEL || DEFAULT_MODEL };
}

// JSON 형식으로 답을 받는다. extra 는 요청에 더할 값 (웹 검색 도구 등)
export async function ask({ key, model, system, user, name, schema, extra = {}, timeout = 300_000 }) {
  const mask = (value) => String(value).replaceAll(key, '***');
  let res, body;
  try {
    res = await fetch(API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        store: false,
        input: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        text: { format: { type: 'json_schema', name, strict: true, schema } },
        ...extra,
      }),
      signal: AbortSignal.timeout(timeout),
    });
    body = await res.text();
  } catch (err) {
    throw new Stop(mask(`OpenAI 요청 실패: ${err.message} ${err.cause?.message ?? ''}`));
  }
  if (!res.ok) throw new Stop(mask(`OpenAI 에러 HTTP ${res.status} (모델 ${model})\n${body.slice(0, 1000)}`));

  const data = JSON.parse(body);
  if (data.status !== 'completed') {
    throw new Stop(mask(`응답이 끝나지 않았습니다: ${data.status} ${data.incomplete_details?.reason ?? data.error?.message ?? ''}`));
  }
  const content = (data.output ?? []).filter((item) => item.type === 'message').flatMap((item) => item.content ?? []);
  const refusal = content.find((item) => item.type === 'refusal');
  if (refusal) throw new Stop(`AI 가 거절했습니다: ${refusal.refusal}`);
  const output = content.filter((item) => item.type === 'output_text').map((item) => item.text).join('');
  if (!output) throw new Stop('응답에 글이 없습니다.');
  return { data, result: JSON.parse(output) };
}
