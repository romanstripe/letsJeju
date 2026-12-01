// 목록 순서 바꾸기: 꾹 누른 뒤 끌어서 옮긴다. 그냥 쓸어 넘기면 평소처럼 스크롤된다.
// 목록(listRef)의 자식 하나가 항목 하나. move(id, 자리)는 항상 최신 목록을 기준으로 동작해야 한다.
import { useCallback, useEffect, useRef, useState } from 'react';

const HOLD_MS = 350;
const SLOP = 8; // 이만큼 움직이면 꾹 누른 것이 아니라 스크롤
const EDGE = 40; // 가장자리에 가져가면 따라 스크롤

export function useDragSort(enabled, move, scrollSelector) {
  const listRef = useRef(null);
  const press = useRef(null);
  const dragged = useRef(false);
  const [dragId, setDragId] = useState(null);

  const end = useCallback(() => {
    press.current?.stop();
    press.current = null;
    setDragId(null);
  }, []);

  // 끄는 동안 화면이 같이 스크롤되지 않게 막는다. 손가락이 닿기 전부터 듣고 있어야 먹는다.
  useEffect(() => {
    if (!enabled) return undefined;
    const block = (event) => {
      if (press.current?.active && event.cancelable) event.preventDefault();
    };
    window.addEventListener('touchmove', block, { passive: false });
    return () => {
      window.removeEventListener('touchmove', block);
      end();
    };
  }, [enabled, end]);

  const onPointerDown = (event, id) => {
    if (!enabled || event.button !== 0) return;
    end();
    dragged.current = false;
    const { pointerId, clientX, clientY } = event;
    const state = { active: false };

    const onMove = (e) => {
      if (e.pointerId !== pointerId) return;
      if (!state.active) {
        if (Math.hypot(e.clientX - clientX, e.clientY - clientY) > SLOP) end();
        return;
      }
      const list = listRef.current;
      const scroller = list.closest(scrollSelector);
      if (scroller) {
        const box = scroller.getBoundingClientRect();
        if (e.clientY < box.top + EDGE) scroller.scrollTop -= 12;
        else if (e.clientY > box.bottom - EDGE) scroller.scrollTop += 12;
      }
      // 끄는 항목을 뺀 나머지 중 손가락보다 위에 있는 개수가 새 자리
      const to = [...list.children].filter((node) => {
        const box = node.getBoundingClientRect();
        return node.dataset.id !== String(id) && box.top + box.height / 2 < e.clientY;
      }).length;
      move(id, to);
    };
    const onUp = (e) => e.pointerId === pointerId && end();

    const timer = setTimeout(() => {
      state.active = true;
      dragged.current = true;
      setDragId(id);
    }, HOLD_MS);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    state.stop = () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    press.current = state;
  };

  // 방금 끌었다면 손을 뗄 때 생기는 클릭은 무시한다
  const wasDragged = () => {
    const result = dragged.current;
    dragged.current = false;
    return result;
  };

  return { listRef, dragId, onPointerDown, wasDragged };
}
