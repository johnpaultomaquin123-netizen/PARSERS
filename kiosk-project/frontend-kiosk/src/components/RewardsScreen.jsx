import axios from 'axios';
import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:5099/api';

const getVoucherIdKey = (v) =>
  v?.id ?? v?.voucherId ?? v?.code ?? v?.title ?? v?.name ?? null;

function StatusModal({ modal, onClose }) {
  if (!modal) return null;

  const isConfirm = modal.type === 'confirm';
  const isError = modal.variant === 'error';

  return (
    <div
      onClick={() => {
        if (!isConfirm) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 12000,
        backgroundColor: 'rgba(0, 0, 0, 0.52)',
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
          maxWidth: '400px',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          padding: '1.65rem 1.75rem',
          textAlign: 'center',
          boxShadow: '0 22px 55px rgba(0, 0, 0, 0.35)',
          border: `1px solid ${isError ? '#f5bcbc' : '#ead8d8'}`,
          fontFamily: "'Montserrat', Arial, sans-serif",
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            margin: '0 auto 0.9rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.35rem',
            fontWeight: 800,
            backgroundColor: isError ? '#fde8e8' : isConfirm ? '#fff5eb' : '#eafaf1',
            color: isError ? '#9b1c1c' : isConfirm ? '#9a4e00' : '#1e6b3b',
          }}
        >
          {isError ? '!' : isConfirm ? '?' : '✓'}
        </div>

        <h3
          style={{
            margin: '0 0 0.5rem 0',
            fontSize: '1.15rem',
            fontWeight: 800,
            color: isError ? '#9b1c1c' : '#222',
          }}
        >
          {modal.title}
        </h3>

        <p
          style={{
            margin: '0 0 1.4rem 0',
            fontSize: '0.9rem',
            lineHeight: 1.45,
            color: '#555',
          }}
        >
          {modal.message}
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
          {isConfirm && (
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '0.8rem 1rem',
                borderRadius: '10px',
                border: '1px solid #d9caca',
                backgroundColor: '#fff',
                color: '#444',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              {modal.cancelText || 'Cancel'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isConfirm && typeof modal.onConfirm === 'function') {
                modal.onConfirm();
              } else {
                onClose();
              }
            }}
            style={{
              flex: 1,
              padding: '0.8rem 1rem',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: isError ? '#9b1c1c' : '#a91b1b',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(169, 27, 27, 0.25)',
            }}
          >
            {isConfirm ? modal.confirmText || 'Confirm' : modal.okText || 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RewardsScreen({
  currentUser,
  onUserPointsChange,
  onApplyVoucher,
  usedVoucherKeys = [],
  pendingCategoryRewards = [],
  onClaimCategoryReward,
}) {
  const schoolId = (currentUser?.schoolId ?? currentUser?.SchoolId ?? '').trim();

  const initialPoints = Number(currentUser?.rewardPoints ?? currentUser?.RewardPoints ?? 0) || 0;
  const [rewardPoints, setRewardPoints] = useState(initialPoints);
  const [canClaimWelcomeBonus, setCanClaimWelcomeBonus] = useState(false);
  const [welcomeBonusPoints, setWelcomeBonusPoints] = useState(70);
  const [claimingWelcome, setClaimingWelcome] = useState(false);
  const [availableVouchers, setAvailableVouchers] = useState([]);
  const [activeVouchers, setActiveVouchers] = useState([]);
  const [usedVouchersFromApi, setUsedVouchersFromApi] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [redeemingId, setRedeemingId] = useState(null);
  const [claimingRewardId, setClaimingRewardId] = useState(null);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    setRewardPoints(initialPoints);
  }, [initialPoints]);

  const usedSet = new Set(Array.isArray(usedVoucherKeys) ? usedVoucherKeys.map(String) : []);

  const isVoucherAlreadyUsed = (v) => {
    const key = getVoucherIdKey(v);
    const hasUsedFlag =
      Boolean(v?.isUsed) ||
      Boolean(v?.used) ||
      String(v?.status || '').toLowerCase() === 'used';
    if (hasUsedFlag) return true;
    return key != null && usedSet.has(String(key));
  };

  const loadRewards = async (targetSchoolId, syncParent = false) => {
    if (!targetSchoolId) {
      setModal({
        type: 'alert',
        variant: 'error',
        title: 'Sign In Required',
        message: 'No logged-in School ID found. Please log in first.',
      });
      return;
    }

    setLoading(true);

    try {
      const res = await axios.get(`${API_BASE}/rewards/${targetSchoolId}`);
      const apiPoints = Number(res.data?.rewardPoints ?? 0) || 0;
      const localUserPoints =
        Number(currentUser?.rewardPoints ?? currentUser?.RewardPoints ?? 0) || 0;
      const pts = Math.max(apiPoints, localUserPoints);

      setRewardPoints(pts);
      setCanClaimWelcomeBonus(Boolean(res.data?.canClaimWelcomeBonus));
      setWelcomeBonusPoints(Number(res.data?.welcomeBonusPoints ?? 70) || 70);
      setAvailableVouchers(Array.isArray(res.data?.availableVouchers) ? res.data.availableVouchers : []);
      setActiveVouchers(Array.isArray(res.data?.activeVouchers) ? res.data.activeVouchers : []);
      setUsedVouchersFromApi(Array.isArray(res.data?.usedVouchers) ? res.data.usedVouchers : []);

      const apiHistory = Array.isArray(res.data?.history) ? res.data.history : [];
      setHistory((prevHistory) => {
        const localOnly = prevHistory.filter((tx) => String(tx.id).startsWith('local-claim-'));
        const existingTitles = new Set(apiHistory.map((tx) => `${tx.title}-${tx.pointsDelta}`));
        const uniqueLocal = localOnly.filter(
          (tx) => !existingTitles.has(`${tx.title}-${tx.pointsDelta}`)
        );
        return [...uniqueLocal, ...apiHistory];
      });

      if (syncParent && typeof onUserPointsChange === 'function') {
        onUserPointsChange(pts);
      }
    } catch (err) {
      const status = err.response?.status;
      const backendMsg = err.response?.data?.message;
      setModal({
        type: 'alert',
        variant: 'error',
        title: 'Unable to Load Rewards',
        message: backendMsg
          ? `${backendMsg}${status ? ` (${status})` : ''}`
          : err.message || 'Unable to load rewards.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRewards(schoolId, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId]);

  const handleClaimWelcome = async () => {
    if (!schoolId || claimingWelcome || !canClaimWelcomeBonus) return;

    setClaimingWelcome(true);

    try {
      const res = await axios.post(`${API_BASE}/rewards/claim-welcome`, {
        schoolId,
      });

      const updatedPoints = Number(res.data?.rewardPoints ?? rewardPoints + welcomeBonusPoints) || 0;
      setRewardPoints(updatedPoints);
      setCanClaimWelcomeBonus(false);

      if (typeof onUserPointsChange === 'function') {
        onUserPointsChange(updatedPoints);
      }

      await loadRewards(schoolId, false);
      setModal({
        type: 'alert',
        variant: 'success',
        title: 'Welcome Bonus Claimed!',
        message: res.data?.message || `Claimed +${welcomeBonusPoints} welcome points!`,
      });
    } catch (err) {
      setModal({
        type: 'alert',
        variant: 'error',
        title: 'Claim Failed',
        message: err.response?.data?.message || 'Could not claim welcome bonus.',
      });
    } finally {
      setClaimingWelcome(false);
    }
  };

  const executeCategoryRewardClaim = async (rewardItem) => {
    setClaimingRewardId(rewardItem.id);

    try {
      const claimedPts = Number(rewardItem.points ?? 0) || 0;
      const nextPoints = rewardPoints + claimedPts;

      let backendResponse = null;
      if (typeof onClaimCategoryReward === 'function') {
        backendResponse = await onClaimCategoryReward(rewardItem, nextPoints);
      }

      const finalPoints =
        backendResponse?.rewardPoints != null
          ? Number(backendResponse.rewardPoints) || nextPoints
          : nextPoints;

      setRewardPoints(finalPoints);

      if (typeof onUserPointsChange === 'function') {
        onUserPointsChange(finalPoints);
      }

      if (Array.isArray(backendResponse?.history)) {
        setHistory(backendResponse.history);
      } else {
        const newActivity = {
          id: `local-claim-${rewardItem.id}-${Date.now()}`,
          title: `${rewardItem.category} Purchase Reward (${rewardItem.quantity} item${
            rewardItem.quantity === 1 ? '' : 's'
          } · ${rewardItem.ratePercent}%)`,
          sourceType: 'Purchase Reward',
          pointsDelta: claimedPts,
          createdAt: new Date().toISOString(),
        };
        setHistory((prev) => [newActivity, ...prev]);
      }

      setModal({
        type: 'alert',
        variant: 'success',
        title: 'Reward Claimed!',
        message: `Claimed +${claimedPts} pts for ${rewardItem.category} (${rewardItem.quantity} item${
          rewardItem.quantity === 1 ? '' : 's'
        } · ${rewardItem.ratePercent}%).`,
      });
    } catch (err) {
      setModal({
        type: 'alert',
        variant: 'error',
        title: 'Claim Failed',
        message: err.response?.data?.message || 'Could not claim category reward.',
      });
    } finally {
      setClaimingRewardId(null);
    }
  };

  const handleClaimCategoryRewardClick = (rewardItem) => {
    if (!rewardItem || claimingRewardId !== null) return;

    setModal({
      type: 'confirm',
      title: `Claim ${rewardItem.category} Reward?`,
      message: `Claim +${rewardItem.points} pts for purchasing ${rewardItem.quantity} ${
        rewardItem.quantity === 1 ? 'item' : 'items'
      } (${rewardItem.ratePercent}% rate)?`,
      confirmText: 'Claim Points',
      cancelText: 'Cancel',
      onConfirm: () => {
        setModal(null);
        executeCategoryRewardClaim(rewardItem);
      },
    });
  };

  const executeVoucherRedeem = async (voucherOption) => {
    setRedeemingId(voucherOption.id);

    try {
      const res = await axios.post(`${API_BASE}/rewards/redeem`, {
        schoolId,
        voucherId: voucherOption.id,
      });

      const updatedPoints = Number(res.data?.rewardPoints ?? 0) || 0;
      setRewardPoints(updatedPoints);

      if (typeof onUserPointsChange === 'function') {
        onUserPointsChange(updatedPoints);
      }

      await loadRewards(schoolId, false);
      setModal({
        type: 'alert',
        variant: 'success',
        title: 'Voucher Redeemed!',
        message: `Redeemed "${voucherOption.title}" for ${voucherOption.pointsCost} pts. It is now in your Vouchers list.`,
      });
    } catch (err) {
      setModal({
        type: 'alert',
        variant: 'error',
        title: 'Redemption Failed',
        message: err.response?.data?.message || 'Could not redeem voucher.',
      });
    } finally {
      setRedeemingId(null);
    }
  };

  const handleRedeemVoucher = (voucherOption) => {
    if (!schoolId || !voucherOption || redeemingId !== null) return;

    setModal({
      type: 'confirm',
      title: 'Confirm Voucher Redemption',
      message: `Redeem "${voucherOption.title}" for ${voucherOption.pointsCost} pts?`,
      confirmText: 'Redeem',
      cancelText: 'Cancel',
      onConfirm: () => {
        setModal(null);
        executeVoucherRedeem(voucherOption);
      },
    });
  };

  const formatDate = (isoDate) => {
    if (!isoDate) return '';
    return new Date(isoDate).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatPeso = (val) => `₱${(Number(val) || 0).toFixed(2)}`;

  const combinedVouchers = (() => {
    const map = new Map();
    [...activeVouchers, ...usedVouchersFromApi].forEach((v, idx) => {
      const key = String(getVoucherIdKey(v) ?? `v-${idx}`);
      if (!map.has(key)) {
        map.set(key, { ...v, _key: key });
      }
    });
    return Array.from(map.values());
  })();

  const unclaimedRewards = Array.isArray(pendingCategoryRewards)
    ? pendingCategoryRewards.filter((r) => !r.claimed)
    : [];

  return (
    <>
      <style>{`
        .rewards-no-scrollbar {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .rewards-no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div
        className="rewards-no-scrollbar"
        style={{
          height: '100%',
          padding: '2rem',
          background: '#faf6f6',
          overflowY: 'auto',
          boxSizing: 'border-box',
          fontFamily: "'Montserrat', sans-serif",
        }}
      >
        <StatusModal modal={modal} onClose={() => setModal(null)} />

        <div style={{ maxWidth: '580px', margin: '0.5rem auto 0', textAlign: 'center' }}>
          <h2 style={{ color: '#a91b1b', marginBottom: '1.25rem', fontSize: '2rem', fontWeight: 800 }}>
            🎁 REWARDS
          </h2>

          {/* Points Summary */}
          <div
            style={{
              backgroundColor: '#fff',
              padding: '1.35rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              marginBottom: '1.25rem',
            }}
          >
            <p style={{ color: '#666', fontSize: '0.9rem', margin: '0 0 6px 0' }}>Available Reward Points</p>
            <h3 style={{ color: '#a91b1b', fontSize: '2rem', margin: 0, fontWeight: 800 }}>
              {`${rewardPoints} pts`}
            </h3>
            {loading && (
              <p style={{ color: '#888', fontSize: '0.78rem', margin: '6px 0 0 0' }}>Syncing...</p>
            )}
          </div>

          {/* Claimable Purchase Rewards by Category */}
          <div
            style={{
              textAlign: 'left',
              backgroundColor: '#fff',
              padding: '1.35rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              marginBottom: '1.25rem',
              border: unclaimedRewards.length > 0 ? '1px solid #f3c6c6' : '1px solid transparent',
            }}
          >
            <h4 style={{ margin: '0 0 0.85rem 0', color: '#333', fontWeight: 700 }}>
              Claimable Purchase Rewards
            </h4>

            {unclaimedRewards.length === 0 ? (
              <p style={{ color: '#777', fontSize: '0.9rem', margin: 0 }}>
                No unclaimed purchase rewards right now. Complete a checkout to earn rewards per category.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {unclaimedRewards.map((rewardItem) => {
                  const isClaiming = claimingRewardId === rewardItem.id;
                  return (
                    <div
                      key={rewardItem.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        border: '1px solid #f0d7d7',
                        backgroundColor: '#fffafa',
                        borderRadius: '10px',
                      }}
                    >
                      <div>
                        <p style={{ fontWeight: 700, margin: '0 0 3px 0', color: '#8f0b0b' }}>
                          {rewardItem.category} Reward (+{rewardItem.points} pts)
                        </p>
                        <p style={{ fontSize: '0.79rem', color: '#666', margin: 0 }}>
                          {rewardItem.quantity} {rewardItem.quantity === 1 ? 'item' : 'items'} ·{' '}
                          {rewardItem.ratePercent}% of {formatPeso(rewardItem.categorySubtotal)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isClaiming}
                        onClick={() => handleClaimCategoryRewardClick(rewardItem)}
                        style={{
                          backgroundColor: isClaiming ? '#ccc' : '#a91b1b',
                          color: '#fff',
                          border: 'none',
                          padding: '8px 15px',
                          borderRadius: '8px',
                          cursor: isClaiming ? 'not-allowed' : 'pointer',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          flexShrink: 0,
                        }}
                      >
                        {isClaiming ? 'Claiming...' : 'Claim'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Welcome Bonus Claim Banner */}
          {canClaimWelcomeBonus && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                textAlign: 'left',
                backgroundColor: '#fff8eb',
                border: '1px solid #f3d08a',
                padding: '1rem 1.25rem',
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <p style={{ fontWeight: 800, margin: '0 0 3px 0', color: '#7c4a00', fontSize: '0.98rem' }}>
                  🎉 Welcome Bonus Available!
                </p>
                <p style={{ margin: 0, color: '#6e5225', fontSize: '0.84rem' }}>
                  Claim +{welcomeBonusPoints} pts to add them to your reward balance.
                </p>
              </div>
              <button
                type="button"
                disabled={claimingWelcome}
                onClick={handleClaimWelcome}
                style={{
                  backgroundColor: claimingWelcome ? '#ccc' : '#a91b1b',
                  color: '#fff',
                  border: 'none',
                  padding: '9px 16px',
                  borderRadius: '8px',
                  cursor: claimingWelcome ? 'not-allowed' : 'pointer',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  flexShrink: 0,
                }}
              >
                {claimingWelcome ? 'Claiming...' : `Claim ${welcomeBonusPoints} pts`}
              </button>
            </div>
          )}

          {/* Redeemable Vouchers */}
          <div
            style={{
              textAlign: 'left',
              backgroundColor: '#fff',
              padding: '1.35rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              marginBottom: '1.25rem',
            }}
          >
            <h4 style={{ margin: '0 0 0.85rem 0', color: '#333', fontWeight: 700 }}>Redeem Vouchers</h4>

            {availableVouchers.length === 0 ? (
              <p style={{ color: '#777', fontSize: '0.9rem', margin: 0 }}>
                {loading ? 'Loading vouchers...' : 'No vouchers available right now.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {availableVouchers.map((v) => {
                  const hasEnoughPoints = rewardPoints >= (Number(v.pointsCost) || 0);
                  const canRedeem = hasEnoughPoints && redeemingId === null;
                  const buttonLabel = redeemingId === v.id ? 'Redeeming...' : 'Redeem';

                  return (
                    <div
                      key={v.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 16px',
                        border: '1px solid #eee',
                        borderRadius: '10px',
                      }}
                    >
                      <div>
                        <p style={{ fontWeight: 700, margin: '0 0 4px 0', color: '#222' }}>{v.title}</p>
                        <p style={{ fontSize: '0.83rem', color: '#666', margin: '0 0 2px 0' }}>
                          {v.pointsCost} pts · Valid {v.validDays} {v.validDays === 1 ? 'day' : 'days'} · 1x use per voucher
                        </p>
                        <p style={{ fontSize: '0.78rem', color: '#888', margin: 0 }}>
                          Min order: {formatPeso(v.minOrderAmount)} · Max discount: {formatPeso(v.maxDiscountAmount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canRedeem}
                        onClick={() => handleRedeemVoucher(v)}
                        style={{
                          backgroundColor: canRedeem ? '#a91b1b' : '#ccc',
                          color: '#fff',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          cursor: canRedeem ? 'pointer' : 'not-allowed',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {buttonLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Vouchers */}
          <div
            style={{
              textAlign: 'left',
              backgroundColor: '#fff',
              padding: '1.35rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              marginBottom: '1.25rem',
            }}
          >
            <h4 style={{ margin: '0 0 0.85rem 0', color: '#333', fontWeight: 700 }}>Vouchers</h4>

            {combinedVouchers.length === 0 ? (
              <p style={{ color: '#777', fontSize: '0.9rem', margin: 0 }}>
                No vouchers yet. Redeem a voucher above to use it at checkout.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {combinedVouchers.map((v) => {
                  const isUsed = isVoucherAlreadyUsed(v);

                  return (
                    <div
                      key={v._key}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        border: isUsed ? '1px solid #e5e5e5' : '1px solid #f0d7d7',
                        backgroundColor: isUsed ? '#f7f7f7' : '#fffafa',
                        borderRadius: '10px',
                        opacity: isUsed ? 0.75 : 1,
                      }}
                    >
                      <div>
                        <p
                          style={{
                            fontWeight: 700,
                            margin: '0 0 3px 0',
                            color: isUsed ? '#666' : '#8f0b0b',
                          }}
                        >
                          {v.title} ({v.code})
                        </p>
                        <p style={{ fontSize: '0.79rem', color: '#666', margin: 0 }}>
                          Min order: {formatPeso(v.minOrderAmount)} · Max off: {formatPeso(v.maxDiscountAmount)} · Expires: {formatDate(v.expiresAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isUsed}
                        onClick={() => {
                          if (!isUsed && onApplyVoucher) {
                            onApplyVoucher(v);
                          }
                        }}
                        style={{
                          backgroundColor: isUsed ? '#cccccc' : '#8f0b0b',
                          color: isUsed ? '#555555' : '#ffffff',
                          border: 'none',
                          padding: '7px 14px',
                          borderRadius: '8px',
                          cursor: isUsed ? 'not-allowed' : 'pointer',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          flexShrink: 0,
                        }}
                      >
                        {isUsed ? 'Used' : 'Use in Cart'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Points History */}
          <div
            style={{
              textAlign: 'left',
              backgroundColor: '#fff',
              padding: '1.35rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
            }}
          >
            <h4 style={{ margin: '0 0 0.85rem 0', color: '#333', fontWeight: 700 }}>Points Activity</h4>

            {history.length === 0 ? (
              <p style={{ color: '#777', fontSize: '0.9rem', margin: 0 }}>No points history yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {history.map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderBottom: '1px solid #f2ecec',
                      fontSize: '0.88rem',
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 600, color: '#222' }}>{tx.title}</span>
                      <span style={{ display: 'block', fontSize: '0.76rem', color: '#777' }}>
                        {tx.sourceType} · {formatDate(tx.createdAt)}
                      </span>
                    </div>
                    <span
                      style={{
                        fontWeight: 800,
                        color: tx.pointsDelta >= 0 ? '#1e6b3b' : '#a91b1b',
                      }}
                    >
                      {tx.pointsDelta >= 0 ? `+${tx.pointsDelta} pts` : `${tx.pointsDelta} pts`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}