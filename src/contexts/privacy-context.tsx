'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

interface PrivacyContextType {
  hideAccountNames: boolean;
  setHideAccountNames: (value: boolean) => void;
  tapToReveal: boolean;
  setTapToReveal: (value: boolean) => void;
}

const PrivacyContext = createContext<PrivacyContextType | undefined>(undefined);

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hideAccountNames, setHideAccountNames] = useState(false);
  const [tapToReveal, setTapToReveal] = useState(true); // Default to on for better security

  useEffect(() => {
    try {
        const storedHide = localStorage.getItem('privacy-hideAccountNames');
        if (storedHide) {
            setHideAccountNames(JSON.parse(storedHide));
        }
        const storedReveal = localStorage.getItem('privacy-tapToReveal');
        if (storedReveal) {
            setTapToReveal(JSON.parse(storedReveal));
        }
    } catch(e) {
        console.error("Failed to access localStorage for privacy settings", e);
    }
  }, []);

  const handleSetHideAccountNames = (value: boolean) => {
    try {
        localStorage.setItem('privacy-hideAccountNames', JSON.stringify(value));
    } catch(e) {
         console.error("Failed to set localStorage for privacy settings", e);
    }
    setHideAccountNames(value);
  }

  const handleSetTapToReveal = (value: boolean) => {
    try {
        localStorage.setItem('privacy-tapToReveal', JSON.stringify(value));
    } catch(e) {
        console.error("Failed to set localStorage for privacy settings", e);
    }
    setTapToReveal(value);
  }

  const value = {
    hideAccountNames,
    setHideAccountNames: handleSetHideAccountNames,
    tapToReveal,
    setTapToReveal: handleSetTapToReveal,
  };

  return (
    <PrivacyContext.Provider value={value}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  const context = useContext(PrivacyContext);
  if (context === undefined) {
    throw new Error('usePrivacy must be used within a PrivacyProvider');
  }
  return context;
}
