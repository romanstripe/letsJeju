import { useContext } from 'react';
import { formatPeriod } from '../data/events.js';
import { MyCourse } from '../myCourse.js';
import { useLeaveAfterAdd } from './useLeaveAfterAdd.js';

export default function EventDetail({ event, lang, t, onClose }) {
  const e = t.events;
  const course = useContext(MyCourse);
  const added = course.has(event.title);
  const { leave, boxProps } = useLeaveAfterAdd(event.id, onClose);
  const addEvent = () => {
    course.add({ id: `event:${event.id}`, name: event.title, lat: event.lat, lng: event.lng, photo: event.photo });
    leave();
  };
  return (
    <aside {...boxProps('card events-column event-detail')}>
      <div className="card-header">
        <p className="event-meta">{formatPeriod(event, lang)}</p>
        <button type="button" className="text-button" onClick={onClose}>
          {e.close}
        </button>
      </div>
      <div className="event-detail-body">
        <h2 lang="ko">{event.title}</h2>
        {event.photo && (
          <figure>
            <img src={event.photo} alt={event.title} />
          </figure>
        )}
        <p className="event-note" lang="ko">
          {event.address}
        </p>
        {event.tel && <p className="event-note">{event.tel}</p>}
        <div className="event-booking">
          <div className="qr">{t.home.qr}</div>
          <p className="event-note">{t.home.eventNote}</p>
        </div>
      </div>
      <button type="button" className="secondary-button" disabled={added} onClick={addEvent}>
        {added ? t.myCourse.inCourse : t.map.addToCourse}
      </button>
    </aside>
  );
}
