// Installation de l'appli (PWA) sur l'écran d'accueil.
import { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Android / Chrome : l'événement arrive tôt, on le garde pour proposer un bouton « Installer ».
let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function listenInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

/** Vrai si l'appli tourne déjà installée (ouverte depuis l'écran d'accueil). */
export const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches
  || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Système du téléphone, pour choisir le bon tutoriel par défaut. */
export const guessPlatform = (): 'ios' | 'android' =>
  /android/i.test(navigator.userAgent) ? 'android' : 'ios';

/** Fonction d'installation directe si le navigateur la propose (Android/Chrome), sinon null. */
export function useInstallPrompt() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  if (!deferred) return null;
  const ev = deferred;
  return async () => {
    await ev.prompt();
    await ev.userChoice;
    deferred = null;
    notify();
  };
}
