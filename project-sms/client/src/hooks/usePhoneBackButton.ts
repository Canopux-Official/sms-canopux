import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { useLocation, useNavigate } from 'react-router-dom';
import { isPhoneApp } from '../utils/phoneApp';

const HOME_PATHS = ['/', '/login', '/admin', '/admin/dashboard', '/student/dashboard'];

export const usePhoneBackButton = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isPhoneApp) return;
    const listener = App.addListener('backButton', ({ canGoBack }) => {
      const openDialog = document.querySelector('.MuiModal-root:not(.MuiModal-hidden)');
      if (openDialog) {
        openDialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else if (HOME_PATHS.includes(pathname.replace(/\/$/, '') || '/') || !canGoBack) {
        App.exitApp();
      } else {
        navigate(-1);
      }
    });
    return () => {
      listener.then((handle) => handle.remove());
    };
  }, [pathname, navigate]);
};
