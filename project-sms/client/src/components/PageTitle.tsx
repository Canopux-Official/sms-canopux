import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

/** The heading at the top of every admin and student page. */
export default function PageTitle({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="h5" component="h1" color="text.primary">{title}</Typography>
      {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
    </Box>
  );
}
