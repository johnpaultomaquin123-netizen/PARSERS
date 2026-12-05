import React, { useEffect, useState } from 'react';
import { getWalletAmount, WalletPill } from './WalletBalance';

const CATEGORY_ICONS = {
  Shirts: '/Shirts.png',
  Caps: '/Caps.png',
  Lanyards: '/Lanyards.png',
  Keychains: '/Keychain.png',
  Bags: '/Bags.png',
  Pins: '/Pins.png',
};

const CART_STORAGE_PREFIX = 'parsers_kiosk_cart_v1_';

const normalizeSchoolId = (val) => {
  if (val === null || val === undefined) return '';
  return String(val).trim().toLowerCase();
};

const getStudentCartKey = (userObj) => {
  const id = normalizeSchoolId(
    userObj?.schoolId ??
      userObj?.SchoolId ??
      userObj?.studentId ??
      userObj?.StudentId ??
      ''
  );
  return id ? `${CART_STORAGE_PREFIX}${id}` : null;
};

const resolveItemImage = (item) => {
  const fallback = CATEGORY_ICONS[item?.category] || '/bsitmerch.png';
  const rawSrc = item?.imageUrl || item?.image;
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

const readStoredCart = (storageKey) => {
  if (!storageKey) return [];
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStoredCart = (storageKey, cartItems) => {
  if (!storageKey) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.isArray(cartItems) ? cartItems : []));
  } catch {
    // ignore storage quota errors
  }
};

const getVoucherKey = (v) =>
  v?.id ?? v?.voucherId ?? v?.code ?? v?.title ?? v?.name ?? null;

const normalizeVouchers = (vouchers = [], appliedVoucher = null) => {
  const list = Array.isArray(vouchers) ? vouchers : [];
  const merged = [...list];

  if (
    appliedVoucher &&
    !merged.some((v) => String(getVoucherKey(v)) === String(getVoucherKey(appliedVoucher)))
  ) {
    merged.unshift(appliedVoucher);
  }

  return merged.map((v, idx) => {
    const key = getVoucherKey(v) ?? `voucher-${idx}`;
    return {
      ...v,
      _key: String(key),
      id: key,
      title: v.title || v.name || v.label || 'Merchandise Voucher',
      subtitle:
        v.subtitle ||
        v.description ||
        [
          v.validity ||
            v.validFor ||
            v.expiryText ||
            (v.validDays ? `Valid ${v.validDays} days` : ''),
          v.minOrder != null || v.minSpend != null
            ? `Min. Order: ₱${Number(v.minOrder ?? v.minSpend ?? 0).toLocaleString('en-PH', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`
            : '',
        ]
          .filter(Boolean)
          .join(' · '),
      discountAmount: Number(v.discountAmount ?? v.discount ?? v.amount ?? 0) || 0,
      minOrderAmount: Number(v.minOrder ?? v.minSpend ?? 0) || 0,
    };
  });
};

export default function CartView({
  cart = [],
  currentUser = null,
  walletBalance,
  onOpenWallet,
  vouchers = [],
  availableVouchers = [],
  rewardsVouchers = [],
  appliedDiscount = 0,
  appliedVoucher = null,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onSelectVoucher,
  onApplyVoucher,
  onOpenDiscount,
  onOpenRewards,
  onStartOver,
  onCancelOrder,
  onCheckout,
}) {
  const storageKey = getStudentCartKey(currentUser);

  const [items, setItems] = useState(() => {
    if (Array.isArray(cart)) return cart;
    return readStoredCart(storageKey);
  });

  const [selectedIds, setSelectedIds] = useState(() =>
    (Array.isArray(cart) ? cart : readStoredCart(storageKey)).map((item) => item.id)
  );

  const [paymentMethod, setPaymentMethod] = useState('wallet'); // 'wallet' | 'cash'
  const [stockNotices, setStockNotices] = useState({});
  const [checkoutError, setCheckoutError] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isDiscountExpanded, setIsDiscountExpanded] = useState(false);

  const rawVoucherSource =
    vouchers.length > 0
      ? vouchers
      : availableVouchers.length > 0
      ? availableVouchers
      : rewardsVouchers;

  const voucherList = normalizeVouchers(rawVoucherSource, appliedVoucher);

  const [selectedVoucherKey, setSelectedVoucherKey] = useState(() => {
    const initialKey = getVoucherKey(appliedVoucher);
    return initialKey != null ? String(initialKey) : null;
  });

  useEffect(() => {
    const nextKey = getVoucherKey(appliedVoucher);
    setSelectedVoucherKey(nextKey != null ? String(nextKey) : null);
  }, [appliedVoucher]);

  useEffect(() => {
    const nextItems = Array.isArray(cart) ? cart : readStoredCart(storageKey);
    setItems(nextItems);
    setSelectedIds(nextItems.map((item) => item.id));
    setStockNotices({});
    setCheckoutError('');
    if (storageKey) {
      writeStoredCart(storageKey, nextItems);
    }
  }, [storageKey, cart]);

  const persistLocalCart = (nextItems) => {
    setItems(nextItems);
    if (storageKey) {
      writeStoredCart(storageKey, nextItems);
    }
  };

  const setItemNotice = (itemId, message) => {
    setStockNotices((prev) => ({ ...prev, [itemId]: message }));
  };

  const toggleSelectItem = (id) => {
    setCheckoutError('');
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleRemoveSingleItem = (itemId) => {
    const remaining = items.filter((entry) => entry.id !== itemId);
    persistLocalCart(remaining);
    setSelectedIds((prev) => prev.filter((id) => id !== itemId));
    setStockNotices((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });

    if (typeof onRemoveItem === 'function') {
      onRemoveItem(itemId);
    }
  };

  const selectedItems = items.filter((item) => selectedIds.includes(item.id));

  const subtotal = selectedItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  const selectedVoucher =
    voucherList.find((v) => v._key === selectedVoucherKey) || null;

  const isVoucherEligible =
    selectedVoucher != null &&
    selectedItems.length > 0 &&
    subtotal >= (selectedVoucher.minOrderAmount || 0);

  const voucherDiscount = isVoucherEligible
    ? Number(selectedVoucher.discountAmount || 0)
    : 0;

  const fallbackDiscount =
    !selectedVoucher && selectedItems.length > 0
      ? Number(appliedDiscount || 0)
      : 0;

  const productDiscount =
    selectedItems.length > 0
      ? Math.min(subtotal, voucherDiscount + fallbackDiscount)
      : 0;

  const finalTotal =
    selectedItems.length > 0 ? Math.max(0, subtotal - productDiscount) : 0;

  const resolvedWalletBalance = getWalletAmount(currentUser, walletBalance);

  const hasInsufficientBalance =
    paymentMethod === 'wallet' &&
    selectedItems.length > 0 &&
    resolvedWalletBalance < finalTotal;

  const handleStepQuantity = (item, delta) => {
    const currentQty = Math.max(1, Number(item.quantity || 1));
    const maxStock = Number(item.stock ?? item.quantity ?? item.qty ?? Infinity);

    if (delta > 0) {
      if (maxStock > 0 && currentQty >= maxStock) {
        setItemNotice(item.id, `Max stock reached (${maxStock})`);
        return;
      }
      setItemNotice(item.id, '');
      const nextQty = currentQty + 1;

      const updated = items.map((entry) =>
        entry.id === item.id ? { ...entry, quantity: nextQty } : entry
      );
      persistLocalCart(updated);

      if (typeof onUpdateQuantity === 'function') {
        onUpdateQuantity(item.id, nextQty);
      }
      return;
    }

    setItemNotice(item.id, '');
    const nextQty = Math.max(1, currentQty - 1);
    if (nextQty === currentQty) return;

    const updated = items.map((entry) =>
      entry.id === item.id ? { ...entry, quantity: nextQty } : entry
    );
    persistLocalCart(updated);

    if (typeof onUpdateQuantity === 'function') {
      onUpdateQuantity(item.id, nextQty);
    }
  };

  const handleToggleVoucher = (voucher) => {
    const isAlreadySelected = selectedVoucherKey === voucher._key;
    const nextKey = isAlreadySelected ? null : voucher._key;
    const nextVoucher = isAlreadySelected ? null : voucher;

    setSelectedVoucherKey(nextKey);

    if (typeof onSelectVoucher === 'function') {
      onSelectVoucher(nextVoucher);
    } else if (typeof onApplyVoucher === 'function') {
      onApplyVoucher(nextVoucher);
    } else if (typeof onOpenDiscount === 'function') {
      onOpenDiscount(nextVoucher);
    }
  };

  const handleConfirmCancelOrder = () => {
    setShowCancelConfirm(false);
    setSelectedVoucherKey(null);
    if (typeof onSelectVoucher === 'function') {
      onSelectVoucher(null);
    }
    persistLocalCart([]);
    setSelectedIds([]);
    setStockNotices({});

    if (typeof onClearCart === 'function') {
      onClearCart();
    }
    if (typeof onStartOver === 'function') {
      onStartOver();
    } else if (typeof onCancelOrder === 'function') {
      onCancelOrder();
    }
  };

  const handleCheckoutClick = async () => {
    if (selectedItems.length === 0 || isCheckingOut) return;

    if (hasInsufficientBalance) {
      setCheckoutError('Insufficient wallet balance for this order.');
      return;
    }

    setIsCheckingOut(true);
    setCheckoutError('');

    const voucherToConsume = isVoucherEligible ? selectedVoucher : null;

    try {
      if (typeof onCheckout === 'function') {
        await onCheckout(
          selectedItems,
          finalTotal,
          voucherToConsume,
          productDiscount,
          paymentMethod
        );
      }

      setSelectedVoucherKey(null);
      const checkedOutIdSet = new Set(selectedIds.map(String));
      const remainingItems = items.filter((item) => !checkedOutIdSet.has(String(item.id)));
      persistLocalCart(remainingItems);
      setSelectedIds(remainingItems.map((item) => item.id));
    } catch (err) {
      setCheckoutError(
        err?.response?.data?.message ||
          err?.message ||
          'Checkout failed. Please check stock and wallet balance.'
      );
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <>
      <style>{`
        .no-scrollbar {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div
        className="no-scrollbar"
        style={{
          minHeight: '100%',
          height: '100%',
          padding: '1.75rem 1.5rem 3rem',
          backgroundColor: '#f7ecec',
          overflowY: 'auto',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          fontFamily: "'Montserrat', sans-serif",
          position: 'relative',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '640px',
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1.4rem',
            }}
          >
            <div />

            <h2
              style={{
                color: '#5b0909',
                margin: 0,
                fontSize: '1.5rem',
                fontWeight: 900,
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
                textAlign: 'center',
              }}
            >
              MY CART
            </h2>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <WalletPill
                balance={resolvedWalletBalance}
                onClick={onOpenWallet}
                compact
              />
            </div>
          </div>

          {items.length === 0 ? (
            <div
              style={{
                flex: 1,
                backgroundColor: '#ffffff',
                borderRadius: '18px',
                padding: '3rem 1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 20px rgba(70, 10, 10, 0.08)',
              }}
            >
              <p
                style={{
                  textAlign: 'center',
                  color: '#666666',
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  margin: 0,
                }}
              >
                Your cart is empty.
              </p>
            </div>
          ) : (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '18px',
                padding: '1.35rem 1.35rem 1.6rem',
                boxShadow: '0 8px 22px rgba(70, 10, 10, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {items.map((item) => {
                    const isChecked = selectedIds.includes(item.id);
                    const imgSrc = resolveItemImage(item);
                    const fallbackSrc = CATEGORY_ICONS[item.category] || '/bsitmerch.png';
                    const currentQty = Math.max(1, Number(item.quantity || 1));
                    const maxStock = Number(
                      item.stock ?? item.quantity ?? item.qty ?? Infinity
                    );
                    const isAtMax = maxStock > 0 && currentQty >= maxStock;
                    const notice = stockNotices[item.id] || '';

                    return (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.35rem',
                          backgroundColor: '#ffffff',
                          borderRadius: '14px',
                          padding: '0.8rem 1rem',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                          border: '1px solid #f2eaea',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.85rem',
                          }}
                        >
                          <input
                            type="radio"
                            checked={isChecked}
                            onChange={() => {}}
                            onClick={() => toggleSelectItem(item.id)}
                            aria-label={`Select ${item.name}`}
                            style={{
                              width: '18px',
                              height: '18px',
                              accentColor: '#222222',
                              cursor: 'pointer',
                              flexShrink: 0,
                              margin: 0,
                            }}
                          />

                          <div
                            style={{
                              width: '104px',
                              height: '74px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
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
                                maxWidth: '100%',
                                maxHeight: '100%',
                                objectFit: 'contain',
                                display: 'block',
                              }}
                            />
                          </div>

                          <div
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'flex-start',
                              alignItems: 'flex-start',
                              textAlign: 'left',
                              gap: '0.45rem',
                            }}
                          >
                            <div
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                fontSize: '0.88rem',
                                fontWeight: 500,
                                color: '#1f1f1f',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {item.name}
                            </div>

                            <div
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                fontSize: '0.88rem',
                                fontWeight: 500,
                                color: '#111111',
                              }}
                            >
                              ₱
                              {Number(item.price || 0).toLocaleString('en-PH', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '0.45rem',
                              flexShrink: 0,
                            }}
                          >
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.55rem',
                                padding: '0.1rem 0.65rem',
                                borderRadius: '7px',
                                backgroundColor: '#ffffff',
                                boxShadow: '0 2px 7px rgba(0, 0, 0, 0.12)',
                                border: '1px solid #f0ecec',
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => handleStepQuantity(item, -1)}
                                aria-label="Decrease quantity"
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: currentQty <= 1 ? '#bbbbbb' : '#444444',
                                  fontSize: '0.88rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  padding: '0 2px',
                                  lineHeight: 1.1,
                                }}
                              >
                                -
                              </button>
                              <span
                                style={{
                                  fontSize: '0.82rem',
                                  fontWeight: 600,
                                  color: '#111111',
                                  minWidth: '16px',
                                  textAlign: 'center',
                                  lineHeight: 1.1,
                                }}
                              >
                                {currentQty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStepQuantity(item, 1)}
                                aria-label="Increase quantity"
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: isAtMax ? '#bbbbbb' : '#444444',
                                  fontSize: '0.88rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  padding: '0 2px',
                                  lineHeight: 1.1,
                                }}
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveSingleItem(item.id)}
                              style={{
                                minWidth: '88px',
                                backgroundColor: '#ffffff',
                                border: '1px solid #b91c1c',
                                color: '#b91c1c',
                                borderRadius: '6px',
                                padding: '0.24rem 0.75rem',
                                fontSize: '0.78rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                fontFamily: "'Montserrat', sans-serif",
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {notice && (
                          <div
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              color: '#a91b1b',
                              textAlign: 'right',
                              paddingRight: '0.25rem',
                            }}
                          >
                            {notice}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Merchandise Discount Accordion */}
                <div
                  style={{
                    width: '100%',
                    marginTop: '1.1rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #f2eaea',
                    borderRadius: isDiscountExpanded ? '16px' : '12px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                    overflow: 'hidden',
                    boxSizing: 'border-box',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setIsDiscountExpanded((prev) => !prev)}
                    aria-expanded={isDiscountExpanded}
                    style={{
                      width: '100%',
                      padding: '0.85rem 1.15rem',
                      backgroundColor: '#ffffff',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      fontFamily: "'Montserrat', sans-serif",
                    }}
                  >
                    <span style={{ fontSize: '0.88rem', fontWeight: 500, color: '#222222' }}>
                      Merchandise discount
                    </span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#111111' }}>
                      {isDiscountExpanded ? '⌃' : '⌄'}
                    </span>
                  </button>

                  {isDiscountExpanded && (
                    <div
                      style={{
                        padding: '0 1rem 1.05rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.7rem',
                      }}
                    >
                      {voucherList.length === 0 ? (
                        <div
                          style={{
                            padding: '0.85rem 1rem',
                            borderRadius: '12px',
                            backgroundColor: '#fdf6f6',
                            fontSize: '0.82rem',
                            color: '#666666',
                            textAlign: 'center',
                          }}
                        >
                          No unused vouchers available from Rewards.
                          {typeof onOpenRewards === 'function' && (
                            <button
                              type="button"
                              onClick={onOpenRewards}
                              style={{
                                marginLeft: '0.5rem',
                                background: 'none',
                                border: 'none',
                                color: '#a91b1b',
                                fontWeight: 700,
                                cursor: 'pointer',
                                textDecoration: 'underline',
                                fontFamily: "'Montserrat', sans-serif",
                                fontSize: '0.82rem',
                              }}
                            >
                              Go to Rewards
                            </button>
                          )}
                        </div>
                      ) : (
                        voucherList.map((voucher) => {
                          const isVoucherChecked = selectedVoucherKey === voucher._key;
                          const meetsMinOrder =
                            subtotal >= (voucher.minOrderAmount || 0);

                          return (
                            <button
                              key={voucher._key}
                              type="button"
                              onClick={() => handleToggleVoucher(voucher)}
                              aria-pressed={isVoucherChecked}
                              style={{
                                width: '100%',
                                backgroundColor: '#f8ecec',
                                border: isVoucherChecked
                                  ? '1.5px solid #222222'
                                  : '1px solid transparent',
                                borderRadius: '14px',
                                padding: '0.85rem 1.2rem',
                                boxShadow: '0 3px 8px rgba(0, 0, 0, 0.1)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '1rem',
                                cursor: 'pointer',
                                opacity: meetsMinOrder ? 1 : 0.65,
                                fontFamily: "'Montserrat', sans-serif",
                                boxSizing: 'border-box',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'flex-start',
                                  textAlign: 'left',
                                  gap: '0.15rem',
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: '0.9rem',
                                    fontWeight: 500,
                                    color: '#1a1a1a',
                                  }}
                                >
                                  {voucher.title}
                                </span>
                                {voucher.subtitle && (
                                  <span
                                    style={{
                                      fontSize: '0.75rem',
                                      fontWeight: 400,
                                      color: '#3a3a3a',
                                    }}
                                  >
                                    {voucher.subtitle}
                                  </span>
                                )}
                                {!meetsMinOrder && voucher.minOrderAmount > 0 && (
                                  <span
                                    style={{
                                      fontSize: '0.72rem',
                                      fontWeight: 600,
                                      color: '#a91b1b',
                                    }}
                                  >
                                    Requires min. order of ₱
                                    {voucher.minOrderAmount.toLocaleString('en-PH', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </span>
                                )}
                              </div>

                              <span
                                aria-hidden="true"
                                style={{
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  border: isVoucherChecked
                                    ? '6px solid #222222'
                                    : '1.5px solid #555555',
                                  backgroundColor: '#ffffff',
                                  flexShrink: 0,
                                  boxSizing: 'border-box',
                                }}
                              />
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Payment Method Selector: Wallet vs Cash */}
                <div
                  style={{
                    width: '100%',
                    marginTop: '1rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #f2eaea',
                    borderRadius: '12px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                    padding: '0.85rem 1.1rem',
                    boxSizing: 'border-box',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: '#222222',
                      marginBottom: '0.6rem',
                    }}
                  >
                    Payment Method
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.65rem',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('wallet');
                        setCheckoutError('');
                      }}
                      aria-pressed={paymentMethod === 'wallet'}
                      style={{
                        padding: '0.65rem 0.85rem',
                        borderRadius: '10px',
                        border:
                          paymentMethod === 'wallet'
                            ? '1.5px solid #9e0f0f'
                            : '1px solid #e2d4d4',
                        backgroundColor:
                          paymentMethod === 'wallet' ? '#fdf1f1' : '#ffffff',
                        color: paymentMethod === 'wallet' ? '#7a0909' : '#222222',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: "'Montserrat', sans-serif",
                        textAlign: 'center',
                      }}
                    >
                      Wallet
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('cash');
                        setCheckoutError('');
                      }}
                      aria-pressed={paymentMethod === 'cash'}
                      style={{
                        padding: '0.65rem 0.85rem',
                        borderRadius: '10px',
                        border:
                          paymentMethod === 'cash'
                            ? '1.5px solid #9e0f0f'
                            : '1px solid #e2d4d4',
                        backgroundColor:
                          paymentMethod === 'cash' ? '#fdf1f1' : '#ffffff',
                        color: paymentMethod === 'cash' ? '#7a0909' : '#222222',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: "'Montserrat', sans-serif",
                        textAlign: 'center',
                      }}
                    >
                      Cash
                    </button>
                  </div>
                </div>

                {/* Order Summary */}
                <div style={{ marginTop: '1.35rem', padding: '0 0.25rem' }}>
                  <div
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      color: '#111111',
                      marginBottom: '0.65rem',
                      textAlign: 'center',
                    }}
                  >
                    Order Summary
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.85rem',
                      color: '#222222',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <span>Product subtotal</span>
                    <span style={{ fontWeight: 600 }}>
                      ₱
                      {subtotal.toLocaleString('en-PH', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.85rem',
                      color: '#222222',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <span>Merchandise discount</span>
                    <span style={{ fontWeight: 600 }}>
                      -₱
                      {productDiscount.toLocaleString('en-PH', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.85rem',
                      color: '#222222',
                      marginBottom: '0.65rem',
                    }}
                  >
                    <span>Payment method</span>
                    <span style={{ fontWeight: 600 }}>
                      {paymentMethod === 'cash' ? 'Cash' : 'Wallet'}
                    </span>
                  </div>

                  <div
                    style={{
                      height: '1px',
                      backgroundColor: '#cccccc',
                      margin: '0.55rem 0 0.75rem',
                    }}
                  />

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      color: '#111111',
                    }}
                  >
                    <span>Total</span>
                    <span>
                      ₱
                      {finalTotal.toLocaleString('en-PH', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>

                  {hasInsufficientBalance && (
                    <div
                      style={{
                        marginTop: '0.6rem',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#a91b1b',
                        textAlign: 'right',
                      }}
                    >
                      Insufficient wallet balance (₱
                      {resolvedWalletBalance.toLocaleString('en-PH', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                      ).
                    </div>
                  )}

                  {checkoutError && (
                    <div
                      style={{
                        marginTop: '0.6rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#a91b1b',
                        textAlign: 'right',
                      }}
                    >
                      {checkoutError}
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '0.85rem',
                  marginTop: '1.6rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(true)}
                  style={{
                    padding: '0.65rem 1.45rem',
                    backgroundColor: '#ffffff',
                    color: '#b91c1c',
                    border: '1.5px solid #b91c1c',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    fontFamily: "'Montserrat', sans-serif",
                  }}
                >
                  Cancel Order
                </button>

                <button
                  type="button"
                  disabled={selectedItems.length === 0 || isCheckingOut}
                  onClick={handleCheckoutClick}
                  style={{
                    padding: '0.65rem 1.7rem',
                    backgroundColor:
                      selectedItems.length === 0 || isCheckingOut ? '#d89a9a' : '#9e0f0f',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor:
                      selectedItems.length === 0 || isCheckingOut ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 10px rgba(158, 15, 15, 0.25)',
                    fontFamily: "'Montserrat', sans-serif",
                  }}
                >
                  {isCheckingOut ? 'Processing...' : 'Checkout'}
                </button>
              </div>
            </div>
          )}
        </div>

        {showCancelConfirm && (
          <div
            onClick={() => setShowCancelConfirm(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10050,
              backgroundColor: 'rgba(0, 0, 0, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '380px',
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                padding: '1.5rem',
                boxShadow: '0 16px 36px rgba(0, 0, 0, 0.25)',
                textAlign: 'center',
                fontFamily: "'Montserrat', sans-serif",
              }}
            >
              <h3
                style={{
                  margin: '0 0 0.6rem',
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  color: '#5b0909',
                }}
              >
                Cancel Order?
              </h3>
              <p
                style={{
                  margin: '0 0 1.25rem',
                  fontSize: '0.85rem',
                  color: '#555555',
                  lineHeight: 1.45,
                }}
              >
                This will clear your cart and return you to the catalog.
              </p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '0.75rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(false)}
                  style={{
                    padding: '0.55rem 1.2rem',
                    borderRadius: '8px',
                    border: '1px solid #cccccc',
                    backgroundColor: '#ffffff',
                    color: '#333333',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: "'Montserrat', sans-serif",
                  }}
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancelOrder}
                  style={{
                    padding: '0.55rem 1.2rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#9e0f0f',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: "'Montserrat', sans-serif",
                  }}
                >
                  Yes, Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}