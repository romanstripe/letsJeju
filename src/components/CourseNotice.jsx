import Icon from './Icon.jsx';
import { useNames } from '../names/NamesProvider.jsx';

// 코스에 담은 뒤 아래에 잠깐 뜨는 알림. 나의 코스 화면에서는 이동 버튼을 숨긴다.
export default function CourseNotice({ course, t, onGo }) {
  const { stops, notice, close } = course;
  const { nameOf } = useNames();
  if (!notice) return null;
  const m = t.myCourse;
  const go = () => {
    close();
    onGo();
  };
  const closeButton = (
    <button type="button" className="course-toast-close" aria-label={t.events.close} onClick={close}>
      <Icon name="close" size={20} />
    </button>
  );

  if (notice.type === 'destination') {
    return (
      <div className="course-toast is-destination" role="status">
        <p>{m.destAdded}</p>
        {onGo && (
          <button type="button" className="course-toast-link" onClick={go}>
            {m.seeInCourse}
          </button>
        )}
        {closeButton}
      </div>
    );
  }

  let message = m.started;
  if (notice.type === 'added') {
    const index = stops.findIndex((stop) => stop.id === notice.id);
    if (index < 0) return null;
    if (stops.length === 1) message = m.created;
    else if (index === 0) message = m.addedFirst;
    else message = m.addedAfter.replace('{name}', nameOf(stops[index - 1].name));
  }

  return (
    <div className="course-toast" role="status">
      <p>
        {message}
        <span className="course-toast-count">{m.count.replace('{n}', stops.length)}</span>
      </p>
      {onGo && (
        <button type="button" className="course-toast-go" onClick={go}>
          {m.goCourse}
        </button>
      )}
      {closeButton}
    </div>
  );
}
