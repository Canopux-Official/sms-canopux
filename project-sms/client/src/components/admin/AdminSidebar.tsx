



import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  List, ListItem, ListItemButton, ListItemIcon, ListItemText, Drawer, Box, 
} from '@mui/material';

import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SchoolIcon from '@mui/icons-material/School';
import QuizIcon from '@mui/icons-material/Quiz';
import EditCalendarIcon from '@mui/icons-material/EditCalendar';
import PushPinIcon from '@mui/icons-material/PushPin';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import LanguageIcon from '@mui/icons-material/Language';
import PaymentsIcon from '@mui/icons-material/Payments';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PaletteIcon from '@mui/icons-material/Palette';

import { validateToken, type OrganizationInfo } from '../../api/apiFunctions';
import { drawerPaperStyles } from './AdminSidebar.styles';
import PoweredBy from '../PoweredBy';
import SidebarBrand from '../SidebarBrand';
import { SIDEBAR_WIDTH, navIconSx, navItemSx, navTextProps } from '../../theme/theme';
import { useOrgBranding } from '../../hooks/useOrgBranding';

interface AdminSidebarProps {
  mobileOpen: boolean;
  handleDrawerToggle: () => void;
  onAdminLoaded: (name: string) => void;
}

// Single source of truth — AdminDashboard.tsx no longer needs its own copy
export const DRAWER_WIDTH = SIDEBAR_WIDTH;

const AdminSidebar: React.FC<AdminSidebarProps> = ({ mobileOpen, handleDrawerToggle, onAdminLoaded }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = React.useState('');
  const [permissions, setPermissions] = React.useState<Record<string, boolean> | null>(null);
  const [organization, setOrganization] = React.useState<OrganizationInfo | null>(null);

  // React.useEffect(() => {
  //   const fetchProfile = async () => {
  //     const res = await getAdminProfile();
  //     if (res.success && res.admin) {
  //       const adminData = res.admin as { role: string; permissions?: Record<string, boolean> };
  //       setRole(adminData.role);
  //       setPermissions(adminData.permissions || {});
  //     }
  //   };
  //   fetchProfile();
  // }, []);

  React.useEffect(() => {
    const fetchProfile = async () => {
      const res = await validateToken();
      if (res.isValid) {
        setRole(res.role || '');
        setPermissions(res.user?.permissions || {});
        setOrganization(res.organization ?? null);
        onAdminLoaded(String(res.user?.name ?? ''));
      }
    };
    fetchProfile();
  }, [onAdminLoaded]);




  useOrgBranding(organization?.name, organization?.logoUrl, 'Admin');

  const allMenuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/admin', permissionKey: null },
    { text: 'Students Directory', icon: <PeopleIcon />, path: '/admin/students', permissionKey: 'students' },
    { text: 'Streams Manager', icon: <SchoolIcon />, path: '/admin/streams', permissionKey: 'streams' },
    { text: 'Target Exams Manager', icon: <QuizIcon />, path: '/admin/target-exams', permissionKey: 'targetExams' },
    { text: 'Subjects Manager', icon: <LibraryBooksIcon />, path: '/admin/subjects', permissionKey: 'subjects' },
    { text: 'Session Manager', icon: <SettingsSuggestIcon />, path: '/admin/session', permissionKey: 'session' },
    { text: 'Upload Material', icon: <UploadFileIcon />, path: '/admin/upload', permissionKey: 'upload' },
    { text: 'Notice Board', icon: <PushPinIcon />, path: '/admin/notice', permissionKey: 'notice' },
    { text: 'Attendance', icon: <EditCalendarIcon />, path: '/admin/attendance', permissionKey: 'attendance' },
    { text: 'Marks & Exams', icon: <AssessmentIcon />, path: '/admin/marks', permissionKey: 'marks' },
    { text: 'Fee Management', icon: <PaymentsIcon />, path: '/admin/fees', permissionKey: 'fees' },
    { text: 'Landing Page Content', icon: <LanguageIcon />, path: '/admin/landing-page', permissionKey: 'landingPage' },
  ];

  if (role === 'superadmin') {
    allMenuItems.push({
      text: 'Billing & Plan', icon: <ReceiptLongIcon />, path: '/admin/billing', permissionKey: null,
    });
    allMenuItems.push({
      text: 'Branding', icon: <PaletteIcon />, path: '/admin/branding', permissionKey: null,
    });
    allMenuItems.push({
      text: 'Admin Access Control', icon: <VpnKeyIcon />, path: '/admin/control', permissionKey: null,
    });
  }

  const menuItems = allMenuItems.filter((item) => {
    if (role === 'superadmin') return true;
    if (!item.permissionKey) return true;
    return permissions?.[item.permissionKey] === true;
  });

  const drawerContent = (
    <>
      <SidebarBrand name={organization?.name} logoUrl={organization?.logoUrl} caption="Admin Panel" />

      <List sx={{ px: 1, py: 1 }}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem key={item.text} disablePadding sx={{ display: 'block', mb: 0.25 }}>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  if (mobileOpen) handleDrawerToggle();
                }}
                sx={navItemSx(isActive)}
              >
                <ListItemIcon sx={navIconSx(isActive)}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={navTextProps(isActive)}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <PoweredBy on="dark" sx={{ mt: 'auto', position: 'sticky', bottom: 0, zIndex: 1, px: 1.5, py: 1.5, bgcolor: 'primary.main', borderTop: '1px solid rgba(255,255,255,0.1)' }} />
    </>
  );

  return (
    // This Box IS the nav — AdminDashboard should NOT wrap this in another Box nav
    <Box component="nav" sx={{ width: { sm: DRAWER_WIDTH }, flexShrink: { sm: 0 } }}>
      {/* Mobile: temporary */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true, style: { zIndex: 1200 } }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, ...drawerPaperStyles },
          zIndex: 1200,
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Tablet + Desktop: permanent */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, ...drawerPaperStyles },
        }}
        open
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
};

export default AdminSidebar;