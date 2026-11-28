import { darkTheme, lightTheme } from '@/ui/theme';

test('light and dark themes define the same tokens', () => {
  expect(Object.keys(darkTheme).sort()).toEqual(Object.keys(lightTheme).sort());
});
