import { Award, Camera, ClipboardCheck, CodeXml, Coffee, Flag, Gamepad2, Laptop, Lightbulb, MapPin, Mic, Moon, Music, Presentation, Trophy, Upload, Users, Utensils } from 'lucide-react';

const DAY = 24 * 60;
const DAY_MS = 24 * 3600 * 1000;
const TIME = /(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?\.?(?:m\b\.?)?/gi;

/** Reads "02:00–02:30 PM", "11:30 PM–06:00 AM" or "10 AM" as minutes after midnight. Anything else has no time. */
function readTimes(text) {
  const found = [...text.matchAll(TIME)].filter(([, h, m, half]) => h <= 23 && (m || half)).slice(0, 2);
  if (!found.length) return null;
  const minutes = ([, h, m, own], half = own) => (half ? (h % 12) + (/p/i.test(half) ? 12 : 0) : Number(h)) * 60 + Number(m || 0);
  const [from, to] = found;
  const end = to && minutes(to);
  let start = minutes(from);
  // In "02:00–02:30 PM" the first time borrows its half of the day from the second, unless that would put it later.
  if (to?.[3] && !from[3]) {
    start = minutes(from, to[3]);
    if (start > end) start = (start + DAY / 2) % DAY;
  }
  return { start, length: to ? (end - start + DAY) % DAY : 0 };
}

const two = (n) => String(n).padStart(2, '0');

/** "14:00" and "14:30" become "02:00–02:30 PM", the way times are shown everywhere on the site. */
export function writeTimes(from, to) {
  if (!from) return '';
  const read = (clock) => { const [h, m] = clock.split(':').map(Number); return [`${two(h % 12 || 12)}:${two(m)}`, h < 12 ? 'AM' : 'PM']; };
  const [start, half] = read(from);
  if (!to || to === from) return `${start} ${half}`;
  const [end, endHalf] = read(to);
  return `${start}${half === endHalf ? '' : ` ${half}`}–${end} ${endHalf}`;
}

/** The other way round, for the clocks in the admin panel. Null when the text says more than a time. */
export function clocksOf(text) {
  if (!text) return { from: '', to: '' };
  if (text.replace(TIME, '').replace(/[\s–—-]|\bto\b/gi, '')) return null;
  const time = readTimes(text);
  // In "10 to 11 AM" the 10 was not read as a time, so the text has to stay as it is.
  if (!time || [...text.matchAll(TIME)].length !== (time.length ? 2 : 1)) return null;
  const clock = (minutes) => `${two(Math.floor((minutes % DAY) / 60))}:${two(minutes % 60)}`;
  return { from: clock(time.start), to: time.length ? clock(time.start + time.length) : '' };
}

/** Minutes after midnight and how long it takes, or null. */
export const timeOf = (text) => readTimes(text ?? '');

/**
 * The calendar date of each day of a timeline. The admin can set it. If not, "Day 1" is the day the
 * event starts, "Day 2" the one after, and so on. Other names have no date of their own.
 */
export function datesOf(items, event) {
  const dates = {};
  for (const { day, date } of items) if (date) dates[day] ??= date;
  const start = event?.startAt?.slice(0, 10);
  if (!start) return dates;
  const last = event.endAt?.slice(0, 10) || '9999';
  for (const { day } of items) {
    const count = Number(/^day\s*(\d{1,2})$/i.exec(day)?.[1]);
    if (dates[day] || !count) continue;
    const date = new Date(Date.parse(start) + (count - 1) * DAY_MS).toISOString().slice(0, 10);
    if (date <= last) dates[day] = date;
  }
  return dates;
}

/** The symbols a stop on a timeline can have, by the name that is saved. The admin panel shows them as a list. */
export const SYMBOLS = {
  code: ['Development', CodeXml], mic: ['Talk', Mic], users: ['People', Users], food: ['Food', Utensils], cup: ['Tea or coffee', Coffee],
  present: ['Presentation', Presentation], upload: ['Submission', Upload], judge: ['Judging', ClipboardCheck], award: ['Results', Award], flag: ['Closing', Flag],
  trophy: ['Prizes', Trophy], laptop: ['Workshop', Laptop], idea: ['Ideas', Lightbulb], night: ['Night', Moon], game: ['Games', Gamepad2],
  music: ['Music', Music], camera: ['Photos', Camera], place: ['Place', MapPin],
};
const WORDS = [
  [/breakfast|lunch|dinner/i, 'food'], [/snack|coffee|tea\b|break$/i, 'cup'], [/food/i, 'food'], [/submi|upload/i, 'upload'],
  [/evaluat|judg|review/i, 'judge'], [/result|prize|award|winner/i, 'award'], [/inaugur|opening|talk|speaker|keynote/i, 'mic'],
  [/closing|end\b|finish/i, 'flag'], [/present|pitch|demo/i, 'present'], [/team|check.?in|network/i, 'users'],
];
/** The symbol the admin picked, or else the one that fits the words of the title. */
export const symbolOf = ({ icon, title }) => (Object.hasOwn(SYMBOLS, icon ?? '') ? icon : WORDS.find(([words]) => words.test(title))?.[1] ?? 'code');

/**
 * Puts the time blocks of an event on one line. Each knows whether a new day starts with it, and, if
 * its time can be read, when it starts and ends in minutes since the first midnight.
 */
export function readSchedule(items, event) {
  const dates = datesOf(items, event);
  const days = [...new Set(items.map((i) => i.day))];
  let before = null;
  return days.flatMap((day) => items.filter((i) => i.day === day)).map((item, i, all) => {
    const time = readTimes(item.time);
    const newDay = i === 0 || all[i - 1].day !== item.day;
    let start = time?.start ?? null;
    if (start !== null && before !== null) {
      // Things that overlap a little stay where they are. Otherwise an earlier time means the next day.
      start += Math.floor(before / DAY) * DAY;
      if (start < before) start = !newDay && before - start < 180 ? before : start + DAY;
    }
    before = start ?? before;
    return { ...item, date: dates[item.day] ?? '', newDay: newDay && Boolean(item.day), icon: SYMBOLS[symbolOf(item)][1], start, end: start === null ? null : start + time.length };
  });
}

/** 1170 becomes "7:30 PM". */
export function clockText(minutes) {
  const m = ((Math.round(minutes) % DAY) + DAY) % DAY;
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < DAY / 2 ? 'AM' : 'PM'}`;
}

/** 270 becomes "4 h 30 min". */
export const lengthText = (minutes) => [minutes >= 60 && `${Math.floor(minutes / 60)} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
