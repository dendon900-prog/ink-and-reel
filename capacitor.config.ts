import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.inkandreel.studio',
  appName: 'Ink & Reel',
  webDir: 'dist',
  android: {
    backgroundColor: '#140f0c',
    allowMixedContent: false,
  },
};

export default config;
