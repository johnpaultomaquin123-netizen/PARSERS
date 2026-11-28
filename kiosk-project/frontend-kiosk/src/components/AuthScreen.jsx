import React from 'react';

export default function AuthScreen({ onSelectMode, onBack }) {
  return (
    <div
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
          @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800;900&display=swap');

          .auth-btn {
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, background-color 0.2s ease;
          }
          .auth-btn:hover {
            transform: translateY(-2px) scale(1.015);
            box-shadow: 0 10px 22px rgba(0, 0, 0, 0.22) !important;
          }
          .auth-btn:active {
            transform: scale(0.985);
          }

          .merch-circle-btn {
            transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease;
          }
          .merch-circle-btn:hover {
            transform: scale(1.02);
            box-shadow: 0 20px 40px rgba(105, 5, 5, 0.32) !important;
          }
          .merch-circle-btn:active {
            transform: scale(0.98);
          }

          .back-nav-btn {
            transition: transform 0.2s ease, opacity 0.2s ease;
          }
          .back-nav-btn:hover {
            transform: translateX(-3px);
            opacity: 0.85;
          }
        `}
      </style>

      {/* --- TOP-LEFT & TOP-RIGHT LAYERED ACCENT CURVES SVG (Non-Overlapping & Balanced) --- */}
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
        {/* Outer soft crimson curve sweeping from top-left to left edge */}
        <path
          d="M540,0 L0,0 L0,340 C140,235 300,115 540,0 Z"
          fill="url(#authTopWaveLight)"
        />
        {/* Middle crimson curve */}
        <path
          d="M440,0 L0,0 L0,260 C120,175 250,85 440,0 Z"
          fill="url(#authTopWaveMid)"
        />
        {/* Inner deep maroon curve */}
        <path
          d="M340,0 L0,0 L0,185 C100,120 200,55 340,0 Z"
          fill="url(#authTopWaveDark)"
        />

        {/* --- RIGHT SIDE LAYERED CURVES --- */}
        {/* Outer soft crimson curve sweeping from top-right to right edge */}
        <path
          d="M900,0 L1440,0 L1440,340 C1300,235 1140,115 900,0 Z"
          fill="url(#authTopWaveLight)"
        />
        {/* Middle crimson curve */}
        <path
          d="M1000,0 L1440,0 L1440,260 C1320,175 1190,85 1000,0 Z"
          fill="url(#authTopWaveMid)"
        />
        {/* Inner deep maroon curve */}
        <path
          d="M1100,0 L1440,0 L1440,185 C1340,120 1240,55 1100,0 Z"
          fill="url(#authTopWaveDark)"
        />
      </svg>

      {/* --- BOTTOM LAYERED CURVED WAVES SVG (Exact Match to WelcomeScreen.jsx) --- */}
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
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="back-nav-btn"
            aria-label="Back to Welcome Screen"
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
        )}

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

      {/* --- HERO CIRCLE + ACTION BUTTONS --- */}
      <main
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          width: '100%',
          padding: '0.75rem 1.5rem 0',
          boxSizing: 'border-box',
          gap: '2.1rem',
        }}
      >
        {/* Clickable Crimson Circle Container & Merch Showcase (Visual Only - No Redirect) */}
        <button
          type="button"
          onClick={(e) => e.preventDefault()}
          aria-label="Parsers Merchandise Showcase"
          className="merch-circle-btn"
          style={{
            width: 'clamp(330px, 47vh, 470px)',
            height: 'clamp(330px, 47vh, 470px)',
            maxWidth: '86vw',
            maxHeight: '86vw',
            borderRadius: '50%',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            outline: 'none',
            background: 'radial-gradient(circle at 35% 30%, #bf1919 0%, #8f0b0b 65%, #690505 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 16px 34px rgba(105, 5, 5, 0.25)',
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <img
            src="/bsitmerch.png"
            alt="Parsers Merchandise Showcase"
            style={{
              width: '84%',
              height: '84%',
              objectFit: 'contain',
              display: 'block',
              imageRendering: '-webkit-optimize-contrast',
              filter: 'drop-shadow(0 12px 18px rgba(0, 0, 0, 0.35))',
            }}
          />
        </button>

        {/* Login & Register Action Buttons Positioned Slightly Lower */}
        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.9rem',
          }}
        >
          <button
            type="button"
            onClick={() => onSelectMode('login')}
            className="auth-btn"
            style={{
              width: '100%',
              padding: '0.9rem 2rem',
              backgroundColor: '#ffffff',
              color: '#a31212',
              border: '1.8px solid #8f0d0d',
              borderRadius: '14px',
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '1.18rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 5px 12px rgba(0, 0, 0, 0.14)',
              textAlign: 'center',
            }}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('register')}
            className="auth-btn"
            style={{
              width: '100%',
              padding: '0.9rem 2rem',
              background: 'linear-gradient(180deg, #b31414 0%, #8f0b0b 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '14px',
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '1.18rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 6px 14px rgba(122, 9, 9, 0.32)',
              textAlign: 'center',
            }}
          >
            Register
          </button>
        </div>
      </main>
    </div>
  );
}