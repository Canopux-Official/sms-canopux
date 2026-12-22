import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { CssBaseline } from '@mui/material';
import { LayoutRoot, MainContent, ContentWrapper } from './AdminDashboard.styles';

import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminHeader from '../../components/admin/AdminHeader';

import DashboardHome from '../../components/admin/DashboardHome';
import StudentsPage from '../../components/admin/StudentPage';
import SubjectsPage from './../../components/admin/SubjectPage';
import SessionPage from '../../components/admin/SessionPage';
import ShowClass from '../../components/admin/Material/showclass/ShowClass';
import StreamPage from '../../components/admin/StreamPage';
import TargetExamPage from '../../components/admin/TargetExamPage';
import AdminNoticePage from './AdminNotice';
import AttendanceManagement from '../../components/admin/Attendance/attendance/AttendanceManagement';
import AdminAccessControl from './AdminAccessControl';
import AdminLandingPage from './AdminLandingPage';
import AdminMarks from './AdminMarks';
import AdminBilling from './AdminBilling';
import AdminFeeManagement from './AdminFeeManagement';
import PhoneAppPage from '../../components/PhoneAppPage';
import AdminBrandingPage from '../../components/admin/settings/AdminBranding';
import PlanBanner from '../../components/admin/PlanBanner';

const AdminDashboard: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminName, setAdminName] = useState('');
  const handleDrawerToggle = () => setMobileOpen((o) => !o);

  return (
    <LayoutRoot>
      <CssBaseline />

      <AdminSidebar
        mobileOpen={mobileOpen}
        handleDrawerToggle={handleDrawerToggle}
        onAdminLoaded={setAdminName}
      />

      <MainContent>
        <AdminHeader adminName={adminName} handleDrawerToggle={handleDrawerToggle} />
        <ContentWrapper>
          <PlanBanner />
          <Routes>
            <Route path="/" element={<DashboardHome />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="subjects" element={<SubjectsPage />} />
            <Route path="session" element={<SessionPage />} />
            <Route path="upload" element={<ShowClass />} />
            <Route path="notice" element={<AdminNoticePage />} />
            <Route path="attendance" element={<AttendanceManagement />} />
            <Route path="marks" element={<AdminMarks />} />
            <Route path="fees" element={<AdminFeeManagement />} />
            <Route path="billing" element={<AdminBilling />} />
            <Route path="branding" element={<AdminBrandingPage />} />
            <Route path="app" element={<PhoneAppPage />} />
            <Route path="streams" element={<StreamPage />} />
            <Route path="target-exams" element={<TargetExamPage />} />
            <Route path="landing-page" element={<AdminLandingPage />} />
            <Route path="control" element={<AdminAccessControl />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </ContentWrapper>
      </MainContent>
    </LayoutRoot>
  );
};

export default AdminDashboard;
