// The one look of Vidyorbit: font, colours, corners and sidebar.
// project-sms/client and project-sms/master-admin-sms each hold an identical copy of this file;
// change both together. The font file is in public/fonts (the product page uses the same one).
import { createTheme, responsiveFontSizes } from '@mui/material/styles';

const FONT = '"Anek Latin", "Segoe UI", system-ui, sans-serif';
const heading = (fontWeight: number) => ({ fontFamily: FONT, fontWeight, fontStretch: '112%', letterSpacing: '-0.01em' });

const theme = createTheme({
  palette: {
    primary: { main: '#0b2021', light: '#203A43', contrastText: '#ffffff' },
    secondary: { main: '#FFD700', light: '#FFE57F', dark: '#C79100', contrastText: '#0F2027' },
    error: { main: '#d32f2f' },
    success: { main: '#2e7d32' },
    text: { primary: '#0F2027', secondary: '#546e7a' },
    background: { default: '#fdfbf7', paper: '#ffffff' },
  },
  typography: {
    fontFamily: FONT,
    h1: heading(800),
    h2: heading(700),
    h3: heading(700),
    h4: heading(700),
    h5: heading(700),
    h6: heading(700),
    button: { fontWeight: 600, textTransform: 'none' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
  },
});

export default responsiveFontSizes(theme);

/** The sidebar, the same for students, institute admins and the master admin. */
export const SIDEBAR_WIDTH = 240;
export const SIDEBAR_GOLD = '#FFD700';

export const navItemSx = (active: boolean) => ({
  minHeight: 46,
  px: 1.75,
  mb: 0.25,
  borderRadius: 1,
  borderLeft: `3px solid ${active ? SIDEBAR_GOLD : 'transparent'}`,
  color: '#ffffff',
  bgcolor: active ? 'rgba(255,215,0,0.08)' : 'transparent',
  '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
});

export const navIconSx = (active: boolean) => ({
  minWidth: 0,
  mr: 1.75,
  color: active ? SIDEBAR_GOLD : '#ffffff',
});

export const navTextProps = (active: boolean) => ({
  fontSize: '0.95rem',
  fontWeight: active ? 600 : 400,
  noWrap: true,
});
