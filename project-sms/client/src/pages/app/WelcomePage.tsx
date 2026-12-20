import { Box, Button, Stack, Typography } from '@mui/material';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import SchoolIcon from '@mui/icons-material/School';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/brand/vidyorbit-on-dark.png';
import PoweredBy from '../../components/PoweredBy';

const buttonSx = { py: 1.75, fontSize: '1.05rem', fontWeight: 700, borderRadius: 3 };

const WelcomePage = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100dvh', display: 'flex', flexDirection: 'column', px: 3, py: 4, color: '#fff',
        background: 'radial-gradient(120% 60% at 90% 0%, #1f5b4a 0%, #0b2021 65%)',
      }}
    >
      <Box component="img" src={logo} alt="Vidyorbit" sx={{ height: 44, alignSelf: 'flex-start' }} />

      <Box sx={{ my: 'auto', py: 5 }}>
        <Typography variant="h3" component="h1" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
          Your whole institute, in one app.
        </Typography>
        <Typography sx={{ mt: 2, fontSize: '1.05rem', color: 'rgba(255,255,255,0.8)' }}>
          Attendance, marks, fees, notices and study material for students and staff.
        </Typography>
      </Box>

      <Stack spacing={1.5}>
        <Button variant="contained" color="secondary" size="large" startIcon={<SchoolIcon />} onClick={() => navigate('/institute')} sx={buttonSx}>
          Login to my institute
        </Button>
        <Button
          variant="outlined" size="large" startIcon={<EventAvailableIcon />} onClick={() => navigate('/book-demo')}
          sx={{ ...buttonSx, color: '#fff', borderColor: 'rgba(255,255,255,0.45)' }}
        >
          New here? Book a demo
        </Button>
      </Stack>
      <PoweredBy on="dark" sx={{ display: 'flex', justifyContent: 'center', mt: 3 }} />
    </Box>
  );
};

export default WelcomePage;
