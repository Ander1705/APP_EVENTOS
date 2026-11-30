import { describe, expect, it } from '@jest/globals';
import { nextOccurrenceAfter, occurrencesBetween } from '../recurrence';
import type { RecurrenceRule } from '../recurrence';

describe('occurrencesBetween', () => {
  it.each([
    [
      { type: 'daily' },
      '2026-11-28',
      '2026-11-30',
      '2026-12-02',
      ['2026-11-30', '2026-12-01', '2026-12-02'],
    ],
    [
      { type: 'weekly', days: [1, 3, 5] },
      '2026-11-30',
      '2026-11-30',
      '2026-12-06',
      ['2026-11-30', '2026-12-02', '2026-12-04'],
    ],
    [
      { type: 'monthly', day: 31 },
      '2026-01-31',
      '2026-01-01',
      '2026-05-31',
      ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31'],
    ],
    [{ type: 'monthly', day: 31 }, '2028-01-31', '2028-02-01', '2028-02-29', ['2028-02-29']],
    [
      { type: 'monthly', day: 5 },
      '2026-12-05',
      '2026-12-01',
      '2027-02-28',
      ['2026-12-05', '2027-01-05', '2027-02-05'],
    ],
    [
      { type: 'custom', every: 2, unit: 'day' },
      '2026-11-30',
      '2026-11-30',
      '2026-12-06',
      ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-06'],
    ],
    [
      { type: 'custom', every: 2, unit: 'week' },
      '2026-11-30',
      '2026-11-30',
      '2026-12-31',
      ['2026-11-30', '2026-12-14', '2026-12-28'],
    ],
    [
      { type: 'custom', every: 3, unit: 'month' },
      '2026-01-31',
      '2026-01-01',
      '2026-12-31',
      ['2026-01-31', '2026-04-30', '2026-07-31', '2026-10-31'],
    ],
    [{ type: 'daily' }, '2027-01-10', '2026-12-01', '2026-12-31', []],
  ] as [RecurrenceRule, string, string, string, string[]][])(
    'genera ocurrencias para %o',
    (rule, anchor, from, to, expected) => {
      expect(occurrencesBetween(rule, anchor, from, to)).toEqual(expected);
    },
  );
});

describe('nextOccurrenceAfter', () => {
  it.each([
    [{ type: 'monthly', day: 31 }, '2026-01-31', '2026-01-31', '2026-02-28'],
    [{ type: 'weekly', days: [1, 3, 5] }, '2026-11-30', '2026-12-04', '2026-12-07'],
    [{ type: 'daily' }, '2026-11-30', '2026-11-30', '2026-12-01'],
  ] as [RecurrenceRule, string, string, string][])(
    'encuentra la siguiente ocurrencia para %o',
    (rule, anchor, after, expected) => {
      expect(nextOccurrenceAfter(rule, anchor, after)).toBe(expected);
    },
  );
});
