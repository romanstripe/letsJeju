// 지점 파일(content/places/<id>.json)을 읽고 쓰는 곳
import { readFile, writeFile } from 'node:fs/promises';

export const ROOT = new URL('../', import.meta.url);
export const PLACES = new URL('content/places/', ROOT);

export const readJson = async (url) => JSON.parse(await readFile(url, 'utf8'));

// 좌표와 구간은 한 줄로 보여서 손으로 고치기 쉽게
const format = (value) =>
  JSON.stringify(value, null, 2)
    .replace(/"좌표": \[\s+([\d.]+),\s+([\d.]+)\s+\]/g, '"좌표": [$1, $2]')
    .replace(/\{\s+"text": (".*"),\s+"사진": (".*")\s+\}/g, '{ "text": $1, "사진": $2 }') + '\n';

export const writePlace = (place) => writeFile(new URL(`${place.id}.json`, PLACES), format(place), 'utf8');
