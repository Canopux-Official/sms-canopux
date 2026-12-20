import PageTitle from '../../../PageTitle';
import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';
import YearSelector from '../components/YearSelector';
import AttendanceStats from '../components/AttendanceStats';
import AttendanceCalendar from '../components/AttendanceCalendar';
import { getCurrentMonthYear } from '../utils/DateUtils';
import type { AttendanceData } from '../types';
import { attendanceService } from '../services/Attendance.services';

const StudentAttendance: React.FC = () => {
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(getCurrentMonthYear().year);
  const [attendanceData, setAttendanceData] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchYears = async () => {
      try {
        const response = await attendanceService.getAvailableYears();
        if (response.success) {
          setAvailableYears(response.data.years);
          if (!response.data.years.includes(selectedYear) && response.data.years.length > 0) {
            setSelectedYear(response.data.years[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch years:', err);
        setAvailableYears([selectedYear]);
      }
    };

    fetchYears();
  }, []);

  useEffect(() => {
    const fetchAttendance = async () => {
      if (!selectedYear) return;

      setLoading(true);
      setError(null);

      try {
        const response = await attendanceService.getYearlyAttendance(selectedYear);
        
        if (response.success) {
          setAttendanceData(response.data);
        } else {
          setError(response.message || 'Failed to fetch attendance data');
        }
      } catch (err) {
        setError('Unable to load attendance data. Please try again later.');
        console.error('Error fetching attendance:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [selectedYear]);

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
  };

  return (
    <Container maxWidth={false} disableGutters
    >
      <Box sx={{ mb: 3 }}>
        <PageTitle title="Attendance" subtitle="Track your attendance throughout the year" />
      </Box>

      {availableYears.length > 0 && (
        <YearSelector
          availableYears={availableYears}
          selectedYear={selectedYear}
          onYearChange={handleYearChange}
        />
      )}

      {loading && (
        <Box 
          sx={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            minHeight: 300,
          }}
        >
          <CircularProgress />
        </Box>
      )}

      {error && !loading && (
        <Alert 
          severity="error" 
          sx={{ 
            mb: 2,
            fontSize: '0.875rem',
          }}
        >
          {error}
        </Alert>
      )}

      {!loading && !error && attendanceData && (
        <>
          <AttendanceStats stats={attendanceData.overallStats} />

          <AttendanceCalendar attendanceData={attendanceData} />
        </>
      )}

      {!loading && !error && !attendanceData && (
        <Alert 
          severity="info"
          sx={{ 
            fontSize: '0.875rem',
          }}
        >
          No attendance data available for the selected year.
        </Alert>
      )}
    </Container>
  );
};

export default StudentAttendance;
