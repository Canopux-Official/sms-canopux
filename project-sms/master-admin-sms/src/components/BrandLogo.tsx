import { Box, Stack, Typography } from '@mui/material';
import vidyorbitOnDark from '../assets/brand/vidyorbit-on-dark.png';
import vidyorbitOnLight from '../assets/brand/vidyorbit-on-light.png';
import canopuxOnDark from '../assets/brand/canopux-on-dark.svg';
import canopuxOnLight from '../assets/brand/canopux-on-light.svg';

/** `on` is what the logo sits on; `height` is the height of the Vidyorbit logo. */
export function VidyorbitLogo({ on, height = 30 }: { on: 'dark' | 'light'; height?: number }) {
  return (
    <Box component="img" src={on === 'dark' ? vidyorbitOnDark : vidyorbitOnLight} alt="Vidyorbit" sx={{ display: 'block', height, width: 'auto', alignSelf: 'flex-start' }} />
  );
}

export function CanopuxCredit({ on }: { on: 'dark' | 'light' }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1}>
      <Typography variant="caption" sx={{ color: on === 'dark' ? 'rgba(255,255,255,0.7)' : 'text.secondary', lineHeight: 1 }}>
        A product of
      </Typography>
      <Box component="img" src={on === 'dark' ? canopuxOnDark : canopuxOnLight} alt="Canopux" sx={{ display: 'block', height: 13, width: 'auto' }} />
    </Stack>
  );
}
