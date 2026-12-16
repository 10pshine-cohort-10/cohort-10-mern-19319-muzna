import { excerpt, formatDate, htmlToText, initials } from './format';

describe('format utils', () => {
  test('htmlToText strips tags and collapses whitespace', () => {
    expect(htmlToText('<h1>Title</h1>\n<p>Some   <b>bold</b> text</p>')).toBe('Title Some bold text');
    expect(htmlToText('')).toBe('');
  });

  test('excerpt truncates long text with an ellipsis', () => {
    const long = `<p>${'word '.repeat(60)}</p>`;
    const out = excerpt(long, 50);
    expect(out.length).toBeLessThanOrEqual(51);
    expect(out.endsWith('…')).toBe(true);
    expect(excerpt('<p>short</p>')).toBe('short');
  });

  test('formatDate gives relative labels for recent dates', () => {
    const now = new Date('2026-01-10T12:00:00Z');
    expect(formatDate('2026-01-10T11:59:40Z', now)).toBe('just now');
    expect(formatDate('2026-01-10T11:30:00Z', now)).toBe('30 min ago');
    expect(formatDate('2026-01-10T09:00:00Z', now)).toBe('3 h ago');
    expect(formatDate('2026-01-08T12:00:00Z', now)).toBe('2 d ago');
    expect(formatDate('not a date')).toBe('');
  });

  test('formatDate falls back to an absolute date for old values', () => {
    const now = new Date('2026-01-10T12:00:00Z');
    expect(formatDate('2025-06-01T12:00:00Z', now)).toMatch(/2025/);
  });

  test('initials takes the first letters of up to two words', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('grace brewster murray hopper')).toBe('GB');
    expect(initials('')).toBe('');
  });
});
