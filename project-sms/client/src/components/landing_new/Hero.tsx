import { Box, Button, Container, Typography } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { DEEP, GOLD, scrollToSection } from './site'

interface Stat { target: number; suffix: string; divisor: number; label: string }

interface HeroProps {
  orgName?: string
  data?: { heading?: React.ReactNode; subheading?: string; stats?: Stat[]; image?: string } | null
  /** Links to the sections this page really has. */
  sections: string[]
}

export default function Hero({ data, orgName = 'our institute', sections }: HeroProps) {
  const image = data?.image
  const stats = data?.stats ?? []

  return (
    <Box id="hero" component="section" sx={{ position: 'relative', bgcolor: DEEP, color: '#fff', overflow: 'hidden' }}>
      {/* The photo fills the right side up to the edge of the screen; on phones it sits below the text */}
      {image && (
        <Box
          component="img"
          src={image}
          alt=""
          sx={{
            display: { xs: 'none', md: 'block' },
            position: 'absolute', top: 0, right: 0, width: '46%', height: '100%',
            objectFit: 'cover', borderBottomLeftRadius: 140,
          }}
        />
      )}

      <Container maxWidth="lg" sx={{ position: 'relative' }}>
        <Box sx={{
          width: image ? { xs: '100%', md: '52%' } : '100%',
          pr: { md: image ? 7 : 0 },
          minHeight: { md: image ? 660 : 520 },
          pt: { xs: 14, md: 17 }, pb: { xs: 6, md: 10 },
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
        }}>
          <Typography sx={{ color: GOLD, fontWeight: 600, fontSize: { xs: '1.05rem', md: '1.2rem' }, mb: 2 }}>
            {orgName}
          </Typography>
          <Typography variant="h1" sx={{
            fontSize: { xs: '2.75rem', sm: '3.6rem', md: image ? '4rem' : '5rem' },
            lineHeight: 1.02, letterSpacing: '-0.03em', textWrap: 'balance', maxWidth: 900, overflowWrap: 'anywhere',
          }}>
            {data?.heading || `Welcome to ${orgName}`}
          </Typography>
          <Typography sx={{ mt: 3, maxWidth: 500, fontSize: { xs: '1.1rem', md: '1.25rem' }, lineHeight: 1.55, color: 'rgba(255,255,255,0.82)' }}>
            {data?.subheading || `See what we teach at ${orgName}, and get in touch to join.`}
          </Typography>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 4.5 }}>
            {sections.includes('#courses') && (
              <Button
                size="large" variant="contained" color="secondary" disableElevation
                endIcon={<ArrowForwardIcon />}
                onClick={() => scrollToSection('#courses')}
                sx={{ px: 3.5, py: 1.5, fontSize: '1.05rem' }}
              >
                See our courses
              </Button>
            )}
            <Button
              size="large" variant="outlined"
              onClick={() => scrollToSection('#footer')}
              sx={{ px: 3.5, py: 1.5, fontSize: '1.05rem', color: '#fff', borderColor: 'rgba(255,255,255,0.45)', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}
            >
              Contact us
            </Button>
          </Box>

          {stats.length > 0 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: { xs: 4, md: 6 }, rowGap: 3, mt: { xs: 6, md: 8 } }}>
              {stats.map((stat) => (
                <Box key={stat.label}>
                  <Typography sx={{ fontWeight: 700, fontStretch: '112%', fontSize: { xs: '2rem', md: '2.5rem' }, lineHeight: 1, color: GOLD }}>
                    {Math.floor(stat.target / (stat.divisor || 1)).toLocaleString('en-IN')}{stat.suffix}
                  </Typography>
                  <Typography sx={{ mt: 0.75, color: 'rgba(255,255,255,0.75)' }}>{stat.label}</Typography>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Container>

      {image && (
        <Box
          component="img"
          src={image}
          alt=""
          sx={{ display: { xs: 'block', md: 'none' }, width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderTopLeftRadius: 72 }}
        />
      )}
    </Box>
  )
}
