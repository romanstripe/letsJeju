import { useState } from 'react';

// 상세 창에서 코스에 담으면 창이 부드럽게 사라진 뒤 닫힌다 (모양은 app.css 의 .is-leaving).
// 사라지는 중에 다른 곳을 열면 그 창은 닫지 않도록 담은 곳의 번호로 기억한다.
export function useLeaveAfterAdd(id, onClose) {
  const [leavingId, setLeavingId] = useState(null);
  const leaving = leavingId === id;
  return {
    leave: () => setLeavingId(id),
    boxProps: (className) => ({
      className: leaving ? `${className} is-leaving` : className,
      onAnimationEnd: (event) => {
        if (!leaving || event.target !== event.currentTarget) return;
        setLeavingId(null);
        onClose();
      },
    }),
  };
}
