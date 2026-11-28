import React from 'react';

export default function WelcomeScreen({ onStart }) {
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
        justifyContent: 'space-between',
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

          .tap-order-btn {
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), filter 0.2s ease;
          }
          .tap-order-btn:hover {
            transform: translateY(-3px) scale(1.03);
            filter: drop-shadow(0 16px 28px rgba(0, 0, 0, 0.45));
          }
          .tap-order-btn:active {
            transform: scale(0.98);
          }

          .merch-hero-btn {
            transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), filter 0.25s ease;
          }
          .merch-hero-btn:hover {
            transform: scale(1.02);
            filter: drop-shadow(0 20px 32px rgba(0, 0, 0, 0.35));
          }
          .merch-hero-btn:active {
            transform: scale(0.98);
          }
        `}
      </style>

      {/* --- TOP LAYERED CURVED WAVES SVG (Full-Bleed Edge-to-Edge) --- */}
      <svg
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '38%',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <linearGradient id="topWaveLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#bd1818" />
            <stop offset="100%" stopColor="#8f0d0d" />
          </linearGradient>
          <linearGradient id="topWaveMid" x1="0%" y1="0%" x2="100%" y2="80%">
            <stop offset="0%" stopColor="#9e0f0f" />
            <stop offset="100%" stopColor="#6e0707" />
          </linearGradient>
          <linearGradient id="topWaveDark" x1="0%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#7a0808" />
            <stop offset="100%" stopColor="#4f0303" />
          </linearGradient>
        </defs>

        {/* Outer lighter red sweeping wave */}
        <path
          d="M0,0 L1180,0 C920,160 540,340 0,490 Z"
          fill="url(#topWaveLight)"
        />
        {/* Middle crimson diagonal wave */}
        <path
          d="M0,0 L1140,0 C820,130 440,240 0,340 Z"
          fill="url(#topWaveMid)"
        />
        {/* Deep maroon top-left wave */}
        <path
          d="M0,0 L1110,0 C760,90 380,150 0,210 Z"
          fill="url(#topWaveDark)"
        />
      </svg>

      {/* --- BOTTOM LAYERED CURVED WAVES SVG (Full-Bleed Edge-to-Edge) --- */}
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

      {/* --- TOP HEADER (Transparent Logo + Title) --- */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          width: '100%',
          padding: '1.75rem 2.5rem',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img
            src="/bsitlogo.png"
            alt="BSIT Logo"
            style={{
              height: '56px',
              width: '56px',
              objectFit: 'contain',
              backgroundColor: 'transparent',
              filter: 'drop-shadow(0 3px 8px rgba(0, 0, 0, 0.35))',
            }}
          />
          <h1
            style={{
              fontFamily: "'Montserrat', sans-serif",
              color: '#ffffff',
              letterSpacing: '1.2px',
              fontSize: '1.4rem',
              fontWeight: 800,
              margin: 0,
              textTransform: 'uppercase',
              textShadow: '0 2px 6px rgba(0, 0, 0, 0.35)',
            }}
          >
            PARSERS MERCHANDISE
          </h1>
        </div>
      </div>

      {/* --- CENTER HERO MERCHANDISE (Clickable Visual Only - No Redirect) --- */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: 1,
          width: '100%',
          padding: '0 1.5rem',
          boxSizing: 'border-box',
        }}
      >
        <button
          type="button"
          onClick={(e) => e.preventDefault()}
          aria-label="Parsers Merchandise Showcase"
          className="merch-hero-btn"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            margin: '0 auto',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            outline: 'none',
          }}
        >
          <img
            src="/bsitmerch.png"
            alt="Parsers Merchandise Showcase"
            style={{
              display: 'block',
              margin: '0 auto',
              maxHeight: '67vh',
              width: 'auto',
              maxWidth: '94vw',
              objectFit: 'contain',
              imageRendering: '-webkit-optimize-contrast',
              filter: 'drop-shadow(0 16px 28px rgba(0, 0, 0, 0.28))',
            }}
          />
        </button>
      </div>

      {/* --- BOTTOM CENTERED TAP TO ORDER BUTTON (Redirects via onStart) --- */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          paddingBottom: '2.25rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <button
          type="button"
          onClick={onStart}
          className="tap-order-btn"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            margin: '0 auto',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            filter: 'drop-shadow(0 12px 24px rgba(0, 0, 0, 0.38))',
          }}
        >
          <img
            src="/taporderbutton.png"
            alt="Tap to Order"
            style={{
              height: '76px',
              width: 'auto',
              maxWidth: '85vw',
              objectFit: 'contain',
              display: 'block',
              imageRendering: '-webkit-optimize-contrast',
            }}
          />
        </button>
      </div>
    </div>
  );
}