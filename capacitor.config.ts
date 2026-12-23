import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tipwiz.app',
  appName: 'TipWiz',
  webDir: 'dist',
  backgroundColor: '#F7F8FA',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: 'never',
    backgroundColor: '#F7F8FA',
    scrollEnabled: true,
    limitsNavigationsToAppBoundDomains: true,
  },
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
};

export default config;
