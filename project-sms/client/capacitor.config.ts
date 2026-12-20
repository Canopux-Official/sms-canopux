import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.canopux.vidyorbit',
  appName: 'Vidyorbit',
  webDir: 'dist',
  backgroundColor: '#0b2021',
  ios: { contentInset: 'always' },
  plugins: {
    SystemBars: { insetsHandling: 'disable', style: 'DARK' },
  },
};

export default config;
