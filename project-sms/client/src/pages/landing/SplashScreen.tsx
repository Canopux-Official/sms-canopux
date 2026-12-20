import { useEffect, useState, type ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import PoweredBy from '../../components/PoweredBy';
import logo from '../../assets/brand/vidyorbit-icon.png';

/** Covers the first moment of the phone app. On the web the page shows straight away. */
export default function SplashScreen({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(() => Capacitor.isNativePlatform());

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(false), 1200);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <>
      {children}
      {visible && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'grid', placeItems: 'center', background: '#fff' }}>
          <img src={logo} alt="" width={112} height={112} style={{ objectFit: 'contain' }} />
          <PoweredBy on="light" sx={{ position: 'absolute', bottom: 40 }} />
        </div>
      )}
    </>
  );
}
