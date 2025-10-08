import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.signsense.app',
  appName: 'SignSense',
  webDir: 'dist',            // <-- must match Vite output
  server: { androidScheme: 'https' } // safe default
};

export default config;
