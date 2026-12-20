import type { ReactNode } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import PoweredBy from '../../components/PoweredBy';

interface AppScreenProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const AppScreen = ({ title, subtitle, children }: AppScreenProps) => {
  const navigate = useNavigate();

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      <Box sx={{ bgcolor: 'primary.main', color: '#fff', px: 2.5, pt: 1.5, pb: 4, borderRadius: '0 0 28px 28px' }}>
        <IconButton onClick={() => navigate('/')} aria-label="Go back" sx={{ color: '#fff', ml: -1, width: 44, height: 44 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 800, mt: 1.5 }}>{title}</Typography>
        <Typography sx={{ mt: 1, color: 'rgba(255,255,255,0.8)' }}>{subtitle}</Typography>
      </Box>
      <Box sx={{ flex: 1, width: '100%', maxWidth: 480, mx: 'auto', px: 2.5, py: 3 }}>{children}</Box>
      <PoweredBy on="light" sx={{ display: 'flex', justifyContent: 'center', pb: 3 }} />
    </Box>
  );
};

export default AppScreen;
