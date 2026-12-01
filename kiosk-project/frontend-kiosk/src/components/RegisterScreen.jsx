import React, { useEffect, useRef, useState } from 'react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function formatIsoDate(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatDisplayDate(isoStr) {
  if (!isoStr) return '';
  const [y, m, d] = isoStr.split('-').map(Number);
  if (!y || !m || !d) return isoStr;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export default function RegisterScreen({ onRegister, onBack, errorMessage }) {
  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDay = today.getDate();
  const todayIso = formatIsoDate(todayYear, todayMonth, todayDay);

  const [schoolId, setSchoolId] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [localError, setLocalError] = useState('');

  // Calendar view state (defaults to a sensible student birth year when opened empty)
  const [viewYear, setViewYear] = useState(todayYear - 18);
  const [viewMonth, setViewMonth] = useState(0);

  const calendarRef = useRef(null);

  useEffect(() => {
    setLocalError('');
  }, [errorMessage]);

  const openCalendar = (e) => {
    if (e) e.stopPropagation();
    setShowKeyboard(false);
    setLocalError('');

    if (birthDate) {
      const [y, m] = birthDate.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    } else {
      setViewYear(todayYear - 18);
      setViewMonth(0);
    }
    setShowCalendar((prev) => !prev);
  };

  const handleSelectDay = (day) => {
    const iso = formatIsoDate(viewYear, viewMonth, day);
    if (iso > todayIso) return;
    setBirthDate(iso);
    setLocalError('');
    setShowCalendar(false);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => Math.max(1920, y - 1));
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewYear === todayYear && viewMonth >= todayMonth) return;
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => Math.min(todayYear, y + 1));
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    const trimmedId = schoolId.trim();

    if (!/^\d{7}$/.test(trimmedId)) {
      setLocalError('School ID must be exactly 7 digits.');
      return;
    }

    if (!birthDate) {
      setLocalError('Please select your birth date.');
      return;
    }

    if (birthDate > todayIso) {
      setLocalError('Birth date cannot be in the future.');
      return;
    }

    setLocalError('');
    setShowKeyboard(false);
    setShowCalendar(false);
    onRegister(trimmedId, birthDate);
  };

  const handleKeyPress = (key) => {
    if (key === 'BACKSPACE') {
      setSchoolId((prev) => prev.slice(0, -1));
      setLocalError('');
    } else if (key === 'CLEAR') {
      setSchoolId('');
      setLocalError('');
    } else if (key === 'ENTER') {
      setShowKeyboard(false);
    } else if (/^\d$/.test(key)) {
      setSchoolId((prev) => (prev.length < 7 ? prev + key : prev));
      setLocalError('');
    }
  };

  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['CLEAR', '0', 'BACKSPACE'],
  ];

  // Build calendar cells for viewYear / viewMonth
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const calendarCells = [];
  for (let i = 0; i < firstDayOfMonth; i += 1) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    calendarCells.push(d);
  }

  const yearOptions = [];
  for (let y = todayYear; y >= 1940; y -= 1) {
    yearOptions.push(y);
  }

  const isNextMonthDisabled = viewYear === todayYear && viewMonth >= todayMonth;
  const displayError = localError || errorMessage;

  return (
    <div
      onClick={() => {
        setShowKeyboard(false);
        setShowCalendar(false);
      }}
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

          @keyframes calPop {
            from { opacity: 0; transform: translateY(-6px) scale(0.98); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }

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

          .cal-day-btn {
            transition: background-color 0.14s ease, color 0.14s ease, transform 0.12s ease;
          }
          .cal-day-btn:hover:not(:disabled) {
            background-color: #fde8e8;
            color: #9e0f0f;
            transform: scale(1.06);
          }
          .cal-day-btn:active:not(:disabled) {
            transform: scale(0.95);
          }

          .cal-nav-btn {
            transition: background-color 0.15s ease, transform 0.12s ease;
          }
          .cal-nav-btn:hover:not(:disabled) {
            background-color: #f4e3e3;
          }
          .cal-nav-btn:active:not(:disabled) {
            transform: scale(0.94);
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

        <path d="M540,0 L0,0 L0,340 C140,235 300,115 540,0 Z" fill="url(#authTopWaveLight)" />
        <path d="M440,0 L0,0 L0,260 C120,175 250,85 440,0 Z" fill="url(#authTopWaveMid)" />
        <path d="M340,0 L0,0 L0,185 C100,120 200,55 340,0 Z" fill="url(#authTopWaveDark)" />

        <path d="M900,0 L1440,0 L1440,340 C1300,235 1140,115 900,0 Z" fill="url(#authTopWaveLight)" />
        <path d="M1000,0 L1440,0 L1440,260 C1320,175 1190,85 1000,0 Z" fill="url(#authTopWaveMid)" />
        <path d="M1100,0 L1440,0 L1440,185 C1340,120 1240,55 1100,0 Z" fill="url(#authTopWaveDark)" />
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

        <path d="M0,330 C320,240 560,360 920,240 C1160,160 1320,60 1440,10 L1440,560 L0,560 Z" fill="url(#botWaveLight)" />
        <path d="M0,410 C380,310 680,420 1050,290 C1240,220 1360,150 1440,110 L1440,560 L0,560 Z" fill="url(#botWaveMid)" />
        <path d="M0,490 C440,400 820,470 1180,340 C1310,290 1390,250 1440,220 L1440,560 L0,560 Z" fill="url(#botWaveDark)" />
      </svg>

      {/* --- TOP HEADER --- */}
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

        {displayError && (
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
            {displayError}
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
            maxLength={7}
            value={schoolId}
            onFocus={() => {
              setShowCalendar(false);
              setShowKeyboard(true);
            }}
            onClick={(e) => {
              e.stopPropagation();
              setShowCalendar(false);
              setShowKeyboard(true);
            }}
            onChange={(e) => {
              setSchoolId(e.target.value.replace(/\D/g, '').slice(0, 7));
              setLocalError('');
            }}
            readOnly
            placeholder="Tap to enter 7-digit School ID"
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

          {/* Birth Date Field + Aesthetic Calendar Popover */}
          <div
            ref={calendarRef}
            onClick={(e) => e.stopPropagation()}
            style={{ position: 'relative', width: '100%' }}
          >
            <label
              htmlFor="register-birthdate-btn"
              style={{
                display: 'block',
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

            <button
              id="register-birthdate-btn"
              type="button"
              onClick={openCalendar}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.95rem 1.25rem',
                borderRadius: '14px',
                border: showCalendar ? '2px solid #a91b1b' : '1.6px solid #7a0c0c',
                fontFamily: "'Montserrat', sans-serif",
                fontSize: '1.15rem',
                fontWeight: 600,
                color: birthDate ? '#111111' : '#7a7a7a',
                outline: 'none',
                backgroundColor: '#ffffff',
                boxShadow: showCalendar
                  ? '0 6px 16px rgba(169, 27, 27, 0.18)'
                  : '0 4px 10px rgba(0, 0, 0, 0.12)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                textAlign: 'left',
              }}
            >
              <span>{birthDate ? formatDisplayDate(birthDate) : 'Select birth date'}</span>
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#9e0f0f',
                }}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="18" rx="4" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </span>
            </button>

            {showCalendar && (
              <div
                style={{
                  position: 'fixed',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 'min(92vw, 370px)',
                  backgroundColor: '#ffffff',
                  borderRadius: '20px',
                  border: '1.5px solid #e7d4d4',
                  boxShadow: '0 22px 48px rgba(45, 5, 5, 0.28)',
                  padding: '1.15rem',
                  zIndex: 300,
                  boxSizing: 'border-box',
                  animation: 'calPop 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* Calendar Header: Month & Year Pickers + Prev/Next */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.4rem',
                    marginBottom: '0.9rem',
                  }}
                >
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="cal-nav-btn"
                    aria-label="Previous month"
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      border: '1px solid #e5d2d2',
                      backgroundColor: '#fdf8f8',
                      color: '#8f0b0b',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ‹
                  </button>

                  <div style={{ display: 'flex', gap: '0.4rem', flex: 1, justifyContent: 'center' }}>
                    <select
                      aria-label="Month"
                      value={viewMonth}
                      onChange={(e) => setViewMonth(Number(e.target.value))}
                      style={{
                        padding: '0.42rem 0.55rem',
                        borderRadius: '10px',
                        border: '1.5px solid #d9bcbc',
                        backgroundColor: '#fffafa',
                        color: '#640909',
                        fontFamily: "'Montserrat', sans-serif",
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      {MONTHS.map((mName, idx) => {
                        const disabledMonth = viewYear === todayYear && idx > todayMonth;
                        return (
                          <option key={mName} value={idx} disabled={disabledMonth}>
                            {mName}
                          </option>
                        );
                      })}
                    </select>

                    <select
                      aria-label="Year"
                      value={viewYear}
                      onChange={(e) => {
                        const nextY = Number(e.target.value);
                        setViewYear(nextY);
                        if (nextY === todayYear && viewMonth > todayMonth) {
                          setViewMonth(todayMonth);
                        }
                      }}
                      style={{
                        padding: '0.42rem 0.55rem',
                        borderRadius: '10px',
                        border: '1.5px solid #d9bcbc',
                        backgroundColor: '#fffafa',
                        color: '#640909',
                        fontFamily: "'Montserrat', sans-serif",
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextMonth}
                    disabled={isNextMonthDisabled}
                    className="cal-nav-btn"
                    aria-label="Next month"
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      border: '1px solid #e5d2d2',
                      backgroundColor: isNextMonthDisabled ? '#f5f5f5' : '#fdf8f8',
                      color: isNextMonthDisabled ? '#bbbbbb' : '#8f0b0b',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                      cursor: isNextMonthDisabled ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ›
                  </button>
                </div>

                {/* Weekday Headers */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    gap: '0.2rem',
                    marginBottom: '0.35rem',
                    textAlign: 'center',
                  }}
                >
                  {WEEKDAYS.map((wd) => (
                    <span
                      key={wd}
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        color: '#9e0f0f',
                        padding: '0.2rem 0',
                      }}
                    >
                      {wd}
                    </span>
                  ))}
                </div>

                {/* Days Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    gap: '0.25rem',
                  }}
                >
                  {calendarCells.map((day, idx) => {
                    if (!day) {
                      return <div key={`empty-${idx}`} style={{ height: '38px' }} />;
                    }

                    const cellIso = formatIsoDate(viewYear, viewMonth, day);
                    const isSelected = birthDate === cellIso;
                    const isFuture = cellIso > todayIso;
                    const isToday = cellIso === todayIso;

                    return (
                      <button
                        key={cellIso}
                        type="button"
                        disabled={isFuture}
                        onClick={() => handleSelectDay(day)}
                        className="cal-day-btn"
                        style={{
                          height: '38px',
                          borderRadius: '10px',
                          border: isToday && !isSelected ? '1.5px solid #b31414' : '1px solid transparent',
                          background: isSelected
                            ? 'linear-gradient(180deg, #b31414 0%, #8f0b0b 100%)'
                            : 'transparent',
                          color: isFuture ? '#cccccc' : isSelected ? '#ffffff' : '#1f1f1f',
                          fontFamily: "'Montserrat', sans-serif",
                          fontSize: '0.88rem',
                          fontWeight: isSelected || isToday ? 700 : 500,
                          cursor: isFuture ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                {/* Footer Actions */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '0.85rem',
                    paddingTop: '0.7rem',
                    borderTop: '1px solid #f0e4e4',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setBirthDate('');
                      setShowCalendar(false);
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#8f0d0d',
                      fontFamily: "'Montserrat', sans-serif",
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '0.3rem 0.5rem',
                    }}
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCalendar(false)}
                    style={{
                      backgroundColor: '#f7dada',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#8f0d0d',
                      fontFamily: "'Montserrat', sans-serif",
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '0.38rem 0.8rem',
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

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