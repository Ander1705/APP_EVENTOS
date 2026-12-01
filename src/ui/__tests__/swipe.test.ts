import { swipeDecision } from '../swipe';
import { describe, expect, it } from '@jest/globals';

describe('swipeDecision', () => {
  it.each([
    [150, 0, 'complete'],
    [140, 0, 'none'],
    [60, 1100, 'complete'],
    [30, 1100, 'none'],
    [60, 900, 'none'],
    [-150, 0, 'cancel'],
    [-60, -1100, 'cancel'],
    [150, -900, 'none'],
    [-150, 400, 'none'],
  ] as const)('decide (%i, %i)', (translation, velocity, expected) => {
    expect(swipeDecision(translation, velocity, 360)).toBe(expected);
  });
});
