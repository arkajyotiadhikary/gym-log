import { parseThemeMode, resolveScheme } from '../themeMode';

describe('parseThemeMode', () => {
  it('keeps a saved light or dark choice', () => {
    expect(parseThemeMode('light')).toBe('light');
    expect(parseThemeMode('dark')).toBe('dark');
  });

  it('follows the phone when nothing or something unknown is saved', () => {
    expect(parseThemeMode(null)).toBe('system');
    expect(parseThemeMode(undefined)).toBe('system');
    expect(parseThemeMode('purple')).toBe('system');
    expect(parseThemeMode('system')).toBe('system');
  });
});

describe('resolveScheme', () => {
  it('uses a fixed choice whatever the phone says', () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });

  it('follows the phone, and falls back to light when the phone says nothing', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('system', 'unspecified')).toBe('light');
  });
});
