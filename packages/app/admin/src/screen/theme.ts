import { defaultDarkTheme, defaultLightTheme, type RaThemeOptions } from 'react-admin';

const shared: Partial<RaThemeOptions> = {
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: 13,
  },
};

const componentsOver = (
  components: RaThemeOptions['components'],
): RaThemeOptions['components'] => ({
  ...components,
  MuiButton: { styleOverrides: { root: { textTransform: 'none' } } },
  MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
  MuiCard: { defaultProps: { variant: 'outlined' } },
});

/** React Admin's own theme, in the green of Fougere. */
export const lightTheme: RaThemeOptions = {
  ...defaultLightTheme,
  ...shared,
  components: componentsOver(defaultLightTheme.components),
  palette: {
    mode: 'light',
    primary: { main: '#17784a' },
    secondary: { main: '#17784a' },
    background: { default: '#fbfbfb' },
  },
};

export const darkTheme: RaThemeOptions = {
  ...defaultDarkTheme,
  ...shared,
  components: componentsOver(defaultDarkTheme.components),
  palette: { mode: 'dark', primary: { main: '#5cc78f' }, secondary: { main: '#5cc78f' } },
};
