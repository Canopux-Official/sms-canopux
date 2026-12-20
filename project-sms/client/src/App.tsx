import { useState, useEffect, type ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider, CssBaseline, CircularProgress, Box } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import theme from './theme/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

import LandingPage from './pages/landing/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import ImpersonateBridge from './pages/auth/ImpersonateBridge';

import AdminDashboard from './pages/admin/AdminDashboard';

import { validateToken } from './api/apiFunctions';
import WelcomePage from './pages/app/WelcomePage';
import FindInstitutePage from './pages/app/FindInstitutePage';
import BookDemoPage from './pages/app/BookDemoPage';
import { getSavedInstitute, isPhoneApp, signedInHome } from './utils/phoneApp';
import { usePhoneBackButton } from './hooks/usePhoneBackButton';
import StudentPage from './pages/student/StudentPage';
import SplashScreen from './pages/landing/SplashScreen';

interface ProtectedRouteProps {
  children: ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const location = useLocation();

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('authToken');

      if (!token) {
        setIsAuthenticated(false);
        return;
      }

      const { isValid, offline } = await validateToken();
      if (offline) {
        setIsAuthenticated((known) => known ?? true);
      } else if (!isValid) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('authEmail');
        setIsAuthenticated(false);
      } else {
        setIsAuthenticated(true);
      }
    };

    checkAuth();
  }, [location.pathname]);

  if (isAuthenticated === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress color="secondary" />
      </Box>
    );
  }

  if (isAuthenticated === false) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const PhoneStart = () => {
  if (!getSavedInstitute()) return <WelcomePage />;
  return <Navigate to={signedInHome() ?? '/login'} replace />;
};

function AppLayout() {
  usePhoneBackButton();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/login" element={isPhoneApp && !getSavedInstitute() ? <Navigate to="/" replace /> : <LoginPage />} />

        {isPhoneApp && (
          <>
            <Route path="/" element={<PhoneStart />} />
            <Route path="/institute" element={<FindInstitutePage />} />
            <Route path="/book-demo" element={<BookDemoPage />} />
          </>
        )}

        <Route path="/admin/impersonate" element={<ImpersonateBridge />} />

        <Route
          path="/admin/*"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/*"
          element={
            <ProtectedRoute>
              <StudentPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<h1 style={{ textAlign: 'center', marginTop: '50px' }}>404: Page Not Found</h1>} />
      </Routes>
    </ThemeProvider>
  );
}

function App() {
  return (
      <SplashScreen>
        <QueryClientProvider client={queryClient}>
          <Router>
            <Routes>
              {!isPhoneApp && <Route path="/" element={<LandingPage />} />}

              <Route path="/*" element={<AppLayout />} />
            </Routes>
          </Router>
        </QueryClientProvider>
      </SplashScreen>
  );
}

export default App;
