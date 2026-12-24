import { useState } from 'react';
import { deviceToday } from '../dates.js';

const NAME = 'Roz: today’s questions';

/** A repeating event in the learner's own calendar, so reminders need no emails or permissions. */
export default function Reminder({ timezone }) {
  const [time, setTime] = useState('20:00');
  const day = deviceToday().replaceAll('-', '');
  const [h, m] = (time || '20:00').split(':').map(Number);
  const end = Math.min(h * 60 + m + 10, 23 * 60 + 59);
  const pad = (n) => String(n).padStart(2, '0');
  const from = `${day}T${pad(h)}${pad(m)}00`, to = `${day}T${pad(Math.floor(end / 60))}${pad(end % 60)}00`;
  const link = `${location.origin}/today`;
  const google = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: NAME, details: link, dates: `${from}/${to}`, ctz: timezone, recur: 'RRULE:FREQ=DAILY' })}`;
  const file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Roz//Daily//EN', 'BEGIN:VEVENT', `UID:roz-daily@${location.hostname}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${from}`, `DTEND:${to}`, 'RRULE:FREQ=DAILY', `SUMMARY:${NAME}`, `DESCRIPTION:${link}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${NAME}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  return (
    <section className="sheet" id="reminder">
      <h2>Daily reminder</h2>
      <p>Put a repeating event in your calendar at a time that suits you.</p>
      <label>Remind me at<input type="time" value={time} required onChange={(e) => setTime(e.target.value)} /></label>
      <div className="settings-row">
        <a className="btn btn-main" href={google} target="_blank" rel="noreferrer">Add to Google Calendar</a>
        <a className="btn btn-line" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(file)}`} download="roz-daily.ics">Use another calendar</a>
      </div>
    </section>
  );
}
