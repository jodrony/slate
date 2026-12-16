import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jodrony.slate',
  appName: 'SLATE',
  webDir: 'dist',
  plugins: {
    StatusBar: {
      overlaysWebView: true,
    },
    LocalNotifications: {
      iconColor: '#94CEBC',
    },
  },
};

export default config;
