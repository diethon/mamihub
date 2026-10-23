import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export function NativeAppBridge() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;
    let remove: (() => Promise<void>) | undefined;
    void import('@capacitor/app').then(async ({ App }) => {
      const listener = await App.addListener('backButton', ({ canGoBack }) => {
        if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        } else if (canGoBack) {
          window.history.back();
        } else {
          void App.exitApp();
        }
      });
      if (disposed) await listener.remove();
      else remove = () => listener.remove();
    });
    return () => { disposed = true; void remove?.(); };
  }, []);
  return null;
}
