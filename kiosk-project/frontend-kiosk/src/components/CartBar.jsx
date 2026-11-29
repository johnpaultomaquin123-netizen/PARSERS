// Bottom "Show Cart" bar: white, full width, pinned to the bottom of the screen.
// Usage: <CartBar onClick={toggleCart} isOpen={cartOpen} />
export default function CartBar({ onClick, isOpen = false, height = 70 }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Show Cart"
      aria-expanded={isOpen}
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        height: `${height}px`,
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '0 1.1rem',
        backgroundColor: '#ffffff',
        border: 'none',
        borderTop: '1px solid #ece3e3',
        boxShadow: '0 -4px 14px rgba(0, 0, 0, 0.08)',
        cursor: 'pointer',
        boxSizing: 'border-box',
        fontFamily: "'Montserrat', sans-serif",
      }}
    >
      <img
        src="/Cart.png"
        alt=""
        style={{ width: '34px', height: '34px', objectFit: 'contain', display: 'block' }}
      />
      <span style={{ color: '#1a1a1a', fontSize: '0.95rem', fontWeight: 500 }}>
        Show Cart
      </span>
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        aria-hidden="true"
        style={{
          transform: isOpen ? 'rotate(180deg)' : 'none',
          transition: 'transform 0.2s ease',
        }}
      >
        <path
          d="M2.5 11 L8 5 L13.5 11"
          fill="none"
          stroke="#111111"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
