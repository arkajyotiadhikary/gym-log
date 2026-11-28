import { delta, formatDelta, formatWeight } from '../delta';
import { s } from './fixtures';

describe('delta', () => {
  it('is a kg delta when the weight went up, whatever the reps did', () => {
    expect(delta(s(62.5, 6), s(60, 8))).toEqual({ kind: 'kg', amount: 2.5 });
  });

  it('is a reps delta when the weight is the same and the reps went up', () => {
    expect(delta(s(60, 10), s(60, 8))).toEqual({ kind: 'reps', amount: 2 });
  });

  it('is null for the same numbers, fewer reps or less weight', () => {
    expect(delta(s(60, 8), s(60, 8))).toBeNull();
    expect(delta(s(60, 7), s(60, 8))).toBeNull();
    expect(delta(s(57.5, 12), s(60, 8))).toBeNull();
  });
});

describe('formatting', () => {
  it('shows bodyweight as BW and keeps half kilos', () => {
    expect(formatWeight(0)).toBe('BW');
    expect(formatWeight(22.5)).toBe('22.5');
    expect(formatWeight(60)).toBe('60');
  });

  it('formats the tag', () => {
    expect(formatDelta({ kind: 'kg', amount: 2.5 })).toBe('+2.5 kg');
    expect(formatDelta({ kind: 'reps', amount: 1 })).toBe('+1 rep');
    expect(formatDelta({ kind: 'reps', amount: 2 })).toBe('+2 reps');
  });
});
