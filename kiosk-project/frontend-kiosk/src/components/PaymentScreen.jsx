import React, { useState } from 'react';
import { getWalletAmount, WalletPill } from './WalletBalance';

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function PaymentScreen({
  pendingOrder = null,
  currentUser = null,
  walletBalance,
  onOpenWallet,
  onBackToCart,
  onConfirmPayment,
}) {
  const initialMethod =
    pendingOrder?.paymentMethod === 'cash' ? 'cash' : 'wallet';

  const [paymentMethod, setPaymentMethod] = useState(initialMethod);
  const [cashTendered, setCashTendered] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const items = Array.isArray(pendingOrder?.items) ? pendingOrder.items : [];
  const subtotal = Number(pendingOrder?.subtotal ?? 0);
  const discount = Number(pendingOrder?.discount ?? 0);
  const total = Math.max(0, Number(pendingOrder?.total ?? subtotal - discount));
  const voucher = pendingOrder?.voucher || null;

  const resolvedWalletBalance = getWalletAmount(currentUser, walletBalance);
  const hasInsufficientWallet =
    paymentMethod === 'wallet' && resolvedWalletBalance < total;

  const tenderedNum = parseFloat(cashTendered);
  const hasValidCashTendered =
    paymentMethod === 'cash' &&
    !Number.isNaN(tenderedNum) &&
    tenderedNum >= total;
  const cashChange = hasValidCashTendered ? tenderedNum - total : 0;

  if (!pendingOrder || items.length === 0) {
    return (
      <div
        style={{
          height: '100%',
          padding: '2rem 1.5rem',
          backgroundColor: '#f7ecec',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontFamily: "'Montserrat', sans-serif",
        }}
      >
        <p style={{ color: '#5b0909', fontWeight: 700, marginBottom: '1rem' }}>
          No pending order found for payment.
        </p>
        <button
          type="button"
          onClick={onBackToCart}
          style={{
            padding: '0.65rem 1.4rem',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: '#9e0f0f',
            color: '#ffffff',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: "'Montserrat', sans-serif",
          }}
        >
          Back to Cart
        </button>
      </div>
    );
  }

  const handlePayNow = async () => {
    if (submitting) return;
    setErrorMsg('');

    if (paymentMethod === 'wallet' && hasInsufficientWallet) {
      setErrorMsg(
        `Insufficient wallet balance (${formatPeso(resolvedWalletBalance)} available). Switch to Cash or top up your wallet.`
      );
      return;
    }

    if (
      paymentMethod === 'cash' &&
      cashTendered.trim() !== '' &&
      !hasValidCashTendered
    ) {
      setErrorMsg('Cash tendered must be at least equal to the total amount.');
      return;
    }

    setSubmitting(true);
    try {
      if (typeof onConfirmPayment === 'function') {
        await onConfirmPayment({
          ...pendingOrder,
          paymentMethod,
          cashTendered:
            paymentMethod === 'cash' && !Number.isNaN(tenderedNum)
              ? tenderedNum
              : total,
          cashChange: paymentMethod === 'cash' ? cashChange : 0,
        });
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Payment failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-scrollbar"
      style={{
        height: '100%',
        padding: '1.75rem 1.5rem 2.5rem',
        backgroundColor: '#f7ecec',
        overflowY: 'auto',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        fontFamily: "'Montserrat', sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '640px',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <div />
          <h2
            style={{
              margin: 0,
              color: '#5b0909',
              fontSize: '1.45rem',
              fontWeight: 900,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              textAlign: 'center',
            }}
          >
            PAYMENT
          </h2>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <WalletPill
              balance={resolvedWalletBalance}
              onClick={onOpenWallet}
              compact
            />
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            padding: '1.35rem',
            boxShadow: '0 8px 22px rgba(70, 10, 10, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
          }}
        >
          {/* Payment Method Switcher */}
          <div>
            <div
              style={{
                fontSize: '0.86rem',
                fontWeight: 700,
                color: '#222222',
                marginBottom: '0.6rem',
              }}
            >
              Select Payment Option
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('wallet');
                  setErrorMsg('');
                }}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  border:
                    paymentMethod === 'wallet'
                      ? '2px solid #9e0f0f'
                      : '1px solid #e2d4d4',
                  backgroundColor:
                    paymentMethod === 'wallet' ? '#fdf1f1' : '#ffffff',
                  color: paymentMethod === 'wallet' ? '#7a0909' : '#222222',
                  fontFamily: "'Montserrat', sans-serif",
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                }}
              >
                <span style={{ fontSize: '0.88rem', fontWeight: 800 }}>
                  Wallet
                </span>
                <span style={{ fontSize: '0.75rem', color: '#555555' }}>
                  Balance: {formatPeso(resolvedWalletBalance)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('cash');
                  setErrorMsg('');
                }}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  border:
                    paymentMethod === 'cash'
                      ? '2px solid #9e0f0f'
                      : '1px solid #e2d4d4',
                  backgroundColor:
                    paymentMethod === 'cash' ? '#fdf1f1' : '#ffffff',
                  color: paymentMethod === 'cash' ? '#7a0909' : '#222222',
                  fontFamily: "'Montserrat', sans-serif",
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                }}
              >
                <span style={{ fontSize: '0.88rem', fontWeight: 800 }}>
                  Cash
                </span>
                <span style={{ fontSize: '0.75rem', color: '#555555' }}>
                  Pay cash at counter / claim
                </span>
              </button>
            </div>
          </div>

          {/* Optional Cash Tendered Input */}
          {paymentMethod === 'cash' && (
            <div
              style={{
                backgroundColor: '#fdf6f6',
                border: '1px solid #ebd8d8',
                borderRadius: '12px',
                padding: '0.9rem 1rem',
              }}
            >
              <label
                htmlFor="cashTenderedInput"
                style={{
                  display: 'block',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#5b0909',
                  marginBottom: '0.4rem',
                }}
              >
                Cash Tendered (Optional — leave blank for exact amount)
              </label>
              <input
                id="cashTenderedInput"
                type="number"
                min="0"
                step="0.01"
                value={cashTendered}
                onChange={(e) => {
                  setCashTendered(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={total.toFixed(2)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #d5bebe',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  fontFamily: "'Montserrat', sans-serif",
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                }}
              />
              {hasValidCashTendered && (
                <div
                  style={{
                    marginTop: '0.45rem',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#1e6b3b',
                  }}
                >
                  Change: {formatPeso(cashChange)}
                </div>
              )}
            </div>
          )}

          {/* Items Breakdown */}
          <div
            style={{
              border: '1px solid #f0e4e4',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#222222' }}>
              Items ({items.length})
            </div>
            {items.map((item) => {
              const qty = Math.max(1, Number(item.quantity ?? item.qty ?? 1));
              const lineAmt = Number(item.price || 0) * qty;
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    color: '#333333',
                  }}
                >
                  <span>
                    {item.name} × {qty}
                  </span>
                  <span style={{ fontWeight: 600 }}>{formatPeso(lineAmt)}</span>
                </div>
              );
            })}
          </div>

          {/* Totals */}
          <div style={{ padding: '0 0.25rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.84rem',
                color: '#222222',
                marginBottom: '0.45rem',
              }}
            >
              <span>Subtotal</span>
              <span style={{ fontWeight: 600 }}>{formatPeso(subtotal)}</span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.84rem',
                color: '#222222',
                marginBottom: '0.45rem',
              }}
            >
              <span>
                Discount{voucher?.title ? ` (${voucher.title})` : ''}
              </span>
              <span style={{ fontWeight: 600 }}>-{formatPeso(discount)}</span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.84rem',
                color: '#222222',
                marginBottom: '0.6rem',
              }}
            >
              <span>Payment Method</span>
              <span style={{ fontWeight: 700 }}>
                {paymentMethod === 'cash' ? 'Cash' : 'Wallet'}
              </span>
            </div>

            <div
              style={{
                height: '1px',
                backgroundColor: '#d8cccc',
                margin: '0.5rem 0 0.7rem',
              }}
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.96rem',
                fontWeight: 800,
                color: '#111111',
              }}
            >
              <span>Total to Pay</span>
              <span>{formatPeso(total)}</span>
            </div>

            {hasInsufficientWallet && (
              <div
                style={{
                  marginTop: '0.55rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#a91b1b',
                  textAlign: 'right',
                }}
              >
                Insufficient wallet balance ({formatPeso(resolvedWalletBalance)}).
              </div>
            )}

            {errorMsg && (
              <div
                style={{
                  marginTop: '0.55rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#a91b1b',
                  textAlign: 'right',
                }}
              >
                {errorMsg}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              marginTop: '0.25rem',
            }}
          >
            <button
              type="button"
              onClick={onBackToCart}
              disabled={submitting}
              style={{
                padding: '0.68rem 1.35rem',
                borderRadius: '8px',
                border: '1.5px solid #9e0f0f',
                backgroundColor: '#ffffff',
                color: '#9e0f0f',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                fontFamily: "'Montserrat', sans-serif",
              }}
            >
              Back to Cart
            </button>

            <button
              type="button"
              onClick={handlePayNow}
              disabled={submitting || hasInsufficientWallet}
              style={{
                padding: '0.68rem 1.65rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor:
                  submitting || hasInsufficientWallet ? '#d89a9a' : '#9e0f0f',
                color: '#ffffff',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor:
                  submitting || hasInsufficientWallet ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 10px rgba(158, 15, 15, 0.25)',
                fontFamily: "'Montserrat', sans-serif",
              }}
            >
              {submitting
                ? 'Processing...'
                : paymentMethod === 'cash'
                ? 'Confirm Cash Order'
                : 'Pay with Wallet'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}