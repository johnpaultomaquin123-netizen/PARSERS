import React, { useState, useMemo, useEffect } from 'react';
import './App.css';

import AdminLoginScreen from './components/AdminLoginScreen';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const [screen, setScreen] = useState('admin-login');
  const [errorMessage, setErrorMessage] = useState('');
  const [isPortraitTablet, setIsPortraitTablet] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight >= window.innerWidth : false
  );

  const isTabletMode = useMemo(() => {
    const envTablet =
      typeof import.meta !== 'undefined' &&
      import.meta.env &&
      (import.meta.env.VITE_TABLET_MODE === 'true' || import.meta.env.MODE === 'tablet');

    const queryTablet =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('mode') === 'tablet';

    return Boolean(envTablet || queryTablet);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleResize = () => {
      setIsPortraitTablet(window.innerHeight >= window.innerWidth);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const handleAdminPinSubmit = (enteredPin) => {
    if (enteredPin === '8633') {
      setErrorMessage('');
      setScreen('admin');
    } else {
      setErrorMessage('Incorrect PIN. Access Denied.');
    }
  };

  return (
    <div
      data-tablet-mode={isTabletMode ? 'true' : 'false'}
      data-orientation={isTabletMode ? (isPortraitTablet ? 'portrait' : 'landscape') : 'kiosk'}
      style={{
        position: isTabletMode ? 'fixed' : 'relative',
        inset: isTabletMode ? 0 : 'auto',
        width: '100vw',
        height: '100dvh',
        minHeight: '100vh',
        backgroundColor: '#ffffff',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        margin: 0,
        padding: 0,
        boxSizing: 'border-box',
      }}
    >
      {/* Full-bleed in Tablet Mode; Fixed 1080x800px Frame in Kiosk Mode */}
      <div
        className={`kiosk-container ${isTabletMode ? 'tablet-mode' : 'kiosk-mode'}`}
        style={{
          width: isTabletMode ? '100vw' : '1080px',
          height: isTabletMode ? '100dvh' : '800px',
          minWidth: isTabletMode ? '100vw' : 'auto',
          minHeight: isTabletMode ? '100dvh' : 'auto',
          maxWidth: isTabletMode ? 'none' : '100%',
          maxHeight: isTabletMode ? 'none' : '100%',
          backgroundColor: '#ffffff',
          boxShadow: 'none',
          border: isTabletMode ? 'none' : '2px solid #222',
          borderRadius: isTabletMode ? 0 : '16px',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'Arial, sans-serif',
          boxSizing: 'border-box',
        }}
      >
        {screen === 'admin-login' && (
          <AdminLoginScreen
            onLoginSuccess={handleAdminPinSubmit}
            errorMessage={errorMessage}
            isTabletMode={isTabletMode}
          />
        )}

        {screen === 'admin' && (
          <AdminDashboard
            isTabletMode={isTabletMode}
            onLogout={() => {
              setErrorMessage('');
              setScreen('admin-login');
            }}
          />
        )}
      </div>
    </div>
  );
}