import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import '@fontsource-variable/inter';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './layout.css';
import { listenInstallPrompt } from './lib/install';
import { theme, cssVariablesResolver } from './theme';
import { SessionProvider } from './auth/SessionProvider';
import App from './App';
import { ReloadWhenBackOnline } from './components/OfflineScreen';

listenInstallPrompt();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      {/* Messages de confirmation : disparaissent au bout de 2 s (4 s par défaut). */}
      <Notifications position="top-center" autoClose={2000} />
      <ReloadWhenBackOnline />
      <BrowserRouter>
        <SessionProvider>
          <App />
        </SessionProvider>
      </BrowserRouter>
    </MantineProvider>
  </StrictMode>,
);

// PWA : service worker en production uniquement (en dev, il garderait d'anciennes versions en cache).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js');
  });
}
