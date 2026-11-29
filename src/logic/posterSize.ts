/** How wide one capital letter of the poster font is, as a share of the font size. Measured on Dela Gothic One. */
const LETTER_WIDTH = 0.95;

/**
 * The biggest font size, up to `max`, at which the longest word of `text` fits in `width`.
 * Titles may still wrap between words; this only stops a word breaking in the middle.
 * A width of 0 means "not measured yet" and gives `max`.
 */
export function posterSize(text: string, max: number, width: number, min = 22): number {
  if (width <= 0) return max;
  const longest = Math.max(1, ...text.split(/\s+/).map((word) => word.length));
  return Math.max(min, Math.min(max, Math.floor(width / (longest * LETTER_WIDTH))));
}
