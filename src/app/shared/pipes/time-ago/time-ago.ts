import { Pipe, PipeTransform } from '@angular/core';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'always' });
const monthYear = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' });

// "just now", "5 minutes ago", "3 hours ago", "2 days ago", "3 weeks ago", "4 months ago",
// then a plain "Mar 2024" once a comment is a year old, where a count stops being easy to read.
export function timeAgo(date: string | Date, now = new Date()): string {
  const then = new Date(date);
  const elapsed = now.getTime() - then.getTime();

  // Future timestamps only come from clock skew between devices, so treat them as new.
  if (elapsed < MINUTE) return 'just now';
  if (elapsed < HOUR) return relative.format(-Math.floor(elapsed / MINUTE), 'minute');
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), 'hour');

  const days = Math.floor(elapsed / DAY);
  if (days < 7) return relative.format(-days, 'day');
  if (days < 30) return relative.format(-Math.floor(days / 7), 'week');
  if (days < 365) return relative.format(-Math.floor(days / 30), 'month');
  return monthYear.format(then);
}

// Pure, so the text is worked out when the comment renders rather than ticking live.
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(date: string | Date): string {
    return timeAgo(date);
  }
}
