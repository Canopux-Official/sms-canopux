import { useState, useEffect } from 'react'
import { AppBar, Box, Button, Container, Drawer, IconButton, Link, List, ListItemButton, Toolbar, Typography } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import CloseIcon from '@mui/icons-material/Close'
import { useNavigate } from 'react-router-dom'
import LogoImg from '../../assets/brand/vidyorbit-icon.png'
import { DEEP, INK, LINE, scrollToSection } from './site'

const navItems = [
  { label: 'Results', href: '#results' },
  { label: 'Courses', href: '#courses' },
  { label: 'Faculty', href: '#faculty' },
  { label: 'Questions', href: '#faq' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Contact', href: '#footer' },
]

interface HeaderProps {
  orgName?: string
  logoUrl?: string
  /** Links to the sections this page really has, e.g. ['#hero', '#footer']. */
  sections: string[]
}

export default function Header({ orgName, logoUrl, sections }: HeaderProps) {
  const links = navItems.filter((item) => sections.includes(item.href))
  const name = orgName || 'Our Institute'
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const go = (e: React.MouseEvent, href: string) => {
    e.preventDefault()
    setMenuOpen(false)
    scrollToSection(href)
  }

  const brand = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
      <Box sx={{ width: 42, height: 42, p: '4px', borderRadius: '11px', bgcolor: '#fff', flexShrink: 0 }}>
        <Box
          component="img" src={logoUrl || LogoImg} alt=""
          onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
            e.currentTarget.onerror = null
            e.currentTarget.src = LogoImg
          }}
          sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </Box>
      <Typography noWrap sx={{ fontWeight: 700, fontSize: '1.15rem' }}>{name}</Typography>
    </Box>
  )

  return (
    <>
      {/* Clear over the dark top of the page, white once the page is scrolled */}
      <AppBar position="fixed" elevation={0} sx={{
        bgcolor: scrolled ? '#fff' : 'transparent',
        color: scrolled ? INK : '#fff',
        borderBottom: `1px solid ${scrolled ? LINE : 'transparent'}`,
        transition: 'background-color 200ms ease, color 200ms ease, border-color 200ms ease',
      }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: { xs: 68, md: 76 }, gap: 2 }}>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>{brand}</Box>
            {/* The dark plate keeps the links readable where the photo runs behind them */}
            <Box component="nav" aria-label="Main" sx={{
              display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.5, p: 0.75, pl: 1.5, borderRadius: '16px',
              bgcolor: scrolled ? 'transparent' : 'rgba(11,32,33,0.82)',
            }}>
              {links.map((item) => (
                <Link key={item.href} href={item.href} onClick={(e) => go(e, item.href)} underline="none" color="inherit"
                  sx={{ px: 1.5, py: 1, borderRadius: '10px', fontWeight: 500, '&:hover': { bgcolor: scrolled ? 'rgba(15,32,39,0.06)' : 'rgba(255,255,255,0.12)' } }}>
                  {item.label}
                </Link>
              ))}
              <Button variant="contained" disableElevation color={scrolled ? 'primary' : 'secondary'} onClick={() => navigate('/login')} sx={{ ml: 1, px: 2.75, py: 1 }}>
                Login
              </Button>
            </Box>
            <IconButton color="inherit" aria-label="Open menu" onClick={() => setMenuOpen(true)} sx={{ display: { md: 'none' }, mr: -1 }}>
              <MenuIcon />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer anchor="right" open={menuOpen} onClose={() => setMenuOpen(false)} PaperProps={{ sx: { width: 'min(320px, 88vw)', bgcolor: DEEP, color: '#fff', p: 2.5 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 3 }}>
          {brand}
          <IconButton color="inherit" aria-label="Close menu" onClick={() => setMenuOpen(false)}><CloseIcon /></IconButton>
        </Box>
        <List disablePadding>
          {links.map((item) => (
            <ListItemButton key={item.href} component="a" href={item.href} onClick={(e) => go(e, item.href)} sx={{ borderRadius: '10px', py: 1.5, fontSize: '1.25rem', fontWeight: 600 }}>
              {item.label}
            </ListItemButton>
          ))}
        </List>
        <Button variant="contained" color="secondary" size="large" disableElevation onClick={() => navigate('/login')} sx={{ mt: 3, py: 1.5, fontSize: '1.05rem' }}>
          Login
        </Button>
      </Drawer>
    </>
  )
}
