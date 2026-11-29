import { posterSize } from '../posterSize';

describe('posterSize', () => {
  it('keeps the largest size when the longest word fits', () => {
    expect(posterSize('Push', 52, 340)).toBe(52);
  });

  it('shrinks so the longest word fits on one line', () => {
    expect(posterSize('Programs', 52, 340)).toBe(44);
    expect(posterSize('Ice Cream Fitness 5x5', 52, 340)).toBe(51);
  });

  it('never goes below the smallest size', () => {
    expect(posterSize('Supercalifragilistic', 52, 200)).toBe(22);
  });

  it('gives the largest size before the width is known', () => {
    expect(posterSize('Programs', 52, 0)).toBe(52);
  });
});
