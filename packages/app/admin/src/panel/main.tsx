/** What the page of the panel runs. */
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { createRoot } from 'react-dom/client';
import { fetcher } from '@fougere/app/client';
import { darkTheme, lightTheme } from '../screen/theme.js';
import { Panel } from './Panel.js';
import { SignIn } from './SignIn.js';

/** The address of the page, its calls going under it. */
const endpoint = `${location.pathname.replace(/\/$/, '')}/call`;

const signIn = new SignIn(document.documentElement.dataset.auth);

const theme = createTheme(
  matchMedia('(prefers-color-scheme: dark)').matches ? darkTheme : lightTheme,
);

createRoot(document.getElementById('root')!).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <Panel endpoint={endpoint} fetcher={fetcher} signIn={signIn} />
  </ThemeProvider>,
);
