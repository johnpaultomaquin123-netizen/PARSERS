import axios from 'axios';
import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:5099/api';
const STEP_AMOUNTS = [1, 5, 10, 50, 100, 200, 500, 1000];

export const getWalletAmount = (user, explicitBalance) => {
  if (explicitBalance != null && Number.isFinite(Number(explicitBalance))) {
    return Number(explicitBalance);
  }
  return Number(user?.walletBalance ?? user?.balance ?? user?.wallet ?? 0) || 0;
};

export function WalletPill({
  balance = 0,
  onClick,
  compact = false,
  title = 'Top up or withdraw wallet balance',
}) {
  const formatted = Number(balance || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (typeof onClick === 'function') {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={compact ? undefined : 'corner-pill-btn'}
        style={{
          backgroundColor: '#ffffff',
          border: compact ? '1.5px solid #9e0f0f' : '2px solid #9e0f0f',
          color: '#9e0f0f',
          padding: compact ? '0.4rem 0.95rem' : '0.6rem 1.25rem',
          borderRadius: '9999px',
          cursor: 'pointer',
          fontFamily: "'Montserrat', sans-serif",
          fontWeight: 800,
          fontSize: compact ? '0.85rem' : '0.95rem',
          display: 'inline-flex',
          alignItems: 'center',
          gap: compact ? '6px' : '8px',
          boxShadow: compact
            ? '0 4px 10px rgba(70, 10, 10, 0.08)'
            : '0 6px 16px rgba(0, 0, 0, 0.18)',
        }}
      >
        <span>💳</span>
        <span>₱{formatted}</span>
      </button>
    );
  }

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: compact ? '1.5px solid #9e0f0f' : '2px solid #9e0f0f',
        color: '#9e0f0f',
        padding: compact ? '0.4rem 0.95rem' : '0.6rem 1.25rem',
        borderRadius: '9999px',
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: 800,
        fontSize: compact ? '0.85rem' : '0.95rem',
        display: 'inline-flex',
        alignItems: 'center',
        gap: compact ? '6px' : '8px',
        boxShadow: compact
          ? '0 4px 10px rgba(70, 10, 10, 0.08)'
          : '0 6px 16px rgba(0, 0, 0, 0.18)',
      }}
    >
      <span>💳</span>
      <span>₱{formatted}</span>
    </div>
  );
}

function WaitingApprovalModal({ waitingInfo, onDismiss }) {
  if (!waitingInfo) return null;

  const isTopup = waitingInfo.type === 'topup';
  const formattedAmt = `₱${Number(waitingInfo.amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 12050,
        backgroundColor: 'rgba(0, 0, 0, 0.58)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        boxSizing: 'border-box',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '390px',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          padding: '1.6rem 1.65rem',
          textAlign: 'center',
          boxShadow: '0 22px 50px rgba(0, 0, 0, 0.35)',
          border: '1px solid #ead8d8',
          fontFamily: "'Montserrat', sans-serif",
        }}
      >
        <style>{`
          @keyframes walletSpinnerSpin {
            to { transform: rotate(360deg); }
          }
        `}</style>

        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            margin: '0 auto 0.9rem',
            border: '4px solid #f3dada',
            borderTopColor: '#9e0f0f',
            animation: 'walletSpinnerSpin 0.85s linear infinite',
            boxSizing: 'border-box',
          }}
        />

        <h4
          style={{
            margin: '0 0 0.45rem 0',
            fontSize: '1.1rem',
            fontWeight: 800,
            color: '#5b0909',
          }}
        >
          Waiting for Admin Approval
        </h4>

        <p
          style={{
            margin: '0 0 1.25rem 0',
            fontSize: '0.86rem',
            lineHeight: 1.5,
            color: '#555555',
          }}
        >
          {isTopup
            ? `Your top-up request of ${formattedAmt} is pending admin approval or refusal.`
            : `Your withdrawal request of ${formattedAmt} is pending admin approval or refusal.`}
        </p>

        {typeof onDismiss === 'function' && (
          <button
            type="button"
            onClick={onDismiss}
            style={{
              padding: '0.6rem 1.25rem',
              borderRadius: '10px',
              border: '1px solid #d9caca',
              backgroundColor: '#ffffff',
              color: '#444444',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontFamily: "'Montserrat', sans-serif",
            }}
          >
            Hide Waiting Modal
          </button>
        )}
      </div>
    </div>
  );
}

function WalletDialogModal({ dialog, onClose }) {
  if (!dialog) return null;

  const isConfirm = dialog.type === 'confirm';
  const isError = dialog.variant === 'error';

  const handleConfirmOrOk = () => {
    if (isConfirm && typeof dialog.onConfirm === 'function') {
      dialog.onConfirm();
    } else if (!isConfirm && typeof dialog.onOk === 'function') {
      dialog.onOk();
    } else if (typeof onClose === 'function') {
      onClose();
    }
  };

  return (
    <div
      onClick={() => {
        if (!isConfirm) handleConfirmOrOk();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 12100,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        boxSizing: 'border-box',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '390px',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          padding: '1.55rem 1.65rem',
          textAlign: 'center',
          boxShadow: '0 22px 50px rgba(0, 0, 0, 0.35)',
          border: `1px solid ${isError ? '#f5bcbc' : '#ead8d8'}`,
          fontFamily: "'Montserrat', sans-serif",
        }}
      >
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            margin: '0 auto 0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.3rem',
            fontWeight: 800,
            backgroundColor: isError ? '#fde8e8' : isConfirm ? '#fff5eb' : '#eafaf1',
            color: isError ? '#9b1c1c' : isConfirm ? '#9a4e00' : '#1e6b3b',
          }}
        >
          {isError ? '!' : isConfirm ? '?' : '✓'}
        </div>

        <h4
          style={{
            margin: '0 0 0.45rem 0',
            fontSize: '1.1rem',
            fontWeight: 800,
            color: isError ? '#9b1c1c' : '#222222',
          }}
        >
          {dialog.title}
        </h4>

        <p
          style={{
            margin: '0 0 1.3rem 0',
            fontSize: '0.86rem',
            lineHeight: 1.45,
            color: '#555555',
          }}
        >
          {dialog.message}
        </p>

        <div style={{ display: 'flex', gap: '0.7rem', justifyContent: 'center' }}>
          {isConfirm && (
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '0.7rem 0.95rem',
                borderRadius: '10px',
                border: '1px solid #d9caca',
                backgroundColor: '#ffffff',
                color: '#444444',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                fontFamily: "'Montserrat', sans-serif",
              }}
            >
              {dialog.cancelText || 'Cancel'}
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirmOrOk}
            style={{
              flex: 1,
              padding: '0.7rem 0.95rem',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: isError ? '#9b1c1c' : '#9e0f0f',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(158, 15, 15, 0.25)',
              fontFamily: "'Montserrat', sans-serif",
            }}
          >
            {isConfirm ? dialog.confirmText || 'Confirm' : dialog.okText || 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WalletBalance({
  isOpen = false,
  initialMode = 'topup',
  balance = 0,
  currentUser = null,
  decisionNotice = null,
  onDismissDecisionNotice,
  onClose,
  onRequestSubmitted,
}) {
  const [mode, setMode] = useState(initialMode === 'withdraw' ? 'withdraw' : 'topup');
  const [selectedAmount, setSelectedAmount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [waitingInfo, setWaitingInfo] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode === 'withdraw' ? 'withdraw' : 'topup');
      setSelectedAmount(0);
      setErrorMsg('');
      setDialog(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!decisionNotice) return;

    setWaitingInfo(null);
    const isApproved = String(decisionNotice.status || '').toLowerCase() === 'approved';
    setDialog({
      type: 'alert',
      variant: isApproved ? 'success' : 'error',
      title: isApproved ? 'Request Approved!' : 'Request Declined',
      message:
        decisionNotice.message ||
        (isApproved
          ? 'Your wallet request has been approved and your balance is updated.'
          : 'Your wallet request was declined by admin.'),
      okText: 'OK',
      onOk: () => {
        setDialog(null);
        if (typeof onDismissDecisionNotice === 'function') {
          onDismissDecisionNotice();
        }
      },
    });
  }, [decisionNotice, onDismissDecisionNotice]);

  if (!isOpen && !dialog && !waitingInfo) return null;

  const currentBalance = Number(balance || 0);

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    setSelectedAmount(0);
    setErrorMsg('');
  };

  const handleAdjustAmount = (delta) => {
    setSelectedAmount((prev) => Math.max(0, Number(prev || 0) + Number(delta || 0)));
    setErrorMsg('');
  };

  const handleClearAmount = () => {
    setSelectedAmount(0);
    setErrorMsg('');
  };

  const handleCloseModal = () => {
    setSelectedAmount(0);
    setErrorMsg('');
    setDialog(null);
    if (typeof onClose === 'function') onClose();
  };

  const handleDialogClose = () => {
    const hadDecision = Boolean(decisionNotice);
    setDialog(null);
    if (hadDecision && typeof onDismissDecisionNotice === 'function') {
      onDismissDecisionNotice();
    }
  };

  const executeWalletRequest = async (amount, requestMode) => {
    setSubmitting(true);
    setErrorMsg('');

    const payload = {
      studentId: currentUser?.id ?? null,
      schoolId: currentUser?.schoolId ?? null,
      type: requestMode,
      amount,
      status: 'pending',
    };

    try {
      const res = await axios.post(`${API_BASE}/wallet/requests`, payload);
      const createdRequest = res.data || {
        ...payload,
        id: `pending-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };

      setSelectedAmount(0);

      const formattedAmt = `₱${Number(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

      setDialog({
        type: 'alert',
        variant: 'success',
        title: 'Request Submitted',
        message:
          requestMode === 'topup'
            ? `Your top-up request of ${formattedAmt} has been submitted.`
            : `Your withdrawal request of ${formattedAmt} has been submitted.`,
        okText: 'OK',
        onOk: () => {
          setDialog(null);
          setWaitingInfo({
            type: requestMode,
            amount,
            requestId: createdRequest?.id ?? null,
          });
        },
      });

      if (typeof onRequestSubmitted === 'function') {
        onRequestSubmitted(createdRequest);
      }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Could not save wallet request to the database. Please try again.';
      setErrorMsg(message);
      setDialog({
        type: 'alert',
        variant: 'error',
        title: 'Request Failed',
        message,
        okText: 'OK',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;

    const amount = Number(selectedAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      const msg = 'Select an amount greater than ₱0.00 using the buttons below.';
      setErrorMsg(msg);
      setDialog({
        type: 'alert',
        variant: 'error',
        title: 'Invalid Amount',
        message: msg,
        okText: 'OK',
      });
      return;
    }

    if (mode === 'withdraw' && amount > currentBalance) {
      const msg = 'Withdrawal amount exceeds current wallet balance.';
      setErrorMsg(msg);
      setDialog({
        type: 'alert',
        variant: 'error',
        title: 'Insufficient Balance',
        message: msg,
        okText: 'OK',
      });
      return;
    }

    const formattedAmt = `₱${amount.toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

    setDialog({
      type: 'confirm',
      title: mode === 'topup' ? 'Confirm Top Up Request' : 'Confirm Withdraw Request',
      message:
        mode === 'topup'
          ? `Are you sure you want to submit a top-up request of ${formattedAmt}?`
          : `Are you sure you want to submit a withdrawal request of ${formattedAmt}?`,
      confirmText: mode === 'topup' ? 'Confirm Top Up' : 'Confirm Withdraw',
      cancelText: 'Cancel',
      onConfirm: () => {
        setDialog(null);
        executeWalletRequest(amount, mode);
      },
    });
  };

  return (
    <>
      <WaitingApprovalModal
        waitingInfo={waitingInfo}
        onDismiss={() => setWaitingInfo(null)}
      />
      <WalletDialogModal dialog={dialog} onClose={handleDialogClose} />

      {isOpen && (
        <div
          onClick={handleCloseModal}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10060,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            fontFamily: "'Montserrat', sans-serif",
          }}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '450px',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              padding: '1.45rem',
              boxShadow: '0 18px 40px rgba(0, 0, 0, 0.28)',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.8rem',
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: '#5b0909',
                }}
              >
                Wallet Balance
              </h3>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close wallet modal"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: '#666666',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                backgroundColor: '#f8ecec',
                borderRadius: '12px',
                padding: '0.75rem 1rem',
                marginBottom: '0.9rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#333333' }}>
                Verified Balance
              </span>
              <span style={{ fontSize: '1.02rem', fontWeight: 800, color: '#9e0f0f' }}>
                ₱
                {currentBalance.toLocaleString('en-PH', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.5rem',
                marginBottom: '0.9rem',
              }}
            >
              <button
                type="button"
                onClick={() => handleSwitchMode('topup')}
                style={{
                  padding: '0.52rem',
                  borderRadius: '8px',
                  border: mode === 'topup' ? '1.5px solid #9e0f0f' : '1px solid #dddddd',
                  backgroundColor: mode === 'topup' ? '#9e0f0f' : '#ffffff',
                  color: mode === 'topup' ? '#ffffff' : '#333333',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  fontFamily: "'Montserrat', sans-serif",
                }}
              >
                Top Up
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('withdraw')}
                style={{
                  padding: '0.52rem',
                  borderRadius: '8px',
                  border: mode === 'withdraw' ? '1.5px solid #9e0f0f' : '1px solid #dddddd',
                  backgroundColor: mode === 'withdraw' ? '#9e0f0f' : '#ffffff',
                  color: mode === 'withdraw' ? '#ffffff' : '#333333',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  fontFamily: "'Montserrat', sans-serif",
                }}
              >
                Withdraw
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.35rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#333333',
                }}
              >
                Selected Amount (₱)
              </label>
              <button
                type="button"
                onClick={handleClearAmount}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#9e0f0f',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  fontFamily: "'Montserrat', sans-serif",
                }}
              >
                Clear
              </button>
            </div>

            <input
              type="text"
              readOnly
              tabIndex={-1}
              aria-label="Selected Amount"
              value={`₱${Number(selectedAmount || 0).toLocaleString('en-PH', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`}
              onKeyDown={(e) => e.preventDefault()}
              onBeforeInput={(e) => e.preventDefault()}
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: '1.5px solid #d5c2c2',
                backgroundColor: '#fcf9f9',
                color: '#111111',
                fontSize: '1rem',
                fontWeight: 800,
                boxSizing: 'border-box',
                fontFamily: "'Montserrat', sans-serif",
                userSelect: 'none',
                cursor: 'default',
                marginBottom: '0.85rem',
              }}
            />

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.45rem',
                marginBottom: '0.55rem',
              }}
            >
              {STEP_AMOUNTS.map((amt) => (
                <button
                  key={`plus-${amt}`}
                  type="button"
                  onClick={() => handleAdjustAmount(amt)}
                  style={{
                    padding: '0.45rem 0.25rem',
                    borderRadius: '8px',
                    border: '1px solid #dfb8b8',
                    backgroundColor: '#fff6f6',
                    color: '#7a0808',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: "'Montserrat', sans-serif",
                  }}
                >
                  +{amt}
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.45rem',
              }}
            >
              {STEP_AMOUNTS.map((amt) => (
                <button
                  key={`minus-${amt}`}
                  type="button"
                  onClick={() => handleAdjustAmount(-amt)}
                  style={{
                    padding: '0.45rem 0.25rem',
                    borderRadius: '8px',
                    border: '1px solid #dddddd',
                    backgroundColor: '#ffffff',
                    color: '#333333',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: "'Montserrat', sans-serif",
                  }}
                >
                  -{amt}
                </button>
              ))}
            </div>

            {errorMsg && (
              <div
                style={{
                  marginTop: '0.55rem',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#a91b1b',
                }}
              >
                {errorMsg}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.65rem',
                marginTop: '1.15rem',
              }}
            >
              <button
                type="button"
                onClick={handleCloseModal}
                style={{
                  padding: '0.6rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #cccccc',
                  backgroundColor: '#ffffff',
                  color: '#444444',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: "'Montserrat', sans-serif",
                }}
              >
                Close
              </button>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: '0.6rem 1.2rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: submitting ? '#c97b7b' : '#9e0f0f',
                  color: '#ffffff',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  fontFamily: "'Montserrat', sans-serif",
                }}
              >
                {submitting
                  ? 'Submitting...'
                  : mode === 'topup'
                  ? 'Confirm Top Up'
                  : 'Confirm Withdraw'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}