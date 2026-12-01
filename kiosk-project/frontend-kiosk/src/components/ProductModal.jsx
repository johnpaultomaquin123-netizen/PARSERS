import React, { useEffect, useState } from 'react';

const CATEGORY_ICONS = {
  Shirts: '/Shirts.png',
  Caps: '/Caps.png',
  Lanyards: '/Lanyards.png',
  Keychains: '/Keychain.png',
  Bags: '/Bags.png',
  Pins: '/Pins.png',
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

export default function ProductModal({ item, onClose, onAddToCart, onGoToCart }) {
  const [quantity, setQuantity] = useState(1);
  const [step, setStep] = useState('select'); // 'select' | 'confirm' | 'success'
  const [addedQuantity, setAddedQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
    setStep('select');
    setAddedQuantity(1);
  }, [item?.id]);

  if (!item) return null;

  const maxStock = Number(item.stock ?? item.quantity ?? item.qty ?? 0);
  const imgSrc = resolveItemImage(item);
  const fallbackSrc = CATEGORY_ICONS[item.category] || '/bsitmerch.png';
  const unitPrice = Number(item.price || 0);
  const lineTotal = unitPrice * quantity;

  const handleIncrement = () => {
    if (maxStock > 0 && quantity < maxStock) {
      setQuantity(quantity + 1);
    }
  };

  const handleRequestAddToCart = () => {
    setStep('confirm');
  };

  const handleConfirmAdd = async () => {
    setAddedQuantity(quantity);
    if (typeof onAddToCart === 'function') {
      await onAddToCart(item, quantity);
    }
    setStep('success');
  };

  const handleSelectMore = () => {
    setQuantity(1);
    setStep('select');
    if (typeof onClose === 'function') {
      onClose();
    }
  };

  const handleGoToCart = () => {
    if (typeof onGoToCart === 'function') {
      onGoToCart();
    } else if (typeof onClose === 'function') {
      onClose();
    }
  };

  return (
    <div
      onClick={step === 'select' ? onClose : undefined}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        fontFamily: "'Montserrat', sans-serif",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#fff',
          padding: '2.25rem 2rem',
          borderRadius: '16px',
          width: '380px',
          maxWidth: '92vw',
          textAlign: 'center',
          position: 'relative',
          boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
        }}
      >
        {step === 'select' && (
          <>
            <div
              style={{
                height: '160px',
                background: '#f5f5f5',
                borderRadius: '12px',
                marginBottom: '1.2rem',
                padding: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxSizing: 'border-box',
              }}
            >
              <img
                src={imgSrc}
                alt={item.name}
                onError={(e) => {
                  const fallbackUrl = `${window.location.origin}${fallbackSrc}`;
                  if (e.currentTarget.src !== fallbackUrl) {
                    e.currentTarget.src = fallbackUrl;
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

            <h3
              style={{
                fontSize: '1.3rem',
                fontWeight: 'bold',
                color: '#222',
                margin: '0 0 8px 0',
              }}
            >
              {item.name}
            </h3>
            <p
              style={{
                color: '#a91b1b',
                fontWeight: 'bold',
                fontSize: '1.3rem',
                margin: '0 0 1.5rem 0',
              }}
            >
              ₱{unitPrice.toFixed(2)}
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '1.5rem',
                marginBottom: '1.8rem',
              }}
            >
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid #ccc',
                  background: '#fff',
                  cursor: 'pointer',
                  fontSize: '1.2rem',
                  fontWeight: 'bold',
                  color: '#333',
                }}
              >
                -
              </button>
              <span
                style={{
                  fontSize: '1.4rem',
                  fontWeight: 'bold',
                  minWidth: '30px',
                }}
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={handleIncrement}
                disabled={maxStock <= 0 || quantity >= maxStock}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid #ccc',
                  background: '#fff',
                  cursor: maxStock <= 0 || quantity >= maxStock ? 'not-allowed' : 'pointer',
                  opacity: maxStock <= 0 || quantity >= maxStock ? 0.5 : 1,
                  fontSize: '1.2rem',
                  fontWeight: 'bold',
                  color: '#333',
                }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleRequestAddToCart}
              style={{
                width: '100%',
                backgroundColor: '#a91b1b',
                color: '#fff',
                padding: '1rem',
                border: 'none',
                borderRadius: '10px',
                fontWeight: 'bold',
                fontSize: '1.1rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(169,27,27,0.3)',
              }}
            >
              🛒 Add to cart
            </button>
          </>
        )}

        {step === 'confirm' && (
          <div style={{ padding: '0.75rem 0.25rem' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                backgroundColor: '#fff5eb',
                color: '#9a4e00',
                fontSize: '1.5rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
              }}
            >
              ?
            </div>

            <h3
              style={{
                margin: '0 0 0.5rem',
                fontSize: '1.2rem',
                fontWeight: 800,
                color: '#222',
              }}
            >
              Confirm Add to Cart
            </h3>

            <p
              style={{
                margin: '0 0 1.5rem',
                fontSize: '0.92rem',
                color: '#555',
                lineHeight: 1.5,
              }}
            >
              Add <strong>{quantity}×</strong> <strong>{item.name}</strong> to your cart for{' '}
              <strong style={{ color: '#a91b1b' }}>₱{lineTotal.toFixed(2)}</strong>?
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setStep('select')}
                style={{
                  flex: 1,
                  padding: '0.85rem',
                  borderRadius: '10px',
                  border: '1px solid #d9caca',
                  backgroundColor: '#fff',
                  color: '#444',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAdd}
                style={{
                  flex: 1,
                  padding: '0.85rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#a91b1b',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(169,27,27,0.25)',
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div style={{ padding: '0.75rem 0.25rem' }}>
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                backgroundColor: '#eafaf1',
                color: '#1e6b3b',
                fontSize: '1.5rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
              }}
            >
              ✓
            </div>

            <h3
              style={{
                margin: '0 0 0.5rem',
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#222',
              }}
            >
              Added to Cart!
            </h3>

            <p
              style={{
                margin: '0 0 1.6rem',
                fontSize: '0.92rem',
                color: '#555',
                lineHeight: 1.5,
              }}
            >
              <strong>{addedQuantity}×</strong> <strong>{item.name}</strong> has been added to your cart.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={handleGoToCart}
                style={{
                  width: '100%',
                  padding: '0.9rem 1rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#a91b1b',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(169,27,27,0.25)',
                }}
              >
                Go to Cart for Checkout
              </button>

              <button
                type="button"
                onClick={handleSelectMore}
                style={{
                  width: '100%',
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  border: '1.5px solid #a91b1b',
                  backgroundColor: '#fff',
                  color: '#a91b1b',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                }}
              >
                Select More
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}