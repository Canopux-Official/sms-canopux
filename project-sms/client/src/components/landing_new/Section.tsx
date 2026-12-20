import type { ReactNode } from 'react'
import { Box, Container, Typography } from '@mui/material'
import { INK } from './site'

/** The heading style shared by every section. */
export function SectionHeading({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 3, mb: { xs: 4, md: 6 } }}>
      <Box>
        <Typography variant="h2" sx={{ fontSize: { xs: '2.1rem', sm: '2.6rem', md: '3.25rem' }, lineHeight: 1.05, letterSpacing: '-0.025em', textWrap: 'balance' }}>
          {title}
        </Typography>
        {text && (
          <Typography sx={{ mt: 1.5, maxWidth: 520, color: 'text.secondary', fontSize: { xs: '1.05rem', md: '1.15rem' }, lineHeight: 1.55 }}>
            {text}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  )
}

export default function Section({ id, tone = 'cream', children }: { id: string; tone?: 'cream' | 'white'; children: ReactNode }) {
  return (
    <Box id={id} component="section" sx={{ py: { xs: 8, md: 13 }, bgcolor: tone === 'cream' ? 'background.default' : '#fff', color: INK, scrollMarginTop: 64 }}>
      <Container maxWidth="lg">{children}</Container>
    </Box>
  )
}
