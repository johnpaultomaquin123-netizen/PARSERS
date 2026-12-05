import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

const INVENTORY_API_BASE = 'http://localhost:5099/api/inventory';
const WALLET_API_BASE = 'http://localhost:5099/api/wallet';
const REALTIME_POLL_MS = 2000;

const SUB_CATEGORIES = {
  Shirts: ['Polo Shirts', 'T-Shirts', 'Jersey', 'Uniform'],
  Caps: [],
  Lanyards: [],
  Keychains: [],
  Bags: ['Tote Bag', 'Sling Bag', 'Backpack'],
  Pins: []
};

function ConfirmActionModal({ modal, onCancel }) {
  if (!modal) return null;

  const tone = modal.tone || 'danger'; // 'danger' | 'success' | 'neutral'

  const badgeColors =
    tone === 'success'
      ? { bg: '#eafaf1', color: '#1e6b3b', border: '#bce8cf' }
      : tone === 'neutral'
      ? { bg: '#fff5eb', color: '#9a4e00', border: '#f5d5b0' }
      : { bg: '#fde8e8', color: '#9e0f0f', border: '#f5bcbc' };

  const confirmButtonBg =
    tone === 'success'
      ? 'linear-gradient(180deg, #278a4d 0%, #185c32 100%)'
      : 'linear-gradient(180deg, #c41616 0%, #850808 100%)';

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 11000,
        backgroundColor: 'rgba(28, 3, 3, 0.58)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        boxSizing: 'border-box',
        animation: 'floatFade 0.18s ease'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '410px',
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          padding: '1.65rem 1.75rem',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(35, 4, 4, 0.42)',
          border: `1.5px solid ${badgeColors.border}`,
          fontFamily: "'Montserrat', sans-serif",
          boxSizing: 'border-box',
          animation: 'floatPop 0.22s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        <div
          style={{
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            margin: '0 auto 0.9rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.35rem',
            fontWeight: 900,
            backgroundColor: badgeColors.bg,
            color: badgeColors.color
          }}
        >
          {tone === 'success' ? '✓' : '?'}
        </div>

        <h3
          style={{
            margin: '0 0 0.5rem 0',
            fontSize: '1.14rem',
            fontWeight: 800,
            color: '#2b1212'
          }}
        >
          {modal.title}
        </h3>

        <p
          style={{
            margin: '0 0 1.4rem 0',
            fontSize: '0.88rem',
            lineHeight: 1.5,
            color: '#5c4343'
          }}
        >
          {modal.message}
        </p>

        <div style={{ display: 'flex', gap: '0.7rem', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              flex: 1,
              padding: '0.78rem 1rem',
              borderRadius: '11px',
              border: '1.5px solid #d9c4c4',
              backgroundColor: '#ffffff',
              color: '#5c1414',
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer'
            }}
          >
            {modal.cancelText || 'Cancel'}
          </button>

          <button
            type="button"
            onClick={() => {
              const fn = modal.onConfirm;
              onCancel();
              if (typeof fn === 'function') {
                fn();
              }
            }}
            style={{
              flex: 1,
              padding: '0.78rem 1rem',
              borderRadius: '11px',
              border: 'none',
              background: confirmButtonBg,
              color: '#ffffff',
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 800,
              fontSize: '0.86rem',
              cursor: 'pointer',
              boxShadow: '0 6px 14px rgba(122, 9, 9, 0.25)'
            }}
          >
            {modal.confirmText || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard({ onLogout }) {
  const [items, setItems] = useState([]);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    category: 'Shirts',
    subCategory: 'Polo Shirts',
    price: '',
    image: '',
    stock: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);

  // Wallet Requests Floating Modal State
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [walletRequests, setWalletRequests] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [walletFilter, setWalletFilter] = useState('pending'); // 'pending' | 'all'
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletActionId, setWalletActionId] = useState(null);
  const [walletFeedback, setWalletFeedback] = useState('');
  const [walletError, setWalletError] = useState('');

  const isFetchingItemsRef = useRef(false);
  const isFetchingWalletRef = useRef(false);

  // Fetch items (supports silent background refresh)
  const fetchItems = useCallback(async ({ silent = false } = {}) => {
    if (isFetchingItemsRef.current) return;
    isFetchingItemsRef.current = true;
    try {
      const res = await axios.get(`${INVENTORY_API_BASE}`, {
        params: { _t: Date.now() }
      });
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching items:', err);
      if (!silent) {
        setErrorMessage('Failed to load items from server.');
      }
    } finally {
      isFetchingItemsRef.current = false;
    }
  }, []);

  // Poll pending wallet requests count so the red notification badge updates automatically
  const fetchPendingCount = useCallback(async () => {
    try {
      const res = await axios.get(`${WALLET_API_BASE}/requests`, {
        params: { status: 'pending', _t: Date.now() }
      });
      const list = Array.isArray(res.data) ? res.data : [];
      const count = list.filter(
        (req) => String(req.status || '').toLowerCase() === 'pending'
      ).length;
      setPendingCount(count);
    } catch (err) {
      console.error('Error fetching pending wallet request count:', err);
    }
  }, []);

  const fetchWalletRequests = useCallback(
    async (filterMode = walletFilter, { silent = false } = {}) => {
      if (isFetchingWalletRef.current) return;
      isFetchingWalletRef.current = true;
      if (!silent) {
        setWalletLoading(true);
        setWalletError('');
      }
      try {
        const params =
          filterMode === 'pending'
            ? { status: 'pending', _t: Date.now() }
            : { _t: Date.now() };
        const res = await axios.get(`${WALLET_API_BASE}/requests`, { params });
        const list = Array.isArray(res.data) ? res.data : [];
        setWalletRequests(list);

        if (filterMode === 'pending') {
          setPendingCount(
            list.filter((req) => String(req.status || '').toLowerCase() === 'pending').length
          );
        } else {
          await fetchPendingCount();
        }
      } catch (err) {
        console.error('Error fetching wallet requests:', err);
        if (!silent) {
          setWalletError(
            err.response?.data?.message || 'Failed to load wallet requests from server.'
          );
        }
      } finally {
        if (!silent) {
          setWalletLoading(false);
        }
        isFetchingWalletRef.current = false;
      }
    },
    [walletFilter, fetchPendingCount]
  );

  // Initial load + automatic background polling for inventory & wallet badge
  useEffect(() => {
    fetchItems();
    fetchPendingCount();

    const intervalId = setInterval(() => {
      fetchPendingCount();
      fetchItems({ silent: true });
    }, REALTIME_POLL_MS);

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchPendingCount();
        fetchItems({ silent: true });
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, [fetchItems, fetchPendingCount]);

  // Auto-refresh the wallet modal table while it is open
  useEffect(() => {
    if (!showWalletModal) return;

    const intervalId = setInterval(() => {
      fetchWalletRequests(walletFilter, { silent: true });
    }, REALTIME_POLL_MS);

    return () => clearInterval(intervalId);
  }, [showWalletModal, walletFilter, fetchWalletRequests]);

  const handleOpenWalletModal = () => {
    setWalletFeedback('');
    setWalletError('');
    setShowWalletModal(true);
    fetchWalletRequests(walletFilter);
  };

  const handleChangeWalletFilter = (nextFilter) => {
    setWalletFilter(nextFilter);
    setWalletFeedback('');
    setWalletError('');
    fetchWalletRequests(nextFilter);
  };

  const executeVerifyRequest = async (requestId, decision) => {
    if (walletActionId) return;
    setWalletActionId(requestId);
    setWalletFeedback('');
    setWalletError('');

    try {
      await axios.post(`${WALLET_API_BASE}/requests/${requestId}/${decision}`);
      setWalletFeedback(
        decision === 'approve'
          ? `Request #${requestId} approved and wallet balance updated.`
          : `Request #${requestId} rejected.`
      );
      await fetchWalletRequests(walletFilter);
      await fetchPendingCount();
    } catch (err) {
      setWalletError(
        err.response?.data?.message || `Failed to ${decision} wallet request.`
      );
    } finally {
      setWalletActionId(null);
    }
  };

  const handleVerifyRequest = (req, decision) => {
    if (!req || walletActionId) return;
    const isApprove = decision === 'approve';
    const amtText = `₱${Number(req.amount || 0).toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
    const typeLabel = String(req.type || '').toUpperCase();

    setConfirmModal({
      tone: isApprove ? 'success' : 'danger',
      title: isApprove ? 'Approve Wallet Request?' : 'Reject Wallet Request?',
      message: isApprove
        ? `Approve ${typeLabel} of ${amtText} for School ID ${req.schoolId} (Request #${req.id})?`
        : `Reject ${typeLabel} of ${amtText} for School ID ${req.schoolId} (Request #${req.id})?`,
      confirmText: isApprove ? 'Approve' : 'Reject',
      cancelText: 'Cancel',
      onConfirm: () => executeVerifyRequest(req.id, decision)
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'category') {
      const availableSubs = SUB_CATEGORIES[value] || [];
      setFormData((prev) => ({
        ...prev,
        category: value,
        subCategory: availableSubs.length > 0 ? availableSubs[0] : 'None'
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({
        ...prev,
        image: typeof reader.result === 'string' ? reader.result : file.name
      }));
    };
    reader.readAsDataURL(file);
  };

  const submitItemPayload = async (payload, editingMode, editId) => {
    setSaving(true);
    try {
      if (editingMode) {
        await axios.put(`${INVENTORY_API_BASE}/${editId}`, {
          id: editId,
          ...payload
        });
        setStatusMessage('Item updated successfully.');
      } else {
        await axios.post(`${INVENTORY_API_BASE}`, payload);
        setStatusMessage('Item added successfully.');
      }
      resetForm(false);
      await fetchItems();
    } catch (err) {
      const backendData = err.response?.data;
      const validationMsg =
        backendData?.errors
          ? Object.values(backendData.errors).flat().join(' ')
          : null;
      setErrorMessage(
        validationMsg ||
        backendData?.message ||
        backendData?.title ||
        err.message ||
        'Failed to save item.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (saving) return;

    setErrorMessage('');
    setStatusMessage('');

    const trimmedName = formData.name.trim();
    const parsedPrice = parseFloat(formData.price);
    const parsedStock = parseInt(formData.stock, 10);

    if (!trimmedName) {
      setErrorMessage('Item name is required.');
      return;
    }

    if (Number.isNaN(parsedPrice) || parsedPrice < 0 || Number.isNaN(parsedStock) || parsedStock < 0) {
      setErrorMessage('Price and Stock quantity must be valid non-negative numbers.');
      return;
    }

    const availableSubs = SUB_CATEGORIES[formData.category] || [];
    const normalizedSubCategory = availableSubs.length > 0 ? formData.subCategory : 'None';

    const payload = {
      name: trimmedName,
      category: formData.category,
      subCategory: normalizedSubCategory,
      price: parsedPrice,
      stock: parsedStock,
      imageUrl: formData.image
    };

    const editingSnapshot = isEditing;
    const idSnapshot = formData.id;

    setConfirmModal({
      tone: editingSnapshot ? 'neutral' : 'success',
      title: editingSnapshot ? 'Confirm Item Update?' : 'Confirm Add New Item?',
      message: editingSnapshot
        ? `Save changes to "${trimmedName}" (₱${parsedPrice.toFixed(2)}, ${parsedStock} units)?`
        : `Add "${trimmedName}" (${formData.category}) at ₱${parsedPrice.toFixed(2)} with ${parsedStock} stock?`,
      confirmText: editingSnapshot ? 'Update Item' : 'Add Item',
      cancelText: 'Cancel',
      onConfirm: () => submitItemPayload(payload, editingSnapshot, idSnapshot)
    });
  };

  const handleEdit = (item) => {
    const availableSubs = SUB_CATEGORIES[item.category] || [];
    setFormData({
      id: item.id,
      name: item.name ?? '',
      category: item.category ?? 'Shirts',
      subCategory: availableSubs.length > 0 ? (item.subCategory || availableSubs[0]) : 'None',
      price: item.price ?? '',
      image: item.imageUrl ?? item.image ?? '',
      stock: item.stock ?? ''
    });
    setIsEditing(true);
    setErrorMessage('');
    setStatusMessage('');
  };

  const executeDelete = async (id) => {
    try {
      await axios.delete(`${INVENTORY_API_BASE}/${id}`);
      setStatusMessage('Item deleted.');
      fetchItems();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to delete item.');
    }
  };

  const handleDelete = (item) => {
    setConfirmModal({
      tone: 'danger',
      title: 'Delete Kiosk Item?',
      message: `Are you sure you want to permanently delete "${item.name}" from inventory?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: () => executeDelete(item.id)
    });
  };

  const handleExitAdminClick = () => {
    setConfirmModal({
      tone: 'danger',
      title: 'Exit Admin Dashboard?',
      message: 'Are you sure you want to log out and exit Admin mode?',
      confirmText: 'Exit Admin',
      cancelText: 'Stay Here',
      onConfirm: () => {
        if (typeof onLogout === 'function') {
          onLogout();
        }
      }
    });
  };

  const resetForm = (clearStatus = true) => {
    setFormData({
      id: '',
      name: '',
      category: 'Shirts',
      subCategory: 'Polo Shirts',
      price: '',
      image: '',
      stock: ''
    });
    setIsEditing(false);
    setErrorMessage('');
    if (clearStatus) {
      setStatusMessage('');
    }
  };

  const currentSubCategories = SUB_CATEGORIES[formData.category] || [];
  const badgeText = pendingCount > 99 ? '99+' : String(pendingCount);
  const totalUnits = items.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: '#fff9f9',
        fontFamily: "'Montserrat', sans-serif",
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}
    >
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&family=Outfit:wght@600;700;800&display=swap');

          @keyframes floatFade { from { opacity: 0; } to { opacity: 1; } }
          @keyframes floatPop {
            from { opacity: 0; transform: scale(0.93) translateY(10px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
          @keyframes notifPulse {
            0%, 100% { transform: translate(35%, -35%) scale(1); }
            50% { transform: translate(35%, -35%) scale(1.08); }
          }
          .wallet-notif-badge {
            animation: notifPulse 2s ease-in-out infinite;
          }

          .no-scrollbar {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          .no-scrollbar::-webkit-scrollbar {
            display: none;
          }

          .admin-pill-btn {
            transition: transform 0.16s ease, box-shadow 0.16s ease;
          }
          .admin-pill-btn:hover {
            transform: translateY(-1px);
            box-shadow: 0 6px 14px rgba(55, 4, 4, 0.22);
          }
          .admin-pill-btn:active {
            transform: scale(0.98);
          }

          .admin-primary-btn {
            transition: transform 0.16s ease, box-shadow 0.16s ease;
          }
          .admin-primary-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 7px 16px rgba(143, 11, 11, 0.28);
          }
          .admin-primary-btn:active:not(:disabled) {
            transform: scale(0.985);
          }

          .kiosk-icon-btn {
            transition: transform 0.14s ease, filter 0.14s ease;
          }
          .kiosk-icon-btn:hover {
            transform: translateY(-1px) scale(1.05);
            filter: brightness(1.08);
          }
          .kiosk-icon-btn:active {
            transform: scale(0.95);
          }

          .admin-table-row:hover {
            background-color: #fff5f5;
          }
        `}
      </style>

      <ConfirmActionModal
        modal={confirmModal}
        onCancel={() => setConfirmModal(null)}
      />

      {/* --- ENHANCED LAYERED CRIMSON & MAROON WAVE BACKDROP --- */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 0,
          pointerEvents: 'none'
        }}
      >
        <defs>
          <linearGradient id="adminHeaderWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#720404" />
            <stop offset="52%" stopColor="#a91414" />
            <stop offset="100%" stopColor="#680303" />
          </linearGradient>
          <linearGradient id="adminRibbonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c91818" />
            <stop offset="60%" stopColor="#9c0c0c" />
            <stop offset="100%" stopColor="#590303" />
          </linearGradient>
          <radialGradient id="adminSoftGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#ffd4d4" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fff9f9" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft center highlight */}
        <ellipse cx="720" cy="450" rx="700" ry="380" fill="url(#adminSoftGlow)" />

        {/* Sweeping top & upper-mid crimson curves */}
        <path
          d="M0,0 L1440,0 L1440,140 C1020,120 560,185 0,265 Z"
          fill="url(#adminHeaderWaveGrad)"
          opacity="0.92"
        />
        <path
          d="M0,210 C480,150 960,115 1440,155 L1440,215 C960,175 480,215 0,285 Z"
          fill="url(#adminRibbonGrad)"
          opacity="0.18"
        />

        {/* Sweeping bottom wave using the exact same header gradient */}
        <path
          d="M0,745 C440,685 920,735 1440,645 L1440,900 L0,900 Z"
          fill="url(#adminHeaderWaveGrad)"
          opacity="0.22"
        />
        <path
          d="M0,795 C520,750 980,780 1440,705 L1440,900 L0,900 Z"
          fill="url(#adminHeaderWaveGrad)"
          opacity="0.92"
        />
      </svg>

      {/* Admin Top Header */}
      <header
        style={{
          position: 'relative',
          zIndex: 2,
          background: 'linear-gradient(90deg, #720404 0%, #a91414 52%, #680303 100%)',
          color: '#ffffff',
          padding: '0.85rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          boxShadow: '0 6px 18px rgba(55, 4, 4, 0.24)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <img
            src="/bsitlogo.png"
            alt="BSIT Logo"
            style={{
              height: '44px',
              width: '44px',
              objectFit: 'contain',
              backgroundColor: 'transparent',
              filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35))'
            }}
          />
          <div>
            <div
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '1.6px',
                textTransform: 'uppercase',
                color: '#ffe4e4',
                textShadow: '0 1px 3px rgba(0, 0, 0, 0.25)'
              }}
            >
              PARSERS MERCHANDISE
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: "'Outfit', 'Montserrat', sans-serif",
                fontSize: '1.32rem',
                fontWeight: 700,
                letterSpacing: '0.6px',
                color: '#ffffff',
                textShadow: '0 2px 6px rgba(0, 0, 0, 0.28)'
              }}
            >
              Admin Inventory
            </h2>
          </div>
        </div>

        {/* Centered / Balanced Top Action Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap'
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              color: '#8f0b0b',
              padding: '0.42rem 0.9rem',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 800,
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.16)'
            }}
          >
            📦 {items.length} Items • {totalUnits} Units
          </div>

          <button
            type="button"
            onClick={handleOpenWalletModal}
            aria-label={
              pendingCount > 0
                ? `Wallet Requests (${pendingCount} pending)`
                : 'Wallet Requests'
            }
            className="admin-pill-btn"
            style={{
              position: 'relative',
              backgroundColor: '#ffffff',
              color: '#9e0e0e',
              border: 'none',
              padding: '0.45rem 1rem',
              borderRadius: '999px',
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.16)'
            }}
          >
            💳 Wallet Requests
            {pendingCount > 0 && (
              <span
                className="wallet-notif-badge"
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  transform: 'translate(35%, -35%)',
                  minWidth: '20px',
                  height: '20px',
                  padding: pendingCount > 9 ? '0 5px' : '0',
                  borderRadius: '999px',
                  backgroundColor: '#ff1e1e',
                  color: '#ffffff',
                  border: '2px solid #ffffff',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  lineHeight: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.35)',
                  pointerEvents: 'none'
                }}
              >
                {badgeText}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleExitAdminClick}
            className="admin-pill-btn"
            style={{
              background: 'linear-gradient(180deg, #c41616 0%, #7d0707 100%)',
              color: '#ffffff',
              border: '1.5px solid rgba(255, 255, 255, 0.5)',
              padding: '0.45rem 1rem',
              borderRadius: '999px',
              fontFamily: "'Montserrat', sans-serif",
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.2)'
            }}
          >
            Exit Admin X
          </button>
        </div>
      </header>

      {errorMessage && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            backgroundColor: '#fde8e8',
            color: '#8f0d0d',
            borderBottom: '1px solid #f5bcbc',
            padding: '0.65rem 1rem',
            textAlign: 'center',
            fontWeight: 700,
            fontSize: '0.86rem',
            flexShrink: 0
          }}
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            backgroundColor: '#eafaf1',
            color: '#1e6b3b',
            borderBottom: '1px solid #bce8cf',
            padding: '0.65rem 1rem',
            textAlign: 'center',
            fontWeight: 700,
            fontSize: '0.86rem',
            flexShrink: 0
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* Main Layout Grid */}
      <div
        className="no-scrollbar"
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'grid',
          gridTemplateColumns: 'minmax(300px, 1fr) minmax(380px, 2fr)',
          gap: '1.35rem',
          padding: '1.35rem 1.75rem',
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          boxSizing: 'border-box'
        }}
      >
        {/* Left Column: Add / Edit Form (Vertically Centered) */}
        <div
          className="no-scrollbar"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.97)',
            padding: '1.35rem',
            borderRadius: '18px',
            boxShadow: '0 10px 26px rgba(72, 5, 5, 0.1)',
            border: '1.5px solid #edd8d8',
            alignSelf: 'center',
            maxHeight: '100%',
            overflowY: 'auto',
            minWidth: 0
          }}
        >
          <h3
            style={{
              color: '#9e0f0f',
              margin: '0 0 0.95rem 0',
              paddingBottom: '0.55rem',
              borderBottom: '1.5px solid #f5e6e6',
              fontSize: '1.05rem',
              fontWeight: 800,
              textAlign: 'center'
            }}
          >
            {isEditing ? 'Edit Kiosk Item' : 'Add New Item'}
          </h3>

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#5c1414', marginBottom: '0.25rem' }}>
                Item Name:
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="e.g. Org Polo Shirt"
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#5c1414', marginBottom: '0.25rem' }}>
                  Category:
                </label>
                <select name="category" value={formData.category} onChange={handleChange} style={inputStyle}>
                  <option value="Shirts">Shirts</option>
                  <option value="Caps">Caps</option>
                  <option value="Lanyards">Lanyards</option>
                  <option value="Keychains">Keychains</option>
                  <option value="Bags">Bags</option>
                  <option value="Pins">Pins</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#5c1414', marginBottom: '0.25rem' }}>
                  Sub-Category:
                </label>
                <select
                  name="subCategory"
                  value={formData.subCategory}
                  onChange={handleChange}
                  disabled={currentSubCategories.length === 0}
                  style={{
                    ...inputStyle,
                    backgroundColor: currentSubCategories.length === 0 ? '#f4efef' : '#fff',
                    color: currentSubCategories.length === 0 ? '#8a7a7a' : '#1a1a1a',
                    cursor: currentSubCategories.length === 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  {currentSubCategories.length > 0 ? (
                    currentSubCategories.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))
                  ) : (
                    <option value="None">No Sub-Category</option>
                  )}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#5c1414', marginBottom: '0.25rem' }}>
                  Price (PHP):
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  required
                  placeholder="250.00"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#5c1414', marginBottom: '0.25rem' }}>
                  Stock Qty:
                </label>
                <input
                  type="number"
                  min="0"
                  name="stock"
                  value={formData.stock}
                  onChange={handleChange}
                  required
                  placeholder="50"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Upload Image Button Feature */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#5c1414', marginBottom: '0.25rem' }}>
                Product Image File:
              </label>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.15rem' }}>
                <input
                  type="file"
                  accept="image/*"
                  id="adminImageUpload"
                  style={{ display: 'none' }}
                  onChange={handleImageUpload}
                />
                <label
                  htmlFor="adminImageUpload"
                  style={{
                    flex: 1,
                    padding: '0.62rem 0.75rem',
                    backgroundColor: '#fff7f7',
                    border: '1.5px dashed #c78f8f',
                    borderRadius: '10px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: '#7a0909',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {formData.image ? '📁 Change Image File' : '📁 Upload Image File'}
                </label>
                {formData.image && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, image: '' }))}
                    style={{
                      padding: '0.62rem 0.85rem',
                      backgroundColor: '#c92a2a',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 700
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              {formData.image && (
                <div
                  style={{
                    marginTop: '0.55rem',
                    padding: '0.5rem',
                    border: '1px solid #ecd8d8',
                    borderRadius: '10px',
                    backgroundColor: '#fffafa',
                    textAlign: 'center'
                  }}
                >
                  <img
                    src={formData.image}
                    alt="Preview"
                    style={{ maxHeight: '90px', maxWidth: '100%', objectFit: 'contain' }}
                  />
                </div>
              )}
            </div>

            {/* Centered Form Action Buttons */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '0.6rem',
                marginTop: '0.45rem'
              }}
            >
              <button
                type="submit"
                disabled={saving}
                className="admin-primary-btn"
                style={{
                  minWidth: '150px',
                  padding: '0.8rem 1.35rem',
                  background: saving ? '#ccc' : 'linear-gradient(180deg, #b81414 0%, #850808 100%)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  boxShadow: saving ? 'none' : '0 5px 12px rgba(122, 9, 9, 0.25)',
                  textAlign: 'center'
                }}
              >
                {saving ? 'Saving...' : (isEditing ? 'Update Item' : 'Add Item')}
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={() => resetForm(true)}
                  style={{
                    padding: '0.8rem 1.15rem',
                    backgroundColor: '#efe5e5',
                    color: '#5c1414',
                    border: '1px solid #d4bebe',
                    borderRadius: '12px',
                    fontFamily: "'Montserrat', sans-serif",
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right Column: Inventory List Table (Stretches to Bottom, Hidden Scrollbar) */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.97)',
            padding: '1.35rem',
            borderRadius: '18px',
            boxShadow: '0 10px 26px rgba(72, 5, 5, 0.1)',
            border: '1.5px solid #edd8d8',
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            minHeight: 0,
            minWidth: 0,
            boxSizing: 'border-box'
          }}
        >
          <h3
            style={{
              color: '#9e0f0f',
              margin: '0 0 0.85rem 0',
              paddingBottom: '0.55rem',
              borderBottom: '1.5px solid #f5e6e6',
              fontSize: '1.05rem',
              fontWeight: 800,
              textAlign: 'center',
              flexShrink: 0
            }}
          >
            Existing Kiosk Inventory ({items.length})
          </h3>

          <div
            className="no-scrollbar"
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              overflowX: 'hidden',
              borderRadius: '12px',
              border: '1px solid #f0e0e0'
            }}
          >
            <table
              style={{
                width: '100%',
                tableLayout: 'fixed',
                borderCollapse: 'collapse',
                fontSize: '0.84rem'
              }}
            >
              <thead>
                <tr
                  style={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 1,
                    backgroundColor: '#fdf1f1',
                    color: '#7a0909',
                    textAlign: 'left',
                    borderBottom: '2px solid #e6c8c8'
                  }}
                >
                  <th style={{ width: '28%', padding: '0.65rem 0.6rem', fontWeight: 800 }}>Name</th>
                  <th style={{ width: '25%', padding: '0.65rem 0.6rem', fontWeight: 800 }}>Category</th>
                  <th style={{ width: '17%', padding: '0.65rem 0.6rem', fontWeight: 800 }}>Price</th>
                  <th style={{ width: '12%', padding: '0.65rem 0.5rem', fontWeight: 800, textAlign: 'center' }}>Stock</th>
                  <th style={{ width: '18%', padding: '0.65rem 0.5rem', fontWeight: 800, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const stockNum = Number(item.stock) || 0;
                  const isOut = stockNum === 0;
                  const isLow = stockNum > 0 && stockNum <= 5;

                  return (
                    <tr
                      key={item.id}
                      className="admin-table-row"
                      style={{ borderBottom: '1px solid #f3e6e6', transition: 'background-color 0.14s ease' }}
                    >
                      <td
                        style={{
                          padding: '0.62rem 0.6rem',
                          fontWeight: 700,
                          color: '#2b1212',
                          wordBreak: 'break-word'
                        }}
                      >
                        {item.name}
                      </td>
                      <td
                        style={{
                          padding: '0.62rem 0.6rem',
                          color: '#3b2424',
                          wordBreak: 'break-word'
                        }}
                      >
                        {item.category}{' '}
                        {item.subCategory && item.subCategory !== 'None' && (
                          <span style={{ fontSize: '0.74rem', color: '#7a5c5c', fontWeight: 600 }}>
                            ({item.subCategory})
                          </span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: '0.62rem 0.6rem',
                          fontWeight: 700,
                          color: '#8f0b0b',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        ₱{Number(item.price).toFixed(2)}
                      </td>
                      <td style={{ padding: '0.62rem 0.5rem', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '999px',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            backgroundColor: isOut ? '#fde8e8' : isLow ? '#fff4e0' : '#eafaf1',
                            color: isOut ? '#9e0f0f' : isLow ? '#8a5200' : '#1e6b3b'
                          }}
                        >
                          {item.stock}
                        </span>
                      </td>
                      <td style={{ padding: '0.62rem 0.5rem', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', justifyContent: 'center', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            aria-label={`Edit ${item.name}`}
                            title="Edit Item"
                            className="kiosk-icon-btn"
                            style={{
                              width: '34px',
                              height: '34px',
                              background: 'linear-gradient(180deg, #472020 0%, #260d0d 100%)',
                              color: '#ffffff',
                              border: '1px solid rgba(255, 255, 255, 0.25)',
                              borderRadius: '9px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: '0 3px 8px rgba(38, 13, 13, 0.22)'
                            }}
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            aria-label={`Delete ${item.name}`}
                            title="Delete Item"
                            className="kiosk-icon-btn"
                            style={{
                              width: '34px',
                              height: '34px',
                              background: 'linear-gradient(180deg, #d62828 0%, #990f0f 100%)',
                              color: '#ffffff',
                              border: '1px solid rgba(255, 255, 255, 0.25)',
                              borderRadius: '9px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: '0 3px 8px rgba(153, 15, 15, 0.25)'
                            }}
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              <line x1="10" y1="11" x2="10" y2="17" />
                              <line x1="14" y1="11" x2="14" y2="17" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {items.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '2.2rem', color: '#7a6565', fontWeight: 600 }}>
                      No items found in inventory. Add your first item on the left!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Floating Modal: Approve / Reject Top-Up & Withdraw Requests */}
      {showWalletModal && (
        <div
          onClick={() => setShowWalletModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            backgroundColor: 'rgba(35, 3, 3, 0.55)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            boxSizing: 'border-box'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '760px',
              maxHeight: '82vh',
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              border: '1.5px solid #e7d0d0',
              padding: '1.4rem',
              boxShadow: '0 20px 48px rgba(45, 5, 5, 0.32)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              boxSizing: 'border-box'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, color: '#9e0f0f', fontSize: '1.12rem', fontWeight: 800 }}>
                Wallet Top-Up &amp; Withdraw Verification
              </h3>
              <button
                type="button"
                onClick={() => setShowWalletModal(false)}
                aria-label="Close wallet requests modal"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: 'none',
                  background: 'linear-gradient(180deg, #b81414 0%, #850808 100%)',
                  color: '#fff',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            {/* Centered Filter & Refresh Controls */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '0.55rem',
                flexWrap: 'wrap'
              }}
            >
              <button
                type="button"
                onClick={() => handleChangeWalletFilter('pending')}
                style={{
                  padding: '0.45rem 0.95rem',
                  borderRadius: '999px',
                  border: '1.5px solid #a91b1b',
                  backgroundColor: walletFilter === 'pending' ? '#a91b1b' : '#fff',
                  color: walletFilter === 'pending' ? '#fff' : '#a91b1b',
                  fontFamily: "'Montserrat', sans-serif",
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                Pending Only {pendingCount > 0 ? `(${badgeText})` : ''}
              </button>
              <button
                type="button"
                onClick={() => handleChangeWalletFilter('all')}
                style={{
                  padding: '0.45rem 0.95rem',
                  borderRadius: '999px',
                  border: '1.5px solid #a91b1b',
                  backgroundColor: walletFilter === 'all' ? '#a91b1b' : '#fff',
                  color: walletFilter === 'all' ? '#fff' : '#a91b1b',
                  fontFamily: "'Montserrat', sans-serif",
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                All Requests
              </button>
              <button
                type="button"
                onClick={() => fetchWalletRequests(walletFilter)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '999px',
                  border: '1px solid #d4bebe',
                  backgroundColor: '#fff7f7',
                  color: '#5e1414',
                  fontFamily: "'Montserrat', sans-serif",
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                ↻ Refresh
              </button>
            </div>

            {walletError && (
              <div style={{ backgroundColor: '#fde8e8', color: '#9e0f0f', padding: '0.65rem 0.85rem', borderRadius: '10px', fontSize: '0.82rem', fontWeight: 700, textAlign: 'center' }}>
                {walletError}
              </div>
            )}

            {walletFeedback && (
              <div style={{ backgroundColor: '#eafaf1', color: '#1e6b3b', padding: '0.65rem 0.85rem', borderRadius: '10px', fontSize: '0.82rem', fontWeight: 700, textAlign: 'center' }}>
                {walletFeedback}
              </div>
            )}

            <div
              className="no-scrollbar"
              style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', border: '1px solid #edd8d8', borderRadius: '12px' }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fdf1f1', color: '#7a0909', textAlign: 'left', borderBottom: '2px solid #e6c8c8' }}>
                    <th style={{ padding: '0.65rem 0.7rem', fontWeight: 800 }}>ID</th>
                    <th style={{ padding: '0.65rem 0.7rem', fontWeight: 800 }}>School ID</th>
                    <th style={{ padding: '0.65rem 0.7rem', fontWeight: 800 }}>Type</th>
                    <th style={{ padding: '0.65rem 0.7rem', fontWeight: 800 }}>Amount</th>
                    <th style={{ padding: '0.65rem 0.7rem', fontWeight: 800 }}>Status</th>
                    <th style={{ padding: '0.65rem 0.7rem', fontWeight: 800, textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {walletLoading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '1.5rem', color: '#666' }}>
                        Loading wallet requests...
                      </td>
                    </tr>
                  ) : walletRequests.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '1.5rem', color: '#777' }}>
                        No {walletFilter === 'pending' ? 'pending ' : ''}wallet requests found.
                      </td>
                    </tr>
                  ) : (
                    walletRequests.map((req) => {
                      const statusLower = String(req.status || '').toLowerCase();
                      const isPending = statusLower === 'pending';
                      const isBusy = walletActionId === req.id;

                      return (
                        <tr key={req.id} style={{ borderBottom: '1px solid #f3e6e6' }}>
                          <td style={{ padding: '0.65rem 0.7rem' }}>#{req.id}</td>
                          <td style={{ padding: '0.65rem 0.7rem', fontWeight: 700 }}>{req.schoolId}</td>
                          <td style={{ padding: '0.65rem 0.7rem', textTransform: 'uppercase', fontWeight: 800, color: String(req.type).toLowerCase() === 'topup' ? '#1e6b3b' : '#9e0f0f' }}>
                            {req.type}
                          </td>
                          <td style={{ padding: '0.65rem 0.7rem', fontWeight: 700 }}>
                            ₱{Number(req.amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td style={{ padding: '0.65rem 0.7rem', textTransform: 'capitalize' }}>
                            {req.status}
                          </td>
                          <td style={{ padding: '0.65rem 0.7rem', textAlign: 'center' }}>
                            {isPending ? (
                              <div style={{ display: 'inline-flex', justifyContent: 'center', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleVerifyRequest(req, 'approve')}
                                  style={{
                                    padding: '0.35rem 0.7rem',
                                    backgroundColor: '#1e6b3b',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '7px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    cursor: isBusy ? 'not-allowed' : 'pointer'
                                  }}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleVerifyRequest(req, 'reject')}
                                  style={{
                                    padding: '0.35rem 0.7rem',
                                    backgroundColor: '#c92a2a',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '7px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    cursor: isBusy ? 'not-allowed' : 'pointer'
                                  }}
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ color: '#888', fontSize: '0.78rem' }}>Processed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '0.65rem 0.75rem',
  borderRadius: '10px',
  border: '1.5px solid #d9bcbc',
  backgroundColor: '#ffffff',
  color: '#1a1a1a',
  fontFamily: "'Montserrat', sans-serif",
  fontSize: '0.88rem',
  fontWeight: 500,
  outline: 'none',
  boxSizing: 'border-box'
};
