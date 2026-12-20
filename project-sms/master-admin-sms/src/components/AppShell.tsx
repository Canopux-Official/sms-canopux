import { type ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Avatar, Box, Button, Divider, IconButton, List, ListItemButton, ListItemIcon, ListItemText,
  Stack, Toolbar, Tooltip, Typography,
} from '@mui/material';
import DomainIcon from '@mui/icons-material/Domain';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import LogoutIcon from '@mui/icons-material/Logout';
import { CanopuxCredit, VidyorbitLogo } from './BrandLogo';
import { SIDEBAR_WIDTH, navIconSx, navItemSx, navTextProps } from '../theme/theme';
import { usePlatformAuth } from '../context/PlatformAuthContext';

const NAV_ITEMS = [
  { label: 'Organizations', icon: <DomainIcon />, path: '/organizations', match: (p: string) => p.startsWith('/organizations') },
  { label: 'Demo requests', icon: <EventAvailableIcon />, path: '/demo-requests', match: (p: string) => p.startsWith('/demo-requests') },
  { label: 'Plans', icon: <WorkspacePremiumIcon />, path: '/plans', match: (p: string) => p.startsWith('/plans') },
];

interface AppShellProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export default function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = usePlatformAuth();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.name || 'CA')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default' }}>
      <Box
        component="nav"
        sx={{
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          bgcolor: 'primary.main',
          color: '#fff',
          display: { xs: 'none', sm: 'flex' },
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100vh',
        }}
      >
        <Toolbar sx={{ px: 3 }}>
          <Stack spacing={0.75} sx={{ pt: 2.5, pb: 1 }}>
            <VidyorbitLogo on="dark" height={32} />
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', lineHeight: 1 }}>
              Platform Admin
            </Typography>
          </Stack>
        </Toolbar>

        <List sx={{ px: 1, mt: 1, flexGrow: 1 }}>
          {NAV_ITEMS.map((item) => {
            const selected = item.match(location.pathname);
            return (
              <ListItemButton
                key={item.path}
                onClick={() => navigate(item.path)}
                aria-current={selected ? 'page' : undefined}
                sx={navItemSx(selected)}
              >
                <ListItemIcon sx={navIconSx(selected)}>{item.icon}</ListItemIcon>
                <ListItemText primaryTypographyProps={navTextProps(selected)}>
                  {item.label}
                </ListItemText>
              </ListItemButton>
            );
          })}
        </List>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)', mx: 2 }} />
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: 2, py: 2 }}>
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'secondary.main', color: 'secondary.contrastText', fontSize: 13, fontWeight: 700 }}>
            {initials}
          </Avatar>
          <Stack spacing={0} minWidth={0} flexGrow={1}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {user?.name || 'Platform Admin'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }} noWrap>
              {user?.email}
            </Typography>
          </Stack>
          <Tooltip title="Sign out">
            <IconButton size="small" onClick={handleLogout} sx={{ color: 'rgba(255,255,255,0.75)' }}>
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
        <Box sx={{ px: 2, pb: 2, display: 'flex', justifyContent: 'center' }}>
          <CanopuxCredit on="dark" />
        </Box>
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: { xs: 'flex', sm: 'none' }, alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5, bgcolor: 'primary.main' }}>
          <VidyorbitLogo on="dark" height={24} />
          <CanopuxCredit on="dark" />
        </Box>
        <Stack direction="row" component="nav" sx={{ display: { xs: 'flex', sm: 'none' }, bgcolor: 'primary.main', px: 1, pb: 1, gap: 0.5, overflowX: 'auto' }}>
          {NAV_ITEMS.map((item) => (
            <Button key={item.path} size="small" onClick={() => navigate(item.path)} sx={{ flexShrink: 0, color: item.match(location.pathname) ? 'secondary.main' : '#fff' }}>
              {item.label}
            </Button>
          ))}
          <Button size="small" onClick={handleLogout} sx={{ flexShrink: 0, color: '#fff' }}>Sign out</Button>
        </Stack>
        <Box
          sx={{
            px: { xs: 2, sm: 4 },
            py: 3,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            flexWrap: 'wrap',
            borderBottom: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Stack spacing={0.25}>
            <Typography variant="h5" component="h1">
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Stack>
          {actions && <Stack direction="row" spacing={1.5}>{actions}</Stack>}
        </Box>
        <Box sx={{ px: { xs: 2, sm: 4 }, py: 3, flexGrow: 1 }}>{children}</Box>
      </Box>
    </Box>
  );
}
