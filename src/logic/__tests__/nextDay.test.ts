import { nextDay } from '../nextDay';
import { day, dayId } from './fixtures';

const push = day(1, 'Push', 0);
const pull = day(2, 'Pull', 1);
const legs = day(3, 'Legs', 2);

describe('nextDay', () => {
  it('is the first day when nothing is finished yet', () => {
    expect(nextDay([push, pull, legs], null)).toBe(push.id);
  });

  it('is the day after the last finished one', () => {
    expect(nextDay([push, pull, legs], push.id)).toBe(pull.id);
  });

  it('wraps around after the last day', () => {
    expect(nextDay([push, pull, legs], legs.id)).toBe(push.id);
  });

  it('does not depend on the order of the list', () => {
    expect(nextDay([legs, push, pull], pull.id)).toBe(legs.id);
  });

  it('skips a hidden day', () => {
    const pullHidden = day(2, 'Pull', 1, true);
    expect(nextDay([push, pullHidden, legs], push.id)).toBe(legs.id);
  });

  it('continues from a hidden day that was the last one finished', () => {
    const pullHidden = day(2, 'Pull', 1, true);
    expect(nextDay([push, pullHidden, legs], pullHidden.id)).toBe(legs.id);
  });

  it('is the first visible day when the last finished day is not in this program', () => {
    expect(nextDay([push, pull, legs], dayId(99))).toBe(push.id);
  });

  it('is null when there is no visible day', () => {
    expect(nextDay([], null)).toBeNull();
    expect(nextDay([day(1, 'Push', 0, true)], null)).toBeNull();
  });

  it('stays on the only day of a one-day program', () => {
    expect(nextDay([push], push.id)).toBe(push.id);
  });
});
