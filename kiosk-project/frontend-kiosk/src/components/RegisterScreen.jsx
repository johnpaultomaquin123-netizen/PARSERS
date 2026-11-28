import React, { useState } from 'react';

export default function RegisterScreen({ onRegister, onBack, errorMessage }) {
  const [schoolId, setSchoolId] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [showKeyboard, setShowKeyboard] = useState(false);

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (!schoolId || !birthDate) return;
    setShowKeyboard(false);
    onRegister(schoolId, birthDate);
  };

  const handleKeyPress = (key) => {
    if (key === 'BACKSPACE') {
      setSchoolId((prev) => prev.slice(0, -1));
    } else if (key === 'CLEAR') {
      setSchoolId('');
    } else if (key === 'ENTER') {
      setShowKeyboard(false);
    } else if (/^\d$/.test(key)) {
      setSchoolId((prev) => prev + key);
    }
  };

  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['CLEAR', '0', 'BACKSPACE'],
  ];

  return (
    <div
      onClick={() => setShowKeyboard(false)}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        fontFamily: "'Montserrat', sans-serif",
        boxSizing: 'border-box',
        margin: 0,
        padding: 0,
        zIndex: 50,
      }}
    >
      {/* Load Montserrat Google Font & Button Animations */}
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap');

          .register-submit-btn {
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, filter 0.2s ease;
          }
          .register-submit-btn:hover {
            transform: translateY(-2px) scale(1.015);
            box-shadow: 0 10px 22px rgba(122, 9, 9, 0.36) !important;
          }
          .register-submit-btn:active {
            transform: scale(0.985);
          }

          .back-nav-btn {
            transition: transform 0.2s ease, opacity 0.2s ease;
          }
          .back-nav-btn:hover {
            transform: translateX(-3px);
            opacity: 0.85;
          }

          .kiosk-key-btn {
            transition: transform 0.1s ease, background-color 0.15s ease;
          }
          .kiosk-key-btn:active {
            transform: scale(0.95);
          }
        `}
      </style>

      {/* --- TOP-LEFT & TOP-RIGHT LAYERED ACCENT CURVES SVG (Exact Match to LoginScreen.jsx) --- */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '26%',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <linearGradient id="authTopWaveLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#bd1818" />
            <stop offset="100%" stopColor="#8f0d0d" />
          </linearGradient>
          <linearGradient id="authTopWaveMid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9e0f0f" />
            <stop offset="100%" stopColor="#6e0707" />
          </linearGradient>
          <linearGradient id="authTopWaveDark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7a0808" />
            <stop offset="100%" stopColor="#4f0303" />
          </linearGradient>
        </defs>

        {/* --- LEFT SIDE LAYERED CURVES --- */}
        <path
          d="M540,0 L0,0 L0,340 C140,235 300,115 540,0 Z"
          fill="url(#authTopWaveLight)"
        />
        <path
          d="M440,0 L0,0 L0,260 C120,175 250,85 440,0 Z"
          fill="url(#authTopWaveMid)"
        />
        <path
          d="M340,0 L0,0 L0,185 C100,120 200,55 340,0 Z"
          fill="url(#authTopWaveDark)"
        />

        {/* --- RIGHT SIDE LAYERED CURVES --- */}
        <path
          d="M900,0 L1440,0 L1440,340 C1300,235 1140,115 900,0 Z"
          fill="url(#authTopWaveLight)"
        />
        <path
          d="M1000,0 L1440,0 L1440,260 C1320,175 1190,85 1000,0 Z"
          fill="url(#authTopWaveMid)"
        />
        <path
          d="M1100,0 L1440,0 L1440,185 C1340,120 1240,55 1100,0 Z"
          fill="url(#authTopWaveDark)"
        />
      </svg>

      {/* --- BOTTOM LAYERED CURVED WAVES SVG (Exact Match to LoginScreen.jsx) --- */}
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '44%',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <linearGradient id="botWaveLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b81414" />
            <stop offset="100%" stopColor="#850a0a" />
          </linearGradient>
          <linearGradient id="botWaveMid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#990d0d" />
            <stop offset="100%" stopColor="#660606" />
          </linearGradient>
          <linearGradient id="botWaveDark" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#520303" />
            <stop offset="100%" stopColor="#7d0909" />
          </linearGradient>
        </defs>

        {/* Back sweeping S-curve wave */}
        <path
          d="M0,330 C320,240 560,360 920,240 C1160,160 1320,60 1440,10 L1440,560 L0,560 Z"
          fill="url(#botWaveLight)"
        />
        {/* Middle wave */}
        <path
          d="M0,410 C380,310 680,420 1050,290 C1240,220 1360,150 1440,110 L1440,560 L0,560 Z"
          fill="url(#botWaveMid)"
        />
        {/* Foreground deep maroon base wave */}
        <path
          d="M0,490 C440,400 820,470 1180,340 C1310,290 1390,250 1440,220 L1440,560 L0,560 Z"
          fill="url(#botWaveDark)"
        />
      </svg>

      {/* --- TOP HEADER (White Back Button on Left Curve + Centered Logo & Title) --- */}
      <header
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          padding: '1.1rem 2rem 0.25rem',
          boxSizing: 'border-box',
          flexShrink: 0,
        }}
      >
        {/* Top-Left White Back Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBack();
          }}
          className="back-nav-btn"
          aria-label="Back to Auth Screen"
          style={{
            position: 'absolute',
            left: '1.5rem',
            background: 'transparent',
            border: 'none',
            color: '#ffffff',
            fontFamily: "'Montserrat', sans-serif",
            fontSize: '0.95rem',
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
            width="20"
            height="20"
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

        {/* Centered Logo & PARSERS MERCHANDISE Title */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
          }}
        >
          <img
            src="/bsitlogo.png"
            alt="BSIT Logo"
            style={{
              height: '44px',
              width: '44px',
              objectFit: 'contain',
              backgroundColor: 'transparent',
            }}
          />
          <h1
            style={{
              fontFamily: "'Montserrat', sans-serif",
              color: '#640909',
              letterSpacing: '0.8px',
              fontSize: '1.25rem',
              fontWeight: 800,
              margin: 0,
              textTransform: 'uppercase',
            }}
          >
            PARSERS MERCHANDISE
          </h1>
        </div>
      </header>

      {/* --- CENTER REGISTER FORM --- */}
      <main
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: '460px',
          padding: '0 1.75rem',
          marginTop: showKeyboard ? '0.65rem' : '2.25rem',
          transition: 'margin-top 0.22s ease',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <h2
          style={{
            fontFamily: "'Montserrat', sans-serif",
            color: '#a91b1b',
            fontSize: '2.15rem',
            fontWeight: 800,
            margin: showKeyboard ? '0 0 1rem 0' : '0 0 1.65rem 0',
            transition: 'margin 0.22s ease',
            textAlign: 'center',
          }}
        >
          Register
        </h2>

        {errorMessage && (
          <p
            style={{
              width: '100%',
              boxSizing: 'border-box',
              color: '#8f0d0d',
              backgroundColor: '#fde8e8',
              border: '1px solid #f5bcbc',
              padding: '0.8rem 1rem',
              borderRadius: '12px',
              margin: '0 0 1.1rem 0',
              fontSize: '0.95rem',
              fontWeight: 600,
              textAlign: 'center',
            }}
          >
            {errorMessage}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
          }}
        >
          {/* School ID Field */}
          <label
            htmlFor="register-school-id-input"
            style={{
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '1.1rem',
              fontWeight: 500,
              color: '#1a1a1a',
              marginBottom: '0.45rem',
              textAlign: 'left',
            }}
          >
            School ID:
          </label>

          <input
            id="register-school-id-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={schoolId}
            onFocus={() => setShowKeyboard(true)}
            onClick={(e) => {
              e.stopPropagation();
              setShowKeyboard(true);
            }}
            readOnly
            placeholder="Tap to enter School ID"
            required
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '0.95rem 1.25rem',
              borderRadius: '14px',
              border: showKeyboard ? '2px solid #a91b1b' : '1.6px solid #7a0c0c',
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '1.15rem',
              fontWeight: 600,
              color: '#111111',
              outline: 'none',
              backgroundColor: '#ffffff',
              boxShadow: '0 4px 10px rgba(0, 0, 0, 0.12)',
              cursor: 'pointer',
              marginBottom: '1.15rem',
            }}
          />

          {/* Birth Date Field */}
          <label
            htmlFor="register-birthdate-input"
            style={{
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '1.1rem',
              fontWeight: 500,
              color: '#1a1a1a',
              marginBottom: '0.45rem',
              textAlign: 'left',
            }}
          >
            Birth Date:
          </label>

          <input
            id="register-birthdate-input"
            type="date"
            value={birthDate}
            onFocus={() => setShowKeyboard(false)}
            onClick={(e) => {
              e.stopPropagation();
              setShowKeyboard(false);
            }}
            onChange={(e) => setBirthDate(e.target.value)}
            required
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '0.95rem 1.25rem',
              borderRadius: '14px',
              border: '1.6px solid #7a0c0c',
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '1.15rem',
              fontWeight: 600,
              color: '#111111',
              outline: 'none',
              backgroundColor: '#ffffff',
              boxShadow: '0 4px 10px rgba(0, 0, 0, 0.12)',
              cursor: 'pointer',
            }}
          />

          {/* Register Submit Button */}
          <button
            type="submit"
            onClick={(e) => e.stopPropagation()}
            className="register-submit-btn"
            style={{
              width: '100%',
              marginTop: '1.65rem',
              padding: '1.05rem 2rem',
              background: 'linear-gradient(180deg, #b31414 0%, #8f0b0b 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '14px',
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '1.25rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 6px 14px rgba(122, 9, 9, 0.32)',
              textAlign: 'center',
            }}
          >
            Register
          </button>
        </form>
      </main>

      {/* --- ON-SCREEN KIOSK KEYPAD (for School ID) --- */}
      {showKeyboard && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            width: '100%',
            backgroundColor: '#f4eded',
            padding: '1rem 1.2rem 1.25rem',
            boxShadow: '0 -6px 22px rgba(0, 0, 0, 0.16)',
            borderTop: '2px solid #d9c5c5',
            zIndex: 200,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ maxWidth: '420px', margin: '0 auto' }}>
            {/* Numeric Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.55rem',
                marginBottom: '0.55rem',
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
                      padding: '0.85rem',
                      fontFamily: "'Montserrat', sans-serif",
                      fontSize: isAction ? '0.95rem' : '1.3rem',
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
                padding: '0.95rem',
                fontFamily: "'Montserrat', sans-serif",
                fontSize: '1.1rem',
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