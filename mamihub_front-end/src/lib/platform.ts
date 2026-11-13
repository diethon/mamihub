import { Capacitor } from '@capacitor/core';

const checkNative = () => {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview_native') === '1' || params.get('app') === '1') return true;
  }
  return false;
};

export const isNativeApp = checkNative();

