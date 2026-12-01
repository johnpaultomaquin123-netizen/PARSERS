import { useState } from 'react';
import { getWalletAmount, WalletPill } from './WalletBalance';

const CATEGORIES = ['Shirts', 'Caps', 'Lanyards', 'Keychains', 'Bags', 'Pins'];

const CATEGORY_ICONS = {
  Shirts: '/Shirts.png',
  Caps: '/Caps.png',
  Lanyards: '/Lanyards.png',
  Keychains: '/Keychain.png',
  Bags: '/Bags.png',
  Pins: '/Pins.png',
};

// Height of the bottom cart bar. Scales with the screen height (56px to 72px).
const CART_BAR_HEIGHT = 'clamp(56px, 9vh, 72px)';

const SUB_CATEGORIES_MAP = {
  Shirts: ['All', 'Polo Shirts', 'T-Shirts', 'Jersey', 'Uniform'],
  Bags: ['All', 'Tote Bag', 'Sling Bag', 'Backpack'],
  Caps: ['All'],
  Lanyards: ['All'],
  Keychains: ['All'],
  Pins: ['All'],
};

const resolveItemImage = (item) => {
  const fallback = CATEGORY_ICONS[item.category] || '/bsitmerch.png';
  const rawSrc = item.imageUrl || item.image;
  if (!rawSrc || typeof rawSrc !== 'string') return fallback;

  const trimmed = rawSrc.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('data:')) {
    const commaIndex = trimmed.indexOf(',');
    const payload = commaIndex !== -1 ? trimmed.slice(commaIndex + 1).trim() : '';
    if (!payload || payload.includes('...') || payload.length < 32) {
      return fallback;
    }
    return trimmed;
  }

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  return `/${trimmed}`;
};

const formatItemName = (name) => {
  if (!name || typeof name !== 'string') return '';
  const trimmed = name.trim().replace(/\s+/g, ' ');
  const firstSpace = trimmed.indexOf(' ');
  if (firstSpace === -1) return trimmed;
  return `${trimmed.slice(0, firstSpace)}\n${trimmed.slice(firstSpace + 1)}`;
};

export default function CatalogView({
  items = [],
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  currentUser,
  onOpenWallet,
  onOpenRewards,
  onLogout,
  onSelectItem,
  onShowCart,
  onOpenCart,
  cartCount = 0,
}) {
  const [hasSelectedCategory, setHasSelectedCategory] = useState(false);

  const isWelcomeBanner =
    !hasSelectedCategory || !selectedCategory || selectedCategory === 'Welcome';

  const filteredItems = items.filter((i) => {
    if (selectedCategory && i.category !== selectedCategory) return false;
    if (
      selectedSubCategory &&
      selectedSubCategory !== 'All' &&
      i.subCategory !== selectedSubCategory
    ) {
      return false;
    }
    return true;
  });

  const handleCategoryClick = (cat) => {
    setHasSelectedCategory(true);
    setSelectedCategory(cat);
    setSelectedSubCategory('All');
  };

  const handleResetToWelcome = () => {
    setHasSelectedCategory(false);
    setSelectedCategory('');
    setSelectedSubCategory('All');
  };

  const handleCartTrigger = () => {
    if (typeof onShowCart === 'function') onShowCart();
    else if (typeof onOpenCart === 'function') onOpenCart();
  };

  const walletBalance = getWalletAmount(currentUser);

  return (
    <>
      <div
        className="no-scrollbar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: CART_BAR_HEIGHT,
          display: 'flex',
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          fontFamily: "'Montserrat', sans-serif",
          boxSizing: 'border-box',
          margin: 0,
          padding: 0,
          zIndex: 40,
        }}
      >
        {/* Load Montserrat Google Font & Button Animations */}
        <style>
          {`
            @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800;900&display=swap');

            .no-scrollbar {
              scrollbar-width: none;
              -ms-overflow-style: none;
            }
            .no-scrollbar::-webkit-scrollbar {
              display: none;
            }

            .png-cat-btn {
              --cat-btn-ratio: 2.2 / 1;
              width: 78%;
              max-width: 180px;
              height: auto;
              aspect-ratio: var(--cat-btn-ratio);
              flex-shrink: 0;
              padding: 0;
              margin: 0 auto;
              border: none;
              border-radius: 20px;
              background: transparent;
              cursor: pointer;
              display: block;
              box-sizing: border-box;
              overflow: hidden;
              transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                          filter 0.18s ease,
                          box-shadow 0.18s ease;
            }
            .png-cat-btn img {
              width: 100%;
              height: 100%;
              object-fit: fill;
              display: block;
              pointer-events: none;
            }
            .png-cat-btn {
              isolation: isolate;
            }
            .png-cat-btn.is-active {
              background-color: #ff8585;
            }
            .png-cat-btn.is-active img {
              mix-blend-mode: multiply;
            }

            .png-cat-btn:hover {
              transform: translateY(-2px) scale(1.03);
              filter: drop-shadow(0 8px 14px rgba(158, 15, 15, 0.28));
            }
            .png-cat-btn:active {
              transform: scale(0.97);
              background-color: #ff8585;
            }
            .png-cat-btn:active img {
              mix-blend-mode: multiply;
            }

            .merch-card {
              transition: transform 0.2s ease, box-shadow 0.2s ease;
            }
            .merch-card:hover {
              transform: translateY(-4px);
              box-shadow: 0 10px 22px rgba(100, 9, 9, 0.12) !important;
            }

            .corner-pill-btn {
              transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
                          box-shadow 0.2s ease,
                          background-color 0.2s ease,
                          color 0.2s ease;
            }
            .corner-pill-btn:hover {
              transform: translateY(-2px) scale(1.03);
              background-color: #fff5f5 !important;
              box-shadow: 0 10px 22px rgba(0, 0, 0, 0.28) !important;
            }
            .corner-pill-btn:active {
              transform: scale(0.97);
            }

            .logout-pill-btn {
              transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
                          box-shadow 0.2s ease,
                          background-color 0.2s ease,
                          color 0.2s ease;
            }
            .logout-pill-btn:hover {
              transform: translateY(-2px) scale(1.03);
              background-color: #ffffff !important;
              color: #9e0f0f !important;
              box-shadow: 0 10px 22px rgba(0, 0, 0, 0.28) !important;
            }
            .logout-pill-btn:active {
              transform: scale(0.97);
            }
          `}
        </style>

        {/* --- UPPER-RIGHT CORNER WALLET, REWARDS & LOGOUT PILLS --- */}
        <div
          style={{
            position: 'fixed',
            top: '1.35rem',
            right: '1.75rem',
            zIndex: 75,
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
          }}
        >
          <WalletPill balance={walletBalance} onClick={onOpenWallet} />

          <button
            type="button"
            onClick={onOpenRewards}
            className="corner-pill-btn"
            style={{
              backgroundColor: '#ffffff',
              border: '2px solid #9e0f0f',
              color: '#9e0f0f',
              padding: '0.6rem 1.3rem',
              borderRadius: '9999px',
              cursor: 'pointer',
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 800,
              fontSize: '0.95rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 6px 16px rgba(0, 0, 0, 0.18)',
            }}
          >
            <span>🎁</span>
            <span>{currentUser?.rewardPoints ?? 0} pts.</span>
          </button>

          {typeof onLogout === 'function' && (
            <button
              type="button"
              onClick={onLogout}
              className="logout-pill-btn"
              style={{
                backgroundColor: '#9e0f0f',
                border: '2px solid #9e0f0f',
                color: '#ffffff',
                padding: '0.6rem 1.15rem',
                borderRadius: '9999px',
                cursor: 'pointer',
                fontFamily: "'Montserrat', sans-serif",
                fontWeight: 800,
                fontSize: '0.9rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 6px 16px rgba(0, 0, 0, 0.18)',
              }}
            >
              <span>Logout</span>
            </button>
          )}
        </div>

        {/* --- LEFT SIDEBAR (Full-Width PNG Category Buttons) --- */}
        <aside
          className="no-scrollbar"
          style={{
            width: '250px',
            minWidth: '225px',
            backgroundColor: '#ffffff',
            padding: '1.25rem 1.15rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-start',
            gap: '0.55rem',
            boxSizing: 'border-box',
            zIndex: 5,
            boxShadow: '4px 0 18px rgba(0, 0, 0, 0.07)',
            overflowY: 'auto',
          }}
        >
          {/* Top Centered BSIT Logo & Brand Name */}
          <div
            onClick={handleResetToWelcome}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginBottom: '0.25rem',
              cursor: 'pointer',
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            <img
              src="/bsitlogo.png"
              alt="BSIT Logo"
              style={{
                height: '66px',
                width: '66px',
                objectFit: 'contain',
                marginBottom: '0.35rem',
                backgroundColor: 'transparent',
              }}
            />
            <span
              style={{
                fontFamily: "'Montserrat', sans-serif",
                fontSize: '0.72rem',
                fontWeight: 900,
                color: '#111111',
                letterSpacing: '0.6px',
                textTransform: 'uppercase',
              }}
            >
              PARSERS MERCHANDISE
            </span>
          </div>

          {/* Category buttons */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {CATEGORIES.map((cat) => {
              const isActive = hasSelectedCategory && selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryClick(cat)}
                  aria-label={cat}
                  className={`png-cat-btn${isActive ? ' is-active' : ''}`}
                  style={{
                    transform: isActive ? 'scale(1.05)' : undefined,
                    filter: isActive
                      ? 'drop-shadow(0 6px 12px rgba(158, 15, 15, 0.4))'
                      : 'none',
                  }}
                >
                  <img src={CATEGORY_ICONS[cat]} alt={cat} />
                </button>
              );
            })}
          </div>
        </aside>

        {/* --- RIGHT CONTENT AREA --- */}
        <main
          className="no-scrollbar"
          style={{
            flex: 1,
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            overflowX: 'hidden',
            backgroundColor: '#ffffff',
            boxSizing: 'border-box',
          }}
        >
          {isWelcomeBanner ? (
            /* --- DEFAULT HERO VIEW --- */
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
                backgroundColor: '#ffffff',
              }}
            >
              {/* Top Layered Crimson Diagonal Curves */}
              <svg
                viewBox="0 0 1200 540"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '52%',
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              >
                <defs>
                  <linearGradient id="catTopLight" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#bd1818" />
                    <stop offset="100%" stopColor="#8a0b0b" />
                  </linearGradient>
                  <linearGradient id="catTopMid" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#9e0f0f" />
                    <stop offset="100%" stopColor="#690606" />
                  </linearGradient>
                  <linearGradient id="catTopDark" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#7a0808" />
                    <stop offset="100%" stopColor="#4f0303" />
                  </linearGradient>
                </defs>

                <path
                  d="M0,0 L1200,0 L1200,200 C920,320 480,445 0,535 Z"
                  fill="url(#catTopLight)"
                />
                <path
                  d="M0,0 L1200,0 L1200,110 C840,215 420,315 0,385 Z"
                  fill="url(#catTopMid)"
                />
                <path
                  d="M0,0 L1080,0 C720,95 360,165 0,215 Z"
                  fill="url(#catTopDark)"
                />
              </svg>

              {/* Bottom Layered Crimson Curves */}
              <svg
                viewBox="0 0 1200 440"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  width: '100%',
                  height: '40%',
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              >
                <defs>
                  <linearGradient id="catBotLight" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#bd1818" />
                    <stop offset="100%" stopColor="#850a0a" />
                  </linearGradient>
                  <linearGradient id="catBotMid" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#990d0d" />
                    <stop offset="100%" stopColor="#660606" />
                  </linearGradient>
                  <linearGradient id="catBotDark" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#520303" />
                    <stop offset="100%" stopColor="#7d0909" />
                  </linearGradient>
                </defs>

                <path
                  d="M0,250 C260,150 560,260 900,140 C1050,85 1140,35 1200,10 L1200,440 L0,440 Z"
                  fill="url(#catBotLight)"
                />
                <path
                  d="M0,315 C310,220 640,320 980,200 C1090,160 1155,120 1200,95 L1200,440 L0,440 Z"
                  fill="url(#catBotMid)"
                />
                <path
                  d="M0,380 C370,295 720,375 1060,265 C1135,240 1175,215 1200,195 L1200,440 L0,440 Z"
                  fill="url(#catBotDark)"
                />
              </svg>

              {/* Hero Heading */}
              <div
                style={{
                  position: 'relative',
                  zIndex: 3,
                  marginTop: '4.4rem',
                  marginLeft: '3.25rem',
                  transform: 'rotate(-5deg)',
                  transformOrigin: 'bottom left',
                  alignSelf: 'flex-start',
                }}
              >
                <p
                  style={{
                    fontFamily: "'Montserrat', sans-serif",
                    color: '#ffffff',
                    fontSize: 'clamp(0.95rem, 1.35vw, 1.2rem)',
                    fontWeight: 800,
                    margin: '0 0 0.2rem 0',
                    letterSpacing: '1.5px',
                    textTransform: 'uppercase',
                    textShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  WELCOME TO
                </p>
                <h1
                  style={{
                    fontFamily: "'Montserrat', sans-serif",
                    color: '#ffffff',
                    fontSize: 'clamp(2.1rem, 3.8vw, 3.45rem)',
                    fontWeight: 900,
                    lineHeight: 0.96,
                    margin: 0,
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    textShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  PARSERS
                </h1>
                <h2
                  style={{
                    fontFamily: "'Montserrat', sans-serif",
                    color: '#c91212',
                    fontSize: 'clamp(1.55rem, 2.8vw, 2.55rem)',
                    fontWeight: 900,
                    lineHeight: 1.05,
                    margin: '0.15rem 0 0 0',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    WebkitTextStroke: '1px #ffffff',
                    textShadow: '0 3px 10px rgba(255, 255, 255, 0.9)',
                  }}
                >
                  MERCHANDISE
                </h2>
              </div>

              {/* Center Merchandise Showcase Image */}
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 1.5rem 2rem',
                }}
              >
                <img
                  src="/bsitmerch.png"
                  alt="Parsers Merchandise Collection"
                  style={{
                    maxHeight: '62vh',
                    width: 'auto',
                    maxWidth: '90%',
                    objectFit: 'contain',
                    imageRendering: '-webkit-optimize-contrast',
                    filter: 'drop-shadow(0 16px 28px rgba(0, 0, 0, 0.32))',
                  }}
                />
              </div>
            </div>
          ) : (
            /* --- CATEGORY PRODUCT CATALOG VIEW --- */
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: '1.75rem 2.25rem 5.5rem',
                minHeight: '100%',
                backgroundColor: '#faf6f6',
                boxSizing: 'border-box',
              }}
            >
              {/* Category Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.25rem',
                  paddingRight: '21rem',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  flexShrink: 0,
                }}
              >
                <h2
                  style={{
                    fontFamily: "'Montserrat', sans-serif",
                    color: '#8f0b0b',
                    fontSize: '2rem',
                    fontWeight: 800,
                    margin: 0,
                  }}
                >
                  {selectedCategory}
                </h2>
              </div>

              {/* Sub-category Filter Pills */}
              <div
                style={{
                  display: 'flex',
                  gap: '0.65rem',
                  marginBottom: '1.75rem',
                  flexWrap: 'wrap',
                  flexShrink: 0,
                }}
              >
                {SUB_CATEGORIES_MAP[selectedCategory]?.map((sub) => {
                  const isSubActive = selectedSubCategory === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSelectedSubCategory(sub)}
                      style={{
                        padding: '0.55rem 1.35rem',
                        borderRadius: '9999px',
                        border: isSubActive ? 'none' : '1px solid #e5d5d5',
                        backgroundColor: isSubActive ? '#9e0f0f' : '#ffffff',
                        color: isSubActive ? '#ffffff' : '#333333',
                        cursor: 'pointer',
                        fontFamily: "'Montserrat', sans-serif",
                        fontSize: '0.9rem',
                        fontWeight: isSubActive ? 700 : 500,
                        boxShadow: isSubActive
                          ? '0 4px 10px rgba(158, 15, 15, 0.25)'
                          : 'none',
                      }}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>

              {/* Product Grid OR Centered Empty State */}
              {filteredItems.length > 0 ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gridAutoRows: 'minmax(225px, auto)',
                    gridAutoFlow: 'dense',
                    gap: '1.1rem',
                  }}
                >
                  {filteredItems.map((item) => {
                    const isFeatured = Boolean(item.featured);
                    const qtyValue = item.stock ?? item.quantity ?? item.qty ?? 0;
                    const fallbackSrc =
                      CATEGORY_ICONS[item.category] || '/bsitmerch.png';
                    const imgSrc = resolveItemImage(item);
                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectItem && onSelectItem(item)}
                        className="merch-card"
                        style={{
                          gridColumn: isFeatured ? 'span 2' : 'span 1',
                          gridRow: isFeatured ? 'span 2' : 'span 1',
                          display: 'flex',
                          flexDirection: 'column',
                          backgroundColor: '#ffffff',
                          borderRadius: '14px',
                          overflow: 'hidden',
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.06)',
                          position: 'relative',
                        }}
                      >
                        {item.badge && (
                          <span
                            style={{
                              position: 'absolute',
                              top: '10px',
                              left: '10px',
                              backgroundColor: '#9e0f0f',
                              color: '#ffffff',
                              fontSize: '0.7rem',
                              padding: '3px 12px 3px 8px',
                              fontWeight: 700,
                              zIndex: 2,
                              clipPath:
                                'polygon(0 0, 100% 0, 88% 50%, 100% 100%, 0 100%)',
                            }}
                          >
                            {item.badge}
                          </span>
                        )}

                        {/* Product photo */}
                        <div
                          style={{
                            flex: 1,
                            minHeight: isFeatured ? '260px' : '150px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0.6rem',
                            backgroundColor: '#ffffff',
                          }}
                        >
                          <img
                            src={imgSrc}
                            alt={item.name}
                            onError={(e) => {
                              const fallbackUrl = `${window.location.origin}${fallbackSrc}`;
                              if (e.currentTarget.src !== fallbackUrl) {
                                e.currentTarget.src = fallbackSrc;
                              }
                            }}
                            style={{
                              display: 'block',
                              maxWidth: '100%',
                              maxHeight: isFeatured ? '280px' : '145px',
                              width: 'auto',
                              height: 'auto',
                              objectFit: 'contain',
                            }}
                          />
                        </div>

                        {/* Red name on left + price & Qty stacked on right */}
                        <div
                          style={{
                            backgroundColor: '#a30000',
                            color: '#ffffff',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '0.5rem',
                            padding: isFeatured
                              ? '0.85rem 1.1rem'
                              : '0.45rem 0.7rem',
                            borderRadius: isFeatured ? '14px' : '0',
                            margin: isFeatured ? '0 0.4rem 0.4rem' : 0,
                            fontFamily: "'Montserrat', sans-serif",
                            flexShrink: 0,
                          }}
                        >
                          <span
                            style={{
                              fontWeight: isFeatured ? 700 : 600,
                              fontSize: isFeatured ? '1rem' : '0.68rem',
                              lineHeight: 1.2,
                              textAlign: 'left',
                              whiteSpace: 'pre-line',
                            }}
                          >
                            {formatItemName(item.name)}
                          </span>
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-end',
                              gap: '0.1rem',
                              flexShrink: 0,
                            }}
                          >
                            <span
                              style={{
                                fontWeight: isFeatured ? 700 : 600,
                                fontSize: isFeatured ? '1rem' : '0.68rem',
                                lineHeight: 1.15,
                              }}
                            >
                              ₱
                              {Number(item.price || 0).toLocaleString('en-PH', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                            <span
                              style={{
                                fontSize: isFeatured ? '0.8rem' : '0.55rem',
                                fontWeight: 400,
                                opacity: 0.9,
                                lineHeight: 1.1,
                              }}
                            >
                              Qty: {qtyValue}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    width: '100%',
                    padding: '2rem',
                    boxSizing: 'border-box',
                  }}
                >
                  <p
                    style={{
                      fontFamily: "'Montserrat', sans-serif",
                      color: '#7a6e6e',
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      margin: 0,
                    }}
                  >
                    No items found in this category.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* --- BOTTOM "SHOW CART" BAR (white, full width, pinned to the bottom) --- */}
      <button
        type="button"
        onClick={handleCartTrigger}
        aria-label="Show Cart"
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          height: CART_BAR_HEIGHT,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 'clamp(8px, 1.6vw, 12px)',
          padding: '0 clamp(0.75rem, 3vw, 1.5rem)',
          backgroundColor: '#ffffff',
          border: 'none',
          borderTop: '1px solid #ece3e3',
          boxShadow: '0 -4px 14px rgba(0, 0, 0, 0.08)',
          cursor: 'pointer',
          boxSizing: 'border-box',
          fontFamily: "'Montserrat', sans-serif",
          pointerEvents: onShowCart || onOpenCart ? 'auto' : 'none',
        }}
      >
        <img
          src="/Cart.png"
          alt=""
          style={{
            width: 'clamp(26px, 4.5vw, 36px)',
            height: 'clamp(26px, 4.5vw, 36px)',
            objectFit: 'contain',
            display: 'block',
          }}
        />
        <span
          style={{
            color: '#1a1a1a',
            fontSize: 'clamp(0.85rem, 2.4vw, 1rem)',
            fontWeight: 500,
            whiteSpace: 'nowrap',
          }}
        >
          Show Cart
        </span>
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          style={{
            width: 'clamp(12px, 2.4vw, 16px)',
            height: 'clamp(12px, 2.4vw, 16px)',
            flexShrink: 0,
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
    </>
  );
}