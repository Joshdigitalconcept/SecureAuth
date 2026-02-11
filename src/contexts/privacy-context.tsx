'use client';

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useCallback,
} from 'react';

const SHAKE_THRESHOLD = 25;
const SHAKE_TIMEOUT = 1000;

interface PrivacyContextType {
  hideAccountNames: boolean;
  setHideAccountNames: (value: boolean) => void;
  tapToReveal: boolean;
  setTapToReveal: (value: boolean) => void;
  shakeToHideEnabled: boolean;
  enableShakeToHide: () => Promise<'granted' | 'denied' | 'not_supported'>;
  disableShakeToHide: () => void;
}

const PrivacyContext = createContext<PrivacyContextType | undefined>(undefined);

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hideAccountNames, setHideAccountNames] = useState(false);
  const [tapToReveal, setTapToReveal] = useState(true); // Default to on for better security
  const [shakeToHideEnabled, setShakeToHideEnabled] = useState(false);

  useEffect(() => {
    try {
      const storedHide = localStorage.getItem('privacy-hideAccountNames');
      if (storedHide) setHideAccountNames(JSON.parse(storedHide));

      const storedReveal = localStorage.getItem('privacy-tapToReveal');
      if (storedReveal) setTapToReveal(JSON.parse(storedReveal));

      const storedShake = localStorage.getItem('privacy-shakeToHide');
      if (storedShake) setShakeToHideEnabled(JSON.parse(storedShake));
    } catch (e) {
      console.error('Failed to access localStorage for privacy settings', e);
    }
  }, []);

  const handleSetHideAccountNames = (value: boolean) => {
    try {
      localStorage.setItem('privacy-hideAccountNames', JSON.stringify(value));
    } catch (e) {
      console.error('Failed to set localStorage for privacy settings', e);
    }
    setHideAccountNames(value);
  };

  const handleSetTapToReveal = (value: boolean) => {
    try {
      localStorage.setItem('privacy-tapToReveal', JSON.stringify(value));
    } catch (e) {
      console.error('Failed to set localStorage for privacy settings', e);
    }
    setTapToReveal(value);
  };

  const handleShake = useCallback(() => {
    handleSetHideAccountNames(true);
    handleSetTapToReveal(true);
  }, []);

  const motionHandler = useCallback(
    (event: DeviceMotionEvent) => {
      // Static variable to hold the last shake time
      if (!(motionHandler as any).lastShakeTime) {
        (motionHandler as any).lastShakeTime = 0;
      }
      const now = Date.now();
      if (now - (motionHandler as any).lastShakeTime < SHAKE_TIMEOUT) {
        return;
      }
      const { acceleration } = event;
      if (
        !acceleration ||
        !acceleration.x ||
        !acceleration.y ||
        !acceleration.z
      ) {
        return;
      }
      const magnitude = Math.sqrt(
        acceleration.x ** 2 + acceleration.y ** 2 + acceleration.z ** 2
      );
      if (magnitude > SHAKE_THRESHOLD) {
        (motionHandler as any).lastShakeTime = now;
        handleShake();
      }
    },
    [handleShake]
  );

  useEffect(() => {
    if (shakeToHideEnabled) {
      window.addEventListener('devicemotion', motionHandler);
    }
    return () => {
      window.removeEventListener('devicemotion', motionHandler);
    };
  }, [shakeToHideEnabled, motionHandler]);

  const setShakeEnabled = (enabled: boolean) => {
    try {
      localStorage.setItem('privacy-shakeToHide', JSON.stringify(enabled));
    } catch (e) {
      console.error('Failed to set localStorage for privacy settings', e);
    }
    setShakeToHideEnabled(enabled);
  };

  const enableShakeToHide = async (): Promise<
    'granted' | 'denied' | 'not_supported'
  > => {
    if (typeof (DeviceMotionEvent as any).requestPermission !== 'function') {
      // Not iOS 13+ or not a secure context
      setShakeEnabled(true);
      return 'granted';
    }

    try {
      const permissionState = await (DeviceMotionEvent as any).requestPermission();
      if (permissionState === 'granted') {
        setShakeEnabled(true);
        return 'granted';
      } else {
        setShakeEnabled(false);
        return 'denied';
      }
    } catch (e) {
      console.error('Shake to hide permission request failed', e);
      setShakeEnabled(false);
      return 'denied';
    }
  };

  const disableShakeToHide = () => {
    setShakeEnabled(false);
  };

  const value = {
    hideAccountNames,
    setHideAccountNames: handleSetHideAccountNames,
    tapToReveal,
    setTapToReveal: handleSetTapToReveal,
    shakeToHideEnabled,
    enableShakeToHide,
    disableShakeToHide,
  };

  return (
    <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  const context = useContext(PrivacyContext);
  if (context === undefined) {
    throw new Error('usePrivacy must be used within a PrivacyProvider');
  }
  return context;
}
