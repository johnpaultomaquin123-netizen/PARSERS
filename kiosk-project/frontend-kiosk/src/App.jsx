import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import './App.css';

import AuthScreen from './components/AuthScreen';
import CartView from './components/CartView';
import CatalogView from './components/CatalogView';
import LoginScreen from './components/LoginScreen';
import ProductModal from './components/ProductModal';
import ReceiptScreen from './components/ReceiptScreen';
import RegisterScreen from './components/RegisterScreen';
import RewardsScreen from './components/RewardsScreen';
import WalletBalance, { getWalletAmount } from './components/WalletBalance';
import WelcomeScreen from './components/WelcomeScreen';

const API_BASE = 'http://localhost:5099/api';
const CART_STORAGE_PREFIX = 'parsers_kiosk_cart_v1_';
const USED_VOUCHERS_STORAGE_KEY = 'parsers_kiosk_used_vouchers_v1';
const PENDING_REWARDS_STORAGE_KEY = 'parsers_kiosk_pending_category_rewards_v1';
const REALTIME_POLL_MS = 1500;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const CATEGORY_REWARD_RULES = {
  shirts: { label: 'Shirts', baseRate: 0.06, bulkRate: 0.35, bulkQty: 5 },
  caps: { label: 'Caps', baseRate: 0.04, bulkRate: 0.25, bulkQty: 5 },
  lanyards: { label: 'Lanyards', baseRate: 0.03, bulkRate: 0.20, bulkQty: 5 },
  keychains: { label: 'Keychains', baseRate: 0.02, bulkRate: 0.15, bulkQty: 5 },
  keychain: { label: 'Keychains', baseRate: 0.02, bulkRate: 0.15, bulkQty: 5 },
  bags: { label: 'Bags', baseRate: 0.05, bulkRate: 0.30, bulkQty: 5 },
  pins: { label: 'Pins', baseRate: 0.02, bulkRate: 0.15, bulkQty: 5 },
};

const getVoucherKey = (v) =>
  v?.id ?? v?.voucherId ?? v?.code ?? v?.title ?? v?.name ?? null;

const normalizeSchoolId = (val) => {
  if (val === null || val === undefined) return '';
  return String(val).trim().toLowerCase();
};

const getStudentId = (userObj) => {
  if (!userObj || typeof userObj !== 'object') return '';
  const raw =
    userObj.schoolId ??
    userObj.SchoolId ??
    userObj.studentId ??
    userObj.StudentId ??
    '';
  return normalizeSchoolId(raw);
};

const getCartStorageKeyForSchoolId = (schoolId) => {
  const cleanId = normalizeSchoolId(schoolId);
  return cleanId ? `${CART_STORAGE_PREFIX}${cleanId}` : null;
};

const loadCartForSchoolId = (schoolId) => {
  const key = getCartStorageKeyForSchoolId(schoolId);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveCartForSchoolId = (schoolId, cartItems) => {
  const key = getCartStorageKeyForSchoolId(schoolId);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(Array.isArray(cartItems) ? cartItems : []));
  } catch {
    // ignore storage quota errors
  }
};

const buildCategoryRewardsForOrder = (checkedOutItems = [], schoolId = '') => {
  if (!Array.isArray(checkedOutItems) || checkedOutItems.length === 0) return [];

  const grouped = new Map();

  for (const item of checkedOutItems) {
    const rawCat = String(item?.category || '').trim().toLowerCase();
    const rule = CATEGORY_REWARD_RULES[rawCat];
    if (!rule) continue;

    const qty = Math.max(1, Number(item?.quantity ?? item?.qty ?? 1) || 1);
    const price = Number(item?.price || 0);
    const lineTotal = price * qty;

    const existing = grouped.get(rule.label) || {
      category: rule.label,
      quantity: 0,
      categorySubtotal: 0,
      rule,
    };

    existing.quantity += qty;
    existing.categorySubtotal += lineTotal;
    grouped.set(rule.label, existing);
  }

  const stamp = Date.now();
  const created = [];
  const ownerId = normalizeSchoolId(schoolId);

  for (const [category, entry] of grouped.entries()) {
    const isBulk = entry.quantity >= entry.rule.bulkQty;
    const rate = isBulk ? entry.rule.bulkRate : entry.rule.baseRate;
    const points = Math.round(entry.categorySubtotal * rate);

    if (points > 0) {
      created.push({
        id: `${ownerId || 'user'}-${category}-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
        schoolId: ownerId || null,
        category,
        quantity: entry.quantity,
        categorySubtotal: entry.categorySubtotal,
        ratePercent: Math.round(rate * 100),
        points,
        claimed: false,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return created;
};

const generateReceiptCode = (length = 8) => {
  const randomValues = new Uint32Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(randomValues);
  } else {
    for (let i = 0; i < length; i += 1) {
      randomValues[i] = Math.floor(Math.random() * 0xffffffff);
    }
  }

  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += CODE_CHARS[randomValues[i] % CODE_CHARS.length];
  }
  return code;
};

const loadUsedVoucherKeys = () => {
  try {
    const raw = localStorage.getItem(USED_VOUCHERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

const loadPendingRewards = () => {
  try {
    const raw = localStorage.getItem(PENDING_REWARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

function FloatingModal({ onClose, width = 'min(92vw, 860px)', height = 'min(86vh, 680px)', children }) {
  return (
    <div
      className="float-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="float-modal no-scrollbar"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width,
          height,
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          overflow: 'auto',
          transform: 'translateZ(0)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: '12px',
            right: '14px',
            zIndex: 5,
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: '#a91b1b',
            color: '#ffffff',
            fontSize: '1.2rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgba(0, 0, 0, 0.25)',
          }}
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

function ActionDialogModal({ dialog, onClose }) {
  if (!dialog) return null;

  const isConfirm = dialog.type === 'confirm';
  const isError = dialog.variant === 'error';

  return (
    <div
      className="float-backdrop"
      onClick={() => {
        if (!isConfirm && typeof dialog.onOk === 'function') {
          dialog.onOk();
        } else if (!isConfirm) {
          onClose();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 12000,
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
        className="float-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '410px',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          padding: '1.65rem 1.75rem',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.4)',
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
          {dialog.title}
        </h3>

        <p
          style={{
            margin: '0 0 1.4rem 0',
            fontSize: '0.9rem',
            lineHeight: 1.45,
            color: '#555',
          }}
        >
          {dialog.message}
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
              {dialog.cancelText || 'Cancel'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isConfirm && typeof dialog.onConfirm === 'function') {
                dialog.onConfirm();
              } else if (!isConfirm && typeof dialog.onOk === 'function') {
                dialog.onOk();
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
            {isConfirm ? dialog.confirmText || 'Confirm' : dialog.okText || 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState('idle');
  const [currentUser, setCurrentUser] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Catalog State (strictly scoped per authenticated student schoolId)
  const activeSchoolId = getStudentId(currentUser);
  const isAuthenticated = Boolean(activeSchoolId);

  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Shirts');
  const [selectedSubCategory, setSelectedSubCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [catalogResetKey, setCatalogResetKey] = useState(0);

  // Modals & Drawers
  const [activeItem, setActiveItem] = useState(null);
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [rewardVouchers, setRewardVouchers] = useState([]);
  const [usedVoucherKeys, setUsedVoucherKeys] = useState(() => loadUsedVoucherKeys());
  const [pendingCategoryRewards, setPendingCategoryRewards] = useState(() => loadPendingRewards());
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [walletMode, setWalletMode] = useState('topup');
  const [userWalletRequests, setUserWalletRequests] = useState([]);
  const [decisionNotice, setDecisionNotice] = useState(null);
  const [latestReceipt, setLatestReceipt] = useState(null);
  const [actionDialog, setActionDialog] = useState(null);

  const pendingReceiptRef = useRef(null);
  const previousStatusMapRef = useRef(new Map());
  const isSyncingRef = useRef(false);
  const isFetchingItemsRef = useRef(false);
  const currentUserRef = useRef(null);
  currentUserRef.current = currentUser;

  const loadedCartOwnerRef = useRef('');

  const setStudentCart = (schoolId, updaterOrItems) => {
    const ownerId = normalizeSchoolId(schoolId);
    if (!ownerId) {
      loadedCartOwnerRef.current = '';
      setCart([]);
      return;
    }

    setCart((prev) => {
      const baseCart = loadedCartOwnerRef.current === ownerId ? prev : loadCartForSchoolId(ownerId);
      const nextCart =
        typeof updaterOrItems === 'function' ? updaterOrItems(baseCart) : updaterOrItems;
      const safeCart = Array.isArray(nextCart) ? nextCart : [];
      loadedCartOwnerRef.current = ownerId;
      saveCartForSchoolId(ownerId, safeCart);
      return safeCart;
    });
  };

  useEffect(() => {
    if (!isAuthenticated && (screen === 'catalog' || screen === 'rewards' || screen === 'cart')) {
      setScreen('login');
    }
  }, [isAuthenticated, screen]);

  useEffect(() => {
    if (!activeSchoolId) {
      loadedCartOwnerRef.current = '';
      setCart([]);
      return;
    }
    const saved = loadCartForSchoolId(activeSchoolId);
    loadedCartOwnerRef.current = activeSchoolId;
    setCart(saved);
  }, [activeSchoolId]);

  const navigateTo = (nextScreen) => {
    setErrorMessage('');
    if (!isAuthenticated && (nextScreen === 'catalog' || nextScreen === 'rewards' || nextScreen === 'cart')) {
      setScreen('login');
      return;
    }
    setScreen(nextScreen);
  };

  useEffect(() => {
    try {
      localStorage.setItem(USED_VOUCHERS_STORAGE_KEY, JSON.stringify(usedVoucherKeys));
    } catch {
      // ignore storage quota errors
    }
  }, [usedVoucherKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(PENDING_REWARDS_STORAGE_KEY, JSON.stringify(pendingCategoryRewards));
    } catch {
      // ignore storage quota errors
    }
  }, [pendingCategoryRewards]);

  const isVoucherUsed = (voucher) => {
    const key = getVoucherKey(voucher);
    if (key == null) return false;
    return usedVoucherKeys.includes(String(key));
  };

  const syncCartWithCatalog = (latestItems) => {
    const schoolId = getStudentId(currentUserRef.current);
    if (!schoolId || !Array.isArray(latestItems) || latestItems.length === 0) return;

    const itemById = new Map(latestItems.map((it) => [String(it.id), it]));

    setStudentCart(schoolId, (prevCart) => {
      if (!Array.isArray(prevCart) || prevCart.length === 0) return prevCart;

      let changed = false;
      const nextCart = prevCart.map((cartItem) => {
        const fresh = itemById.get(String(cartItem.id));
        if (!fresh) return cartItem;

        const maxStock = Number(fresh.stock ?? fresh.quantity ?? fresh.qty ?? Infinity);
        const clampedQty =
          maxStock > 0
            ? Math.min(Number(cartItem.quantity || 1), maxStock)
            : Number(cartItem.quantity || 1);

        const nextName = fresh.name ?? cartItem.name;
        const nextPrice = fresh.price ?? cartItem.price;
        const nextCategory = fresh.category ?? cartItem.category;
        const nextSubCategory = fresh.subCategory ?? cartItem.subCategory;
        const nextImageUrl = fresh.imageUrl ?? cartItem.imageUrl;
        const nextImage = fresh.image ?? cartItem.image;
        const nextStock = fresh.stock ?? cartItem.stock;

        if (
          clampedQty !== cartItem.quantity ||
          nextName !== cartItem.name ||
          nextPrice !== cartItem.price ||
          nextCategory !== cartItem.category ||
          nextSubCategory !== cartItem.subCategory ||
          nextImageUrl !== cartItem.imageUrl ||
          nextImage !== cartItem.image ||
          nextStock !== cartItem.stock
        ) {
          changed = true;
          return {
            ...cartItem,
            ...fresh,
            quantity: clampedQty,
          };
        }

        return cartItem;
      });

      return changed ? nextCart : prevCart;
    });

    setActiveItem((prevActive) => {
      if (!prevActive) return prevActive;
      const fresh = itemById.get(String(prevActive.id));
      return fresh ? { ...prevActive, ...fresh } : prevActive;
    });
  };

  const fetchItems = async () => {
    if (isFetchingItemsRef.current) return;
    isFetchingItemsRef.current = true;
    try {
      const res = await axios.get(`${API_BASE}/inventory`, {
        params: { _t: Date.now() },
      });
      const latest = Array.isArray(res.data) ? res.data : [];
      setItems(latest);
      syncCartWithCatalog(latest);
    } catch (err) {
      console.error('Error fetching items:', err);
    } finally {
      isFetchingItemsRef.current = false;
    }
  };

  const applyRequestsSnapshot = (rawList, schoolId) => {
    const targetId = normalizeSchoolId(schoolId);
    const filtered = Array.isArray(rawList)
      ? rawList.filter((r) => normalizeSchoolId(r.schoolId) === targetId)
      : [];

    const prevMap = previousStatusMapRef.current;
    for (const req of filtered) {
      const key = String(req.id);
      const nextStatus = String(req.status || 'pending').toLowerCase();
      const prevStatus = prevMap.get(key);

      if (prevStatus === 'pending' && (nextStatus === 'approved' || nextStatus === 'rejected')) {
        const amtText = `₱${Number(req.amount || 0).toLocaleString('en-PH', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;
        const typeText =
          String(req.type || '').toLowerCase() === 'topup' ? 'Top-up' : 'Withdraw';

        setDecisionNotice({
          status: nextStatus,
          message:
            nextStatus === 'approved'
              ? `${typeText} of ${amtText} was APPROVED by admin. Your balance has been updated.`
              : `${typeText} of ${amtText} was REJECTED by admin.`,
        });
      }
      prevMap.set(key, nextStatus);
    }

    setUserWalletRequests(filtered);
  };

  const syncStudentWalletAndRequests = async (userObj = currentUserRef.current) => {
    const schoolId = getStudentId(userObj);
    if (!schoolId || isSyncingRef.current) return;

    isSyncingRef.current = true;
    try {
      const [studentRes, reqRes] = await Promise.all([
        axios.get(`${API_BASE}/students/${schoolId}`, { params: { _t: Date.now() } }),
        axios.get(`${API_BASE}/wallet/requests`, {
          params: { schoolId, _t: Date.now() },
        }),
      ]);

      if (studentRes.data) {
        setCurrentUser((prev) => {
          if (!prev) return studentRes.data;
          const nextBalance =
            studentRes.data.walletBalance ?? studentRes.data.balance ?? prev.walletBalance;
          const apiPts = Number(studentRes.data.rewardPoints ?? studentRes.data.RewardPoints ?? 0) || 0;
          const prevPts = Number(prev.rewardPoints ?? prev.RewardPoints ?? 0) || 0;
          const nextPts = Math.max(apiPts, prevPts);
          return {
            ...prev,
            ...studentRes.data,
            walletBalance: nextBalance,
            balance: nextBalance,
            rewardPoints: nextPts,
            RewardPoints: nextPts,
          };
        });
      }

      applyRequestsSnapshot(reqRes.data, schoolId);
    } catch {
      // Ignore transient network errors during background sync
    } finally {
      isSyncingRef.current = false;
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const showCatalog =
    isAuthenticated && (screen === 'catalog' || screen === 'rewards' || screen === 'cart');

  useEffect(() => {
    if (!showCatalog) return;

    fetchItems();
    if (currentUserRef.current) {
      syncStudentWalletAndRequests(currentUserRef.current);
    }

    const intervalId = setInterval(() => {
      fetchItems();
    }, REALTIME_POLL_MS);

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchItems();
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, [showCatalog]);

  useEffect(() => {
    if (!activeSchoolId) return;

    syncStudentWalletAndRequests(currentUser);

    const intervalId = setInterval(() => {
      syncStudentWalletAndRequests(currentUserRef.current);
    }, REALTIME_POLL_MS);

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        syncStudentWalletAndRequests(currentUserRef.current);
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, [activeSchoolId]);

  const handleLogin = async (schoolId) => {
    setErrorMessage('');
    try {
      const res = await axios.post(`${API_BASE}/students/login`, { schoolId });
      const loggedInUser = res.data;
      const loggedInId = getStudentId(loggedInUser) || normalizeSchoolId(schoolId);
      const userWithId = { ...loggedInUser, schoolId: loggedInUser?.schoolId ?? schoolId };

      previousStatusMapRef.current = new Map();
      setDecisionNotice(null);
      setCurrentUser(userWithId);

      const savedStudentCart = loadCartForSchoolId(loggedInId);
      loadedCartOwnerRef.current = loggedInId;
      setCart(savedStudentCart);

      const incomingVouchers = Array.isArray(userWithId?.vouchers) ? userWithId.vouchers : [];
      setRewardVouchers(incomingVouchers.filter((v) => !isVoucherUsed(v)));
      setAppliedDiscount(0);
      setAppliedVoucher(null);
      await Promise.all([
        fetchItems(),
        syncStudentWalletAndRequests(userWithId),
      ]);
      navigateTo('catalog');
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Login failed');
    }
  };

  const handleRegister = async (schoolId, birthDate) => {
    setErrorMessage('');
    try {
      await axios.post(`${API_BASE}/students/register`, { schoolId, birthDate });
      setActionDialog({
        type: 'alert',
        variant: 'success',
        title: 'Registration Complete',
        message: 'Your account has been registered. You can now log in with your School ID.',
      });
      navigateTo('login');
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Registration failed');
    }
  };

  const handleLogout = () => {
    setActionDialog({
      type: 'confirm',
      title: 'Logout?',
      message: 'Are you sure you want to log out of your account?',
      confirmText: 'Logout',
      cancelText: 'Cancel',
      onConfirm: () => {
        loadedCartOwnerRef.current = '';
        setCart([]);
        setActionDialog(null);
        setShowWalletModal(false);
        setActiveItem(null);
        setCurrentUser(null);
        setUserWalletRequests([]);
        setDecisionNotice(null);
        setAppliedDiscount(0);
        setAppliedVoucher(null);
        previousStatusMapRef.current = new Map();
        navigateTo('idle');
      },
    });
  };

  const handleUserPointsChange = (nextPoints) => {
    setCurrentUser((prev) =>
      prev ? { ...prev, rewardPoints: nextPoints, RewardPoints: nextPoints } : prev
    );
  };

  const handleClaimCategoryReward = async (rewardItem, nextPoints) => {
    if (!rewardItem) return null;

    const claimedPts = Number(rewardItem.points ?? 0) || 0;
    const computedPoints =
      nextPoints != null
        ? Number(nextPoints)
        : (Number(currentUser?.rewardPoints ?? currentUser?.RewardPoints ?? 0) || 0) + claimedPts;

    setPendingCategoryRewards((prev) =>
      prev.map((r) => (r.id === rewardItem.id ? { ...r, claimed: true } : r))
    );

    setCurrentUser((prev) =>
      prev
        ? {
            ...prev,
            rewardPoints: computedPoints,
            RewardPoints: computedPoints,
          }
        : prev
    );

    if (activeSchoolId) {
      try {
        const res = await axios.post(`${API_BASE}/rewards/claim-category`, {
          schoolId: currentUser?.schoolId ?? activeSchoolId,
          category: rewardItem.category,
          quantity: rewardItem.quantity,
          ratePercent: rewardItem.ratePercent,
          points: claimedPts,
        });
        if (res.data?.rewardPoints != null) {
          const syncedPts = Math.max(Number(res.data.rewardPoints) || 0, computedPoints);
          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  rewardPoints: syncedPts,
                  RewardPoints: syncedPts,
                }
              : prev
          );
          return { ...res.data, rewardPoints: syncedPts };
        }
        return res.data;
      } catch {
        // Keep local points/claim state if backend endpoint isn't wired yet
      }
    }

    return { rewardPoints: computedPoints };
  };

  const currentWalletBalance = getWalletAmount(currentUser);

  const handleOpenWalletModal = (defaultMode = 'topup') => {
    if (!isAuthenticated) {
      navigateTo('login');
      return;
    }
    setWalletMode(defaultMode === 'withdraw' ? 'withdraw' : 'topup');
    setShowWalletModal(true);
    syncStudentWalletAndRequests(currentUserRef.current);
  };

  const handleWalletRequestSubmitted = (createdRequest) => {
    if (createdRequest?.id != null) {
      previousStatusMapRef.current.set(
        String(createdRequest.id),
        String(createdRequest.status || 'pending').toLowerCase()
      );
    }
    setUserWalletRequests((prev) => [createdRequest, ...prev]);
  };

  const handleApplyVoucher = (voucher) => {
    if (!voucher || isVoucherUsed(voucher)) {
      setAppliedVoucher(null);
      setAppliedDiscount(0);
      return;
    }
    setRewardVouchers((prev) => {
      const key = getVoucherKey(voucher);
      const exists = prev.some(
        (v) => String(getVoucherKey(v)) === String(key)
      );
      return exists ? prev : [...prev, voucher];
    });
    const discount =
      Number(voucher?.discountAmount ?? voucher?.discount ?? voucher?.amount ?? 0) || 0;
    setAppliedVoucher(voucher);
    setAppliedDiscount(discount);
    navigateTo('cart');
  };

  const handleSelectVoucherInCart = (voucher) => {
    if (!voucher || isVoucherUsed(voucher)) {
      setAppliedVoucher(null);
      setAppliedDiscount(0);
      return;
    }
    const discount =
      Number(voucher?.discountAmount ?? voucher?.discount ?? voucher?.amount ?? 0) || 0;
    setAppliedVoucher(voucher);
    setAppliedDiscount(discount);
  };

  const addToCart = (item, qty) => {
    if (!activeSchoolId) {
      navigateTo('login');
      return;
    }
    const maxStock = Number(item?.stock ?? item?.quantity ?? item?.qty ?? Infinity);
    const addQty = Math.max(1, Number(qty) || 1);

    setStudentCart(activeSchoolId, (prevCart) => {
      const existing = prevCart.find((c) => String(c.id) === String(item.id));
      if (existing) {
        const nextQty =
          maxStock > 0
            ? Math.min(maxStock, existing.quantity + addQty)
            : existing.quantity + addQty;
        return prevCart.map((c) =>
          String(c.id) === String(item.id) ? { ...c, quantity: nextQty } : c
        );
      }
      const initialQty = maxStock > 0 ? Math.min(maxStock, addQty) : addQty;
      return [...prevCart, { ...item, quantity: initialQty }];
    });
  };

  const handleUpdateCartQuantity = (itemId, nextQty) => {
    if (!activeSchoolId) return;
    setStudentCart(activeSchoolId, (prevCart) => {
      if (nextQty <= 0) {
        return prevCart.filter((item) => String(item.id) !== String(itemId));
      }
      return prevCart.map((item) => {
        if (String(item.id) !== String(itemId)) return item;
        const maxStock = Number(item.stock ?? item.quantity ?? item.qty ?? Infinity);
        const clampedQty = maxStock > 0 ? Math.min(maxStock, nextQty) : nextQty;
        return { ...item, quantity: clampedQty };
      });
    });
  };

  const handleRemoveCartItem = (itemId) => {
    if (!activeSchoolId) return;
    setStudentCart(activeSchoolId, (prevCart) =>
      prevCart.filter((item) => String(item.id) !== String(itemId))
    );
  };

  const handleClearCartConfirm = () => {
    if (!activeSchoolId || cart.length === 0) return;
    setActionDialog({
      type: 'confirm',
      title: 'Cancel Order / Clear Cart?',
      message: 'Are you sure you want to cancel your order and remove all items in your cart?',
      confirmText: 'Yes, Clear Cart',
      cancelText: 'Keep Items',
      onConfirm: () => {
        setStudentCart(activeSchoolId, []);
        setAppliedVoucher(null);
        setAppliedDiscount(0);
        setActionDialog(null);
      },
    });
  };

  const handleStartOver = () => {
    if (!activeSchoolId) return;
    setActionDialog({
      type: 'confirm',
      title: 'Start Over?',
      message: 'This will clear your current cart and reset your catalog filters.',
      confirmText: 'Start Over',
      cancelText: 'Cancel',
      onConfirm: () => {
        setStudentCart(activeSchoolId, []);
        setAppliedDiscount(0);
        setAppliedVoucher(null);
        setSelectedCategory('');
        setSelectedSubCategory('All');
        setCatalogResetKey((prev) => prev + 1);
        setActionDialog(null);
        navigateTo('catalog');
      },
    });
  };

  const processCheckout = async (
    checkedOutItems = [],
    totalPaid = 0,
    usedVoucher = null,
    discountAmount = 0,
    paymentMethod = 'wallet'
  ) => {
    if (!activeSchoolId) {
      navigateTo('login');
      return;
    }

    const normalizedMethod = paymentMethod === 'cash' ? 'cash' : 'wallet';
    const paidAmount = Number(totalPaid || 0);
    const normalizedItems = Array.isArray(checkedOutItems)
      ? checkedOutItems
          .map((item) => ({
            id: Number(item.id),
            quantity: Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1),
          }))
          .filter((item) => Number.isInteger(item.id) && item.id > 0)
      : [];

    if (normalizedMethod === 'wallet') {
      const res = await axios.post(`${API_BASE}/wallet/checkout`, {
        schoolId: currentUser?.schoolId ?? activeSchoolId,
        totalPaid: paidAmount,
        paymentMethod: 'wallet',
        items: normalizedItems,
      });
      if (res.data?.walletBalance != null) {
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                walletBalance: Number(res.data.walletBalance),
                balance: Number(res.data.walletBalance),
              }
            : prev
        );
      }
    } else {
      try {
        await axios.post(`${API_BASE}/orders/checkout`, {
          schoolId: currentUser?.schoolId ?? activeSchoolId,
          totalPaid: paidAmount,
          paymentMethod: 'cash',
          items: normalizedItems,
        });
      } catch {
        // Proceed with local cash receipt & cart cleanup if no separate cash order route exists
      }
    }

    const voucherKey = getVoucherKey(usedVoucher);
    if (voucherKey != null) {
      const keyStr = String(voucherKey);
      setUsedVoucherKeys((prev) => (prev.includes(keyStr) ? prev : [...prev, keyStr]));
      setRewardVouchers((prev) =>
        prev.filter((v) => String(getVoucherKey(v)) !== keyStr)
      );
      setCurrentUser((prev) => {
        if (!prev || !Array.isArray(prev.vouchers)) return prev;
        return {
          ...prev,
          vouchers: prev.vouchers.filter((v) => String(getVoucherKey(v)) !== keyStr),
        };
      });
    }

    const newCategoryRewards = buildCategoryRewardsForOrder(
      checkedOutItems,
      activeSchoolId
    );
    if (newCategoryRewards.length > 0) {
      setPendingCategoryRewards((prev) => [...newCategoryRewards, ...prev]);
    }

    if (normalizedItems.length > 0) {
      const checkedOutIds = new Set(normalizedItems.map((item) => String(item.id)));
      setStudentCart(activeSchoolId, (prevCart) =>
        prevCart.filter((item) => !checkedOutIds.has(String(item.id)))
      );
    }

    const rawSubtotal = Array.isArray(checkedOutItems)
      ? checkedOutItems.reduce((sum, item) => {
          const qty = Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1);
          const price = Number(item.price || 0);
          return sum + price * qty;
        }, 0)
      : 0;

    const resolvedDiscount =
      Number(discountAmount || 0) > 0
        ? Number(discountAmount || 0)
        : Math.max(0, rawSubtotal - paidAmount);

    const receiptPayload = {
      code: generateReceiptCode(8),
      schoolId: currentUser?.schoolId ?? activeSchoolId,
      paymentMethod: normalizedMethod,
      items: Array.isArray(checkedOutItems) ? checkedOutItems : [],
      voucher: usedVoucher || null,
      discountAmount: resolvedDiscount,
      totalPaid: paidAmount,
      createdAt: new Date().toISOString(),
    };

    pendingReceiptRef.current = receiptPayload;
    setAppliedDiscount(0);
    setAppliedVoucher(null);
    await fetchItems();

    setActionDialog({
      type: 'alert',
      variant: 'success',
      title: 'Check out success',
      message:
        newCategoryRewards.length > 0
          ? 'Your order has been confirmed! You also earned claimable category rewards in Rewards.'
          : 'Your order has been confirmed. Click OK to view your receipt.',
      okText: 'OK',
      onOk: () => {
        setLatestReceipt(pendingReceiptRef.current);
        pendingReceiptRef.current = null;
        setActionDialog(null);
        navigateTo('receipt');
      },
    });
  };

  const handleCheckout = (
    checkedOutItems = [],
    totalPaid = 0,
    usedVoucher = null,
    discountAmount = 0,
    paymentMethod = 'wallet'
  ) => {
    const methodLabel = paymentMethod === 'cash' ? 'Cash' : 'Wallet';
    setActionDialog({
      type: 'confirm',
      title: 'Confirm Checkout',
      message: `Are you sure you want to confirm checkout via ${methodLabel}?`,
      confirmText: 'Confirm Checkout',
      cancelText: 'Cancel',
      onConfirm: async () => {
        setActionDialog(null);
        try {
          await processCheckout(
            checkedOutItems,
            totalPaid,
            usedVoucher,
            discountAmount,
            paymentMethod
          );
        } catch (err) {
          setActionDialog({
            type: 'alert',
            variant: 'error',
            title: 'Checkout Failed',
            message: err.response?.data?.message || err.message || 'Unable to complete checkout.',
            okText: 'OK',
          });
        }
      },
    });
  };

  const cartCount = isAuthenticated ? cart.reduce((sum, i) => sum + i.quantity, 0) : 0;

  const rawAvailableVouchers =
    rewardVouchers.length > 0
      ? rewardVouchers
      : Array.isArray(currentUser?.vouchers)
      ? currentUser.vouchers
      : [];

  const mergedVouchers = rawAvailableVouchers.filter((v) => !isVoucherUsed(v));

  const userPendingCategoryRewards = pendingCategoryRewards.filter((r) => {
    if (r.claimed) return false;
    if (!activeSchoolId || !r.schoolId) return false;
    return normalizeSchoolId(r.schoolId) === activeSchoolId;
  });

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      backgroundColor: '#fdfbfb',
      overflow: 'hidden',
      margin: 0,
      padding: 0,
      boxSizing: 'border-box'
    }}>
      <style>{`
        @keyframes floatFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes floatPop {
          from { opacity: 0; transform: translateZ(0) scale(0.92) translateY(14px); }
          to { opacity: 1; transform: translateZ(0) scale(1) translateY(0); }
        }
        .float-backdrop { animation: floatFade 0.2s ease; }
        .float-modal { animation: floatPop 0.25s cubic-bezier(0.22, 1, 0.36, 1); }
        .no-scrollbar {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <ActionDialogModal dialog={actionDialog} onClose={() => setActionDialog(null)} />

      <div className="kiosk-container" style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#fdfbfb',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Arial, sans-serif',
        boxSizing: 'border-box'
      }}>

        {screen === 'idle' && (
          <WelcomeScreen onStart={() => navigateTo('auth')} />
        )}

        {screen === 'auth' && (
          <AuthScreen
            onSelectMode={(mode) => navigateTo(mode)}
            onBack={() => navigateTo('idle')}
          />
        )}

        {screen === 'login' && (
          <LoginScreen
            onLogin={handleLogin}
            onBack={() => navigateTo('auth')}
            errorMessage={errorMessage}
          />
        )}

        {screen === 'register' && (
          <RegisterScreen
            onRegister={handleRegister}
            onBack={() => navigateTo('auth')}
            errorMessage={errorMessage}
          />
        )}

        {showCatalog && (
          <CatalogView
            key={`${activeSchoolId}-${catalogResetKey}`}
            items={items}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedSubCategory={selectedSubCategory}
            setSelectedSubCategory={setSelectedSubCategory}
            currentUser={currentUser}
            onOpenWallet={() => handleOpenWalletModal('topup')}
            onOpenRewards={() => navigateTo('rewards')}
            onLogout={handleLogout}
            onSelectItem={(item) => setActiveItem(item)}
            onShowCart={() => navigateTo('cart')}
            cartCount={cartCount}
          />
        )}

        {isAuthenticated && activeItem && (
          <ProductModal
            item={activeItem}
            onClose={() => setActiveItem(null)}
            onAddToCart={addToCart}
            onGoToCart={() => {
              setActiveItem(null);
              navigateTo('cart');
            }}
          />
        )}

        {isAuthenticated && screen === 'rewards' && (
          <FloatingModal onClose={() => navigateTo('catalog')}>
            <RewardsScreen
              currentUser={currentUser}
              usedVoucherKeys={usedVoucherKeys}
              pendingCategoryRewards={userPendingCategoryRewards}
              onClaimCategoryReward={handleClaimCategoryReward}
              onUserPointsChange={handleUserPointsChange}
              onApplyVoucher={handleApplyVoucher}
              onVouchersLoaded={(list) => {
                if (Array.isArray(list)) {
                  setRewardVouchers(list.filter((v) => !isVoucherUsed(v)));
                }
              }}
              onRedeemDiscount={(amt) => {
                setAppliedVoucher(null);
                setAppliedDiscount(amt);
                navigateTo('catalog');
              }}
            />
          </FloatingModal>
        )}

        {isAuthenticated && screen === 'cart' && (
          <FloatingModal
            onClose={() => navigateTo('catalog')}
            width="min(94vw, 920px)"
            height="min(88vh, 720px)"
          >
            <CartView
              cart={cart}
              currentUser={currentUser}
              onOpenWallet={() => handleOpenWalletModal('topup')}
              vouchers={mergedVouchers}
              appliedDiscount={appliedDiscount}
              appliedVoucher={appliedVoucher}
              onSelectVoucher={handleSelectVoucherInCart}
              onOpenRewards={() => navigateTo('rewards')}
              onUpdateQuantity={handleUpdateCartQuantity}
              onRemoveItem={handleRemoveCartItem}
              onClearCart={handleClearCartConfirm}
              onStartOver={handleStartOver}
              onCheckout={handleCheckout}
            />
          </FloatingModal>
        )}

        <WalletBalance
          isOpen={isAuthenticated && showWalletModal}
          initialMode={walletMode}
          balance={currentWalletBalance}
          currentUser={currentUser}
          requests={userWalletRequests}
          decisionNotice={decisionNotice}
          onDismissDecisionNotice={() => setDecisionNotice(null)}
          onRefreshWallet={() => syncStudentWalletAndRequests(currentUserRef.current)}
          onClose={() => setShowWalletModal(false)}
          onRequestSubmitted={handleWalletRequestSubmitted}
        />

        {screen === 'receipt' && (
          <ReceiptScreen
            receiptData={latestReceipt}
            onHome={() => {
              setLatestReceipt(null);
              setAppliedDiscount(0);
              setAppliedVoucher(null);
              navigateTo('idle');
            }}
          />
        )}

      </div>
    </div>
  );
}
