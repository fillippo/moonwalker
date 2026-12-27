import React from 'react';
import ReactDOM from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import '@/core/theme/global.css';
import { applyLanguageToDocument } from '@/core/i18n/activeLanguage';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { applyVisionModeToDocument, useVisionModeStore } from '@/core/theme/useVisionMode';
import App from './App';

// Aplicar el modo de visión nocturna y el idioma guardado antes del primer render
applyVisionModeToDocument(useVisionModeStore.getState().nightVision);
applyLanguageToDocument(useMoonWalkerStore.getState().settings.language);

// Registrar Service Worker PWA solo en web (en Android/iOS Capacitor los assets ya van sellados en el paquete)
if (
  import.meta.env.PROD &&
  !Capacitor.isNativePlatform() &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // No bloquear la app si el navegador restringe Service Workers
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
