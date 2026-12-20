import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';

import theme from '../../theme/theme'; 

import StudentLayout from '../../components/student/StudentLayout';

import StudentDashboard from '../../components/student/Dashboard/StudentDashboard';
import StudentProfile from '../../components/student/Profile/StudentProfile';
import NoticeBoardPage from '../../components/student/Notices/NoticeBoardPage';
import StudentFolderStructure from '../../components/student/Material/showFolder/ShowFolder';
import StudentAttendance from '../../components/student/Attendance/components/StudentAttendance';
import StudentMarks from '../../components/student/Marks/StudentMarks';
import PhoneAppPage from '../../components/PhoneAppPage';
import StudentFees from '../../components/student/Fees/StudentFees';

const StudentPage: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/" element={<StudentLayout />}>
          
          <Route index element={<Navigate to="dashboard" replace />} />
          
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="notices" element={<NoticeBoardPage />} />
          <Route path="material" element={<StudentFolderStructure />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="marks" element={<StudentMarks />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="app" element={<PhoneAppPage />} />
          
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Routes>
    </ThemeProvider>
  );
};

export default StudentPage;
