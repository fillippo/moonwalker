import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuración oficial de Capacitor para MoonWalker (Android + iOS).
 *
 * - Empaqueta `dist/` 100% sellado dentro del APK/AAB (Android) y del IPA (iOS).
 * - NO depende de ningún dominio público web (`workers.dev`) en producción.
 * - Mantiene el flujo web/Cloudflare intacto para desarrollo y pruebas rápidas.
 */
const config: CapacitorConfig = {
  appId: 'com.alvarvaillo.moonwalker',
  appName: 'MoonWalker',
  webDir: 'dist',
  backgroundColor: '#081229',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#081229',
      overlaysWebView: false,
    },
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#081229',
      showSpinner: false,
    },
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#081229',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#081229',
    preferredContentMode: 'mobile',
  },
};

export default config;
