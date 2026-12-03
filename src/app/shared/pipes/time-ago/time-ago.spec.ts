import { timeAgo } from './time-ago';

describe('timeAgo', () => {
  const now = new Date('2026-10-07T12:00:00Z');
  const ago = (ms: number) => timeAgo(new Date(now.getTime() - ms), now);

  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  it('says just now for the first minute, and for future times', () => {
    expect(ago(30_000)).toBe('just now');
    expect(ago(-5 * MINUTE)).toBe('just now');
  });

  it('counts minutes, hours, days, weeks and months', () => {
    expect(ago(5 * MINUTE)).toBe('5 minutes ago');
    expect(ago(HOUR)).toBe('1 hour ago');
    expect(ago(3 * HOUR)).toBe('3 hours ago');
    expect(ago(2 * DAY)).toBe('2 days ago');
    expect(ago(21 * DAY)).toBe('3 weeks ago');
    expect(ago(125 * DAY)).toBe('4 months ago');
  });

  it('switches to month and year after a year', () => {
    expect(timeAgo('2024-06-01T15:00:00Z', now)).toBe('Jun 2024');
  });
});
