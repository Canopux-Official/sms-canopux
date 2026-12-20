import PageTitle from '../PageTitle';
import { Typography, Box, CircularProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import PeopleIcon from '@mui/icons-material/People';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import FlagIcon from '@mui/icons-material/Flag';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import { useNavigate } from 'react-router-dom';
import { getAdminDashboardDetails } from '../../api/apiFunctions';
import {
  DashboardContainer,
  StatsFlexContainer,
  StatCardWrapper,
  CardHeader,
} from './DashboardHome.styles';

interface IDashboardStats {
  streamCount: number;
  studentCount: number;
  subjectCount: number;
  targetExamCount: number;
}

const DashboardHome: React.FC = () => {
  const navigate = useNavigate();

  const { data: response, isLoading: loading } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: getAdminDashboardDetails
  });

  const statsData: IDashboardStats = response?.success && response?.data
    ? response.data.data
    : {
      streamCount: 0,
      studentCount: 0,
      subjectCount: 0,
      targetExamCount: 0,
    };

  const getCurrentSession = () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const startYear = now.getMonth() < 3 ? currentYear - 1 : currentYear;
    return `${startYear}-${startYear + 1}`;
  };

  const stats = [
    {
      title: 'Total Students',
      value: statsData.studentCount,
      icon: <PeopleIcon color="primary" />,
      link: '/admin/students'
    },
    {
      title: 'Active Subjects',
      value: statsData.subjectCount,
      icon: <MenuBookIcon color="success" />,
      link: '/admin/subjects'
    },
    {
      title: 'Active Streams',
      value: statsData.streamCount,
      icon: <AccountTreeIcon color="info" />,
      link: '/admin/streams'
    },
    {
      title: 'Active Target Exams',
      value: statsData.targetExamCount,
      icon: <FlagIcon color="warning" />,
      link: '/admin/target-exams'
    },
    {
      title: 'Current Session',
      value: getCurrentSession(),
      icon: <EventAvailableIcon color="secondary" />,
      link: null
    },
  ];

  return (
    <DashboardContainer>
      <Box mb={1}>
        <PageTitle title="Dashboard" subtitle="Welcome back to your admin panel." />
      </Box>

      {loading ? (
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : (
        <StatsFlexContainer>
          {stats.map((stat, index) => (
            <StatCardWrapper
              key={index}
              onClick={() => stat.link && navigate(stat.link)}
              sx={{
                cursor: stat.link ? 'pointer' : 'default',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': stat.link ? {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
                } : {}
              }}
            >
              <CardHeader>
                <Typography variant="subtitle2" color="text.secondary" fontWeight="700" textTransform="uppercase" fontSize="0.75rem">
                  {stat.title}
                </Typography>
                {stat.icon}
              </CardHeader>

              <Box>
                <Typography variant="h4" fontWeight="700" color="text.primary" sx={{ fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>
                  {stat.value}
                </Typography>
              </Box>
            </StatCardWrapper>
          ))}
        </StatsFlexContainer>
      )}
    </DashboardContainer>
  );
};

export default DashboardHome;
