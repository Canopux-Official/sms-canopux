import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';

export default function ImpersonateBridge() {
  const [params] = useSearchParams();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = params.get('impersonation_token');
    if (token) {
      localStorage.setItem('authToken', token);
      localStorage.removeItem('authEmail');
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot: write the token to localStorage (an external system), then reveal the redirect
    setReady(true);
  }, [params]);

  if (!ready) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress color="secondary" />
      </Box>
    );
  }

  return <Navigate to="/admin" replace />;
}
