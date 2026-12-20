import { Box, type SxProps, type Theme } from '@mui/material';
import vidyorbitOnDark from '../assets/brand/vidyorbit-on-dark.png';
import vidyorbitOnLight from '../assets/brand/vidyorbit-on-light.png';
import canopuxOnDark from '../assets/brand/canopux-on-dark.svg';
import canopuxOnLight from '../assets/brand/canopux-on-light.svg';

interface PoweredByProps {
  /** What the logos sit on. */
  on: 'dark' | 'light';
  sx?: SxProps<Theme>;
}

/** The product's signature. The institute's own name and logo always come first on the page. */
export default function PoweredBy({ on, sx }: PoweredByProps) {
  const dark = on === 'dark';
  return (
    <Box
      component="a"
      href="https://vidyorbit.canopux.org"
      target="_blank"
      rel="noopener"
      aria-label="Powered by Vidyorbit, by Canopux"
      sx={[
        {
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap',
          columnGap: 0.75, rowGap: 0.75, textDecoration: 'none', fontSize: 11.5, lineHeight: 1,
          color: dark ? 'rgba(255,255,255,0.72)' : 'text.secondary',
          '& img': { display: 'block', width: 'auto' },
          '& > span': { display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <span>
        Powered by <img src={dark ? vidyorbitOnDark : vidyorbitOnLight} alt="" style={{ height: 18 }} />
      </span>
      <span>
        by <img src={dark ? canopuxOnDark : canopuxOnLight} alt="" style={{ height: 11 }} />
      </span>
    </Box>
  );
}
