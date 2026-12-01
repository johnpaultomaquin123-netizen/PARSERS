import React, { useState } from 'react';

export default function AdminLoginScreen({
  onLoginSuccess,
  onBack,
  errorMessage,
  isTabletMode = false,
}) {
  const [pin, setPin] = useState('');
  const [showKeypad, setShowKeypad] = useState(false);

  const handleKeyPress = (key) => {
    if (key === 'BACKSPACE') {
      setPin((prev) => prev.slice(0, -1));
    } else if (key === 'CLEAR') {
      setPin('');
    } else if (key === 'ENTER') {
      onLoginSuccess(pin);
    } else if (/^\d$/.test(key)) {
      if (pin.length < 4) {
        const newPin = pin + key;
        setPin(newPin);
        // Auto-submit when 4 digits are reached
        if (newPin.length === 4) {
          setTimeout(() => onLoginSuccess(newPin), 200);
        }
      }
    }
  };

  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['CLEAR', '0', 'BACKSPACE'],
  ];

  const keypadReserveBottom = isTabletMode ? '21.5rem' : '21rem';
  const idleReserveBottom = isTabletMode ? '2.25rem' : '2rem';

  return (
    <div
      data-tablet-mode={isTabletMode ? 'true' : 'false'}
      onClick={() => setShowKeypad(false)} // Clicking anywhere outside closes the keypad
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        fontFamily: "'Montserrat', sans-serif",
        boxSizing: 'border-box',
        margin: 0,
        padding: showKeypad
          ? `${isTabletMode ? '1.35rem' : '1.5rem'} ${isTabletMode ? '1.35rem' : '1.5rem'} ${keypadReserveBottom} ${isTabletMode ? '1.35rem' : '1.5rem'}`
          : `${isTabletMode ? '2.2rem' : '2.4rem'} ${isTabletMode ? '1.5rem' : '1.75rem'} ${idleReserveBottom} ${isTabletMode ? '1.5rem' : '1.75rem'}`,
        transition: 'padding 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        zIndex: 50,
      }}
    >
      {/* Load Montserrat Google Font & Button Animations */}
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap');

          @keyframes slideUp {
            from {
              transform: translateY(100%);
              opacity: 0.85;
            }
            to {
              transform: translateY(0);
              opacity: 1;
            }
          }

          .back-nav-btn {
            transition: transform 0.2s ease, opacity 0.2s ease;
          }
          .back-nav-btn:hover {
            transform: translateX(-3px);
            opacity: 0.85;
          }

          .pin-box-btn {
            transition: transform 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
          }
          .pin-box-btn:hover {
            transform: translateY(-2px);
            background-color: #fff8f8 !important;
            box-shadow: 0 6px 14px rgba(158, 15, 15, 0.16) !important;
          }
          .pin-box-btn:active {
            transform: scale(0.96);
          }

          .kiosk-key-btn {
            transition: transform 0.1s ease, background-color 0.15s ease;
          }
          .kiosk-key-btn:active {
            transform: scale(0.95);
          }
        `}
      </style>

      {/* --- TOP-LEFT & TOP-RIGHT LAYERED ACCENT CURVES SVG --- */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: showKeypad ? (isTabletMode ? '17%' : '19%') : isTabletMode ? '22%' : '25%',
          zIndex: 1,
          pointerEvents: 'none',
          transition: 'height 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <defs>
          <linearGradient id="adminTopWaveLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#bd1818" />
            <stop offset="100%" stopColor="#8f0d0d" />
          </linearGradient>
          <linearGradient id="adminTopWaveMid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9e0f0f" />
            <stop offset="100%" stopColor="#6e0707" />
          </linearGradient>
          <linearGradient id="adminTopWaveDark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7a0808" />
            <stop offset="100%" stopColor="#4f0303" />
          </linearGradient>
        </defs>

        {/* --- LEFT SIDE LAYERED CURVES --- */}
        <path
          d="M540,0 L0,0 L0,340 C140,235 300,115 540,0 Z"
          fill="url(#adminTopWaveLight)"
        />
        <path
          d="M440,0 L0,0 L0,260 C120,175 250,85 440,0 Z"
          fill="url(#adminTopWaveMid)"
        />
        <path
          d="M340,0 L0,0 L0,185 C100,120 200,55 340,0 Z"
          fill="url(#adminTopWaveDark)"
        />

        {/* --- RIGHT SIDE LAYERED CURVES --- */}
        <path
          d="M900,0 L1440,0 L1440,340 C1300,235 1140,115 900,0 Z"
          fill="url(#adminTopWaveLight)"
        />
        <path
          d="M1000,0 L1440,0 L1440,260 C1320,175 1190,85 1000,0 Z"
          fill="url(#adminTopWaveMid)"
        />
        <path
          d="M1100,0 L1440,0 L1440,185 C1340,120 1240,55 1100,0 Z"
          fill="url(#adminTopWaveDark)"
        />
      </svg>

      {/* --- BOTTOM LAYERED CURVED WAVES SVG --- */}
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: showKeypad ? (isTabletMode ? '32%' : '34%') : isTabletMode ? '40%' : '44%',
          zIndex: 1,
          pointerEvents: 'none',
          transition: 'height 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <defs>
          <linearGradient id="adminBotWaveLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b81414" />
            <stop offset="100%" stopColor="#850a0a" />
          </linearGradient>
          <linearGradient id="adminBotWaveMid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#990d0d" />
            <stop offset="100%" stopColor="#660606" />
          </linearGradient>
          <linearGradient id="adminBotWaveDark" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#520303" />
            <stop offset="100%" stopColor="#7d0909" />
          </linearGradient>
        </defs>

        {/* Back sweeping S-curve wave */}
        <path
          d="M0,330 C320,240 560,360 920,240 C1160,160 1320,60 1440,10 L1440,560 L0,560 Z"
          fill="url(#adminBotWaveLight)"
        />
        {/* Middle wave */}
        <path
          d="M0,410 C380,310 680,420 1050,290 C1240,220 1360,150 1440,110 L1440,560 L0,560 Z"
          fill="url(#adminBotWaveMid)"
        />
        {/* Foreground deep maroon base wave */}
        <path
          d="M0,490 C440,400 820,470 1180,340 C1310,290 1390,250 1440,220 L1440,560 L0,560 Z"
          fill="url(#adminBotWaveDark)"
        />
      </svg>

      {/* --- TOP-LEFT BACK BUTTON --- */}
      {typeof onBack === 'function' && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBack();
          }}
          className="back-nav-btn"
          aria-label="Back"
          style={{
            position: 'absolute',
            top: '1.1rem',
            left: '1.5rem',
            zIndex: 3,
            background: 'transparent',
            border: 'none',
            color: '#ffffff',
            fontFamily: "'Montserrat', sans-serif",
            fontSize: isTabletMode ? '0.9rem' : '0.95rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '0.4rem',
            textShadow: '0 2px 6px rgba(0, 0, 0, 0.35)',
          }}
        >
          <svg
            width={isTabletMode ? '18' : '20'}
            height={isTabletMode ? '18' : '20'}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back
        </button>
      )}

      {/* --- LOGO & TITLE AT THE MARKED UPPER LINE --- */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: showKeypad ? '11px' : isTabletMode ? '13px' : '15px',
          width: 'max-content',
          maxWidth: '100%',
          marginTop: showKeypad ? '0.25rem' : isTabletMode ? '0.65rem' : '0.85rem',
          marginBottom: showKeypad ? '3.3rem' : isTabletMode ? '4.8rem' : '5rem',
          transition: 'margin 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <img
          src="/bsitlogo.png"
          alt="BSIT Logo"
          style={{
            height: showKeypad ? '36px' : isTabletMode ? '44px' : '50px',
            width: showKeypad ? '36px' : isTabletMode ? '44px' : '50px',
            objectFit: 'contain',
            backgroundColor: 'transparent',
            flexShrink: 0,
            transition: 'height 0.24s ease, width 0.24s ease',
          }}
        />
        <h1
          style={{
            fontFamily: "'Montserrat', sans-serif",
            color: '#640909',
            letterSpacing: '0.75px',
            fontSize: showKeypad ? '1.22rem' : isTabletMode ? '1.42rem' : '1.7rem',
            fontWeight: 800,
            margin: 0,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            transition: 'font-size 0.24s ease',
          }}
        >
          PARSERS MERCHANDISE
        </h1>
      </div>

      {/* --- DEDICATED ADMIN LOGIN CONTAINER --- */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: isTabletMode ? '400px' : '420px',
          backgroundColor: 'rgba(255, 255, 255, 0.98)',
          borderRadius: '20px',
          border: '1.5px solid #f0d8d8',
          boxShadow: '0 10px 28px rgba(100, 9, 9, 0.12)',
          padding: showKeypad
            ? isTabletMode
              ? '0.9rem 1.3rem'
              : '1rem 1.5rem'
            : isTabletMode
            ? '1.5rem 1.65rem'
            : '1.8rem 1.75rem',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          transition: 'padding 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <h2
          style={{
            fontFamily: "'Montserrat', sans-serif",
            color: '#a91b1b',
            fontSize: showKeypad ? '1.5rem' : isTabletMode ? '1.8rem' : '2.1rem',
            fontWeight: 800,
            margin: showKeypad ? '0 0 0.2rem 0' : '0 0 0.4rem 0',
            textAlign: 'center',
            transition: 'font-size 0.24s ease, margin 0.24s ease',
          }}
        >
          Admin Login
        </h2>

        <p
          style={{
            fontFamily: "'Montserrat', sans-serif",
            color: '#555555',
            fontSize: showKeypad ? '0.82rem' : isTabletMode ? '0.9rem' : '0.95rem',
            fontWeight: 500,
            margin: showKeypad ? '0 0 0.8rem 0' : isTabletMode ? '0 0 1.3rem 0' : '0 0 1.55rem 0',
            transition: 'margin 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            textAlign: 'center',
          }}
        >
          Tap PIN boxes below to open keypad
        </p>

        {errorMessage && (
          <p
            style={{
              width: '100%',
              boxSizing: 'border-box',
              color: '#8f0d0d',
              backgroundColor: '#fde8e8',
              border: '1px solid #f5bcbc',
              padding: showKeypad ? '0.45rem 0.7rem' : '0.75rem 1rem',
              borderRadius: '12px',
              margin: showKeypad ? '0 0 0.65rem 0' : '0 0 1rem 0',
              fontSize: showKeypad ? '0.82rem' : '0.95rem',
              fontWeight: 600,
              textAlign: 'center',
            }}
          >
            {errorMessage}
          </p>
        )}

        {/* 4-Digit PIN Boxes */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: isTabletMode ? '10px' : '12px',
          }}
        >
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              onClick={(e) => {
                e.stopPropagation(); // Prevent outer click listener from firing
                setShowKeypad(true);
              }}
              className="pin-box-btn"
              style={{
                width: showKeypad ? '46px' : isTabletMode ? '52px' : '54px',
                height: showKeypad ? '46px' : isTabletMode ? '52px' : '54px',
                borderRadius: '12px',
                border: showKeypad ? '2px solid #a91b1b' : '1.6px solid #7a0c0c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: showKeypad ? '1.6rem' : isTabletMode ? '1.75rem' : '1.9rem',
                fontWeight: 800,
                backgroundColor: '#ffffff',
                color: '#a91b1b',
                boxShadow: '0 4px 10px rgba(0, 0, 0, 0.12)',
                cursor: 'pointer',
                userSelect: 'none',
                transition: 'width 0.2s ease, height 0.2s ease',
              }}
              title="Click to enter PIN"
            >
              {pin[index] ? '•' : ''}
            </div>
          ))}
        </div>
      </div>

      {/* --- ON-SCREEN KIOSK KEYPAD (Conditionally rendered) --- */}
      {showKeypad && (
        <div
          onClick={(e) => e.stopPropagation()} // Clicking inside the keypad won't close it
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            backgroundColor: '#ffffff',
            padding: isTabletMode ? '0.7rem 1.1rem 0.9rem' : '0.75rem 1.2rem 0.9rem',
            boxShadow: '0 -6px 22px rgba(0, 0, 0, 0.12)',
            borderTop: '1.5px solid #ead8d8',
            zIndex: 200,
            boxSizing: 'border-box',
            animation: 'slideUp 0.2s ease-out',
          }}
        >
          <div style={{ maxWidth: isTabletMode ? '400px' : '420px', margin: '0 auto' }}>
            {/* Numeric Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: isTabletMode ? '0.45rem' : '0.45rem',
                marginBottom: isTabletMode ? '0.45rem' : '0.45rem',
              }}
            >
              {keys.flat().map((key) => {
                const isAction = key === 'BACKSPACE' || key === 'CLEAR';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeyPress(key)}
                    className="kiosk-key-btn"
                    style={{
                      padding: isTabletMode ? '0.64rem' : '0.62rem',
                      fontFamily: "'Montserrat', sans-serif",
                      fontSize: isAction
                        ? isTabletMode
                          ? '0.88rem'
                          : '0.9rem'
                        : isTabletMode
                        ? '1.16rem'
                        : '1.2rem',
                      fontWeight: 700,
                      backgroundColor: isAction ? '#f7dada' : '#ffffff',
                      color: isAction ? '#9e0f0f' : '#1f1f1f',
                      border: '1px solid #e2d4d4',
                      borderRadius: '10px',
                      boxShadow: '0 2px 5px rgba(0, 0, 0, 0.06)',
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                  >
                    {key === 'BACKSPACE' ? '⌫' : key === 'CLEAR' ? 'Clear' : key}
                  </button>
                );
              })}
            </div>

            {/* Full-width Enter Button */}
            <button
              type="button"
              onClick={() => handleKeyPress('ENTER')}
              className="kiosk-key-btn"
              style={{
                width: '100%',
                padding: isTabletMode ? '0.72rem' : '0.75rem',
                fontFamily: "'Montserrat', sans-serif",
                fontSize: isTabletMode ? '1.02rem' : '1.05rem',
                fontWeight: 800,
                background: 'linear-gradient(180deg, #b31414 0%, #8f0b0b 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                boxShadow: '0 4px 10px rgba(143, 11, 11, 0.3)',
                cursor: 'pointer',
                letterSpacing: '1px',
              }}
            >
              ENTER ↵
            </button>
          </div>
        </div>
      )}
    </div>
  );
}