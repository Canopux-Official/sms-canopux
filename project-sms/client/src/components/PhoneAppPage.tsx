import { Alert, Box, CircularProgress, Paper } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { validateToken } from '../api/apiFunctions';
import PageTitle from './PageTitle';
import PhoneAppGuide from './PhoneAppGuide';

const PhoneAppPage = () => {
  const { data, isLoading } = useQuery({ queryKey: ['phoneApp'], queryFn: validateToken });
  const org = data?.organization;

  return (
    <Box sx={{ maxWidth: 720 }}>
      <PageTitle title="Phone App" subtitle="Your institute code and how to use it." />
      {isLoading && <CircularProgress sx={{ mt: 4 }} />}
      {!isLoading && !org?.slug && <Alert severity="error" sx={{ mt: 2 }}>Could not load your institute code. Please try again.</Alert>}
      {org?.slug && (
        <Paper sx={{ mt: 2, p: { xs: 2, sm: 3 }, borderRadius: 3, border: '1px solid #e0e0e0', boxShadow: 'none' }}>
          <PhoneAppGuide name={org.name} slug={org.slug} code={org.code || org.slug} canShare={data?.role !== 'student'} />
        </Paper>
      )}
    </Box>
  );
};

export default PhoneAppPage;
