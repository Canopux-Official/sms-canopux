// AdminHeader.tsx
import React from 'react';
import {
  Typography, IconButton, Avatar, Box, Button,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
  useMediaQuery, useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import { StyledAppBar, HeaderContent, ProfileSection } from './AdminHeader.styles';
import { useLocation, useNavigate } from 'react-router-dom';
import { logoutUser } from '../../api/apiFunctions';

// The same names as in the sidebar
const PAGE_NAMES: Record<string, string> = {
  students: 'Students Directory',
  streams: 'Streams Manager',
  'target-exams': 'Target Exams Manager',
  subjects: 'Subjects Manager',
  session: 'Session Manager',
  upload: 'Upload Material',
  notice: 'Notice Board',
  attendance: 'Attendance',
  marks: 'Marks & Exams',
  fees: 'Fee Management',
  'landing-page': 'Landing Page Content',
  billing: 'Billing & Plan',
  branding: 'Branding',
  control: 'Admin Access Control',
};

interface AdminHeaderProps {
  handleDrawerToggle: () => void;
  adminName: string;
}

const AdminHeader: React.FC<AdminHeaderProps> = ({ handleDrawerToggle, adminName }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [logoutOpen, setLogoutOpen] = React.useState(false);

  const headName = PAGE_NAMES[location.pathname.split('/')[2] ?? ''] ?? 'Dashboard';

  return (
    <StyledAppBar position="sticky" elevation={0}>
      <HeaderContent>
        {/* ── Left: hamburger + page title ── */}
        <Box display="flex" alignItems="center" gap={1} sx={{ minWidth: 0 }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ display: { sm: 'none' }, flexShrink: 0 }}
          >
            <MenuIcon />
          </IconButton>

          <Typography
            variant="h6"
            noWrap
            component="div"
            sx={{ minWidth: 0 }}
          >
            {headName}
          </Typography>
        </Box>

        {/* ── Right: logout + profile ── */}
        <Box display="flex" alignItems="center" gap={{ xs: 0.75, sm: 1.5 }} sx={{ flexShrink: 0 }}>

          {/* Logout — icon only on mobile, full button on sm+ */}
          {isMobile ? (
            <IconButton
              size="small"
              onClick={() => setLogoutOpen(true)}
              sx={{ color: '#d32f2f' }}
            >
              <LogoutIcon fontSize="small" />
            </IconButton>
          ) : (
            <Button
              variant="outlined"
              color="error"
              size="small"
              startIcon={<LogoutIcon />}
              onClick={() => setLogoutOpen(true)}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                borderColor: '#ffcdd2',
                color: '#d32f2f',
                whiteSpace: 'nowrap',
                '&:hover': { borderColor: '#d32f2f', bgcolor: '#ffebee' },
              }}
            >
              Logout
            </Button>
          )}

          {/* Profile */}
          <ProfileSection>
            <Box textAlign="right" sx={{ display: { xs: 'none', sm: 'block' } }}>
              <Typography variant="subtitle2" fontWeight={700} noWrap>
                {adminName}
              </Typography>
            </Box>

            <Avatar
              sx={{
                bgcolor: 'secondary.main',
                color: 'secondary.contrastText',
                width: { xs: 30, sm: 38 },
                height: { xs: 30, sm: 38 },
                fontSize: { xs: '0.8rem', sm: '1rem' },
                flexShrink: 0,
              }}
            >
              {adminName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
            </Avatar>
          </ProfileSection>
        </Box>
      </HeaderContent>

      {/* Logout Dialog */}
      <Dialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#0f2027' }}>Confirm Logout</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: '#475569' }}>
            Are you sure you want to log out of the admin dashboard?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ pb: 2, pr: 3 }}>
          <Button onClick={() => setLogoutOpen(false)} color="inherit" sx={{ fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={async () => {
              await logoutUser();
              window.localStorage.removeItem('authToken');
              navigate('/login');
            }}
            sx={{ bgcolor: '#d32f2f', fontWeight: 600, '&:hover': { bgcolor: '#b71c1c' } }}
          >
            Logout
          </Button>
        </DialogActions>
      </Dialog>
    </StyledAppBar>
  );
};

export default AdminHeader;