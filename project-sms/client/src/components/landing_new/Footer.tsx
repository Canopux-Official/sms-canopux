import { Box, Button, Container, IconButton, Link, Typography } from '@mui/material'
import PhoneIcon from '@mui/icons-material/Phone'
import FacebookIcon from '@mui/icons-material/Facebook'
import InstagramIcon from '@mui/icons-material/Instagram'
import LinkedInIcon from '@mui/icons-material/LinkedIn'
import TwitterIcon from '@mui/icons-material/Twitter'
import PoweredBy from '../PoweredBy'
import LogoImg from '../../assets/brand/vidyorbit-icon.png'
import { DEEP, GOLD, INK, scrollToSection } from './site'

interface FooterData {
  brandDescription?: string
  ctaHeading?: string
  ctaSubtext?: string
  phones?: string[]
  email?: string
  address?: string
  copyrightText?: string
  socialLinks?: { facebook?: string; instagram?: string; linkedin?: string; twitter?: string }
}

interface FooterProps {
  sections: string[]
  data?: FooterData
  orgName?: string
  logoUrl?: string
  code?: string
}

const LINKS = [
  { label: 'Results', href: '#results' },
  { label: 'Courses', href: '#courses' },
  { label: 'Faculty', href: '#faculty' },
  { label: 'Questions', href: '#faq' },
  { label: 'Gallery', href: '#gallery' },
]

export default function Footer({ data, orgName, logoUrl, code, sections }: FooterProps) {
  const name = orgName || 'Our Institute'
  const phones = (data?.phones ?? []).filter(Boolean)
  const email = data?.email || ''
  const address = data?.address || ''
  const hasContact = phones.length > 0 || Boolean(email || address)
  const links = LINKS.filter((link) => sections.includes(link.href))
  const socials = [
    { label: 'Facebook', icon: <FacebookIcon />, href: data?.socialLinks?.facebook },
    { label: 'Instagram', icon: <InstagramIcon />, href: data?.socialLinks?.instagram },
    { label: 'LinkedIn', icon: <LinkedInIcon />, href: data?.socialLinks?.linkedin },
    { label: 'Twitter', icon: <TwitterIcon />, href: data?.socialLinks?.twitter },
  ].filter((s) => s.href && s.href !== '#')

  return (
    <Box id="footer" component="footer" sx={{ scrollMarginTop: 64 }}>
      <Box sx={{ bgcolor: GOLD, color: INK, py: { xs: 8, md: 11 } }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: hasContact ? '7fr 5fr' : '1fr' }, gap: { xs: 4, md: 8 }, alignItems: 'end' }}>
            <Box>
              <Typography variant="h2" sx={{ fontSize: { xs: '2.4rem', sm: '3rem', md: '4rem' }, lineHeight: 1.02, letterSpacing: '-0.03em', textWrap: 'balance', overflowWrap: 'anywhere' }}>
                {data?.ctaHeading || `Study at ${name}`}
              </Typography>
              <Typography sx={{ mt: 2, fontSize: { xs: '1.1rem', md: '1.25rem' }, maxWidth: 480 }}>
                {data?.ctaSubtext || (hasContact ? 'Contact us to ask about courses and admission.' : 'Visit our office to ask about courses and admission.')}
              </Typography>
            </Box>
            {hasContact && (
              <Box sx={{ display: 'grid', gap: 1.5, justifyItems: 'start' }}>
                {phones.map((phone) => (
                  <Button key={phone} href={`tel:${phone.replace(/[^+\d]/g, '')}`} variant="contained" size="large" disableElevation startIcon={<PhoneIcon />} sx={{ px: 3, py: 1.5, fontSize: { xs: '1.15rem', md: '1.3rem' } }}>
                    {phone}
                  </Button>
                ))}
                {email && <Link href={`mailto:${email}`} color="inherit" sx={{ mt: 1, fontSize: '1.15rem', fontWeight: 600, overflowWrap: 'anywhere' }}>{email}</Link>}
                {address && <Typography sx={{ fontSize: '1.15rem', whiteSpace: 'pre-line' }}>{address}</Typography>}
              </Box>
            )}
          </Box>
        </Container>
      </Box>

      <Box sx={{ bgcolor: DEEP, color: '#fff', pt: { xs: 6, md: 8 }, pb: 4 }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 }}>
            <Box sx={{ maxWidth: 420 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ width: 48, height: 48, p: '5px', borderRadius: '12px', bgcolor: '#fff', flexShrink: 0 }}>
                  <Box
                    component="img" src={logoUrl || LogoImg} alt=""
                    onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = LogoImg
                    }}
                    sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </Box>
                <Typography sx={{ fontWeight: 700, fontSize: '1.3rem' }}>{name}</Typography>
              </Box>
              <Typography sx={{ mt: 2, color: 'rgba(255,255,255,0.75)' }}>{data?.brandDescription || `The official website of ${name}.`}</Typography>
              {code && (
                <Typography sx={{ mt: 2, color: 'rgba(255,255,255,0.75)' }}>
                  Vidyorbit app institute code: <Box component="span" sx={{ color: '#fff', fontWeight: 700 }}>{code}</Box>. <Link href="/login" color="inherit">See how to log in</Link>
                </Typography>
              )}
              {socials.length > 0 && (
                <Box sx={{ display: 'flex', gap: 0.5, mt: 2, ml: -1 }}>
                  {socials.map((s) => (
                    <IconButton key={s.label} component="a" href={s.href as string} target="_blank" rel="noopener noreferrer" aria-label={s.label} sx={{ color: '#fff' }}>
                      {s.icon}
                    </IconButton>
                  ))}
                </Box>
              )}
            </Box>
            {links.length > 0 && (
              <Box component="nav" aria-label="Footer" sx={{ display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', columnGap: 3.5, rowGap: 1 }}>
                {links.map((link) => (
                  <Link key={link.href} href={link.href} underline="hover" color="inherit" onClick={(e) => { e.preventDefault(); scrollToSection(link.href) }} sx={{ py: 1, fontSize: '1.05rem' }}>
                    {link.label}
                  </Link>
                ))}
              </Box>
            )}
          </Box>
          <Box sx={{ mt: { xs: 5, md: 7 }, pt: 3, borderTop: '1px solid rgba(255,255,255,0.16)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              {data?.copyrightText || `© ${new Date().getFullYear()} ${name}. All rights reserved.`}
            </Typography>
            <PoweredBy on="dark" />
          </Box>
        </Container>
      </Box>
    </Box>
  )
}
