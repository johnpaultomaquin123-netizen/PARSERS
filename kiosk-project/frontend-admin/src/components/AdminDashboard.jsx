import React, { useState, useEffect } from 'react';
import axios from 'axios';

const INVENTORY_API_BASE = 'http://localhost:5099/api/inventory';
const WALLET_API_BASE = 'http://localhost:5099/api/wallet';

const SUB_CATEGORIES = {
  Shirts: ['Polo Shirts', 'T-Shirts', 'Jersey', 'Uniform'],
  Caps: [],
  Lanyards: [],
  Keychains: [],
  Bags: ['Tote Bag', 'Sling Bag', 'Backpack'],
  Pins: []
};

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

  // Wallet Requests Floating Modal State
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [walletRequests, setWalletRequests] = useState([]);
  const [walletFilter, setWalletFilter] = useState('pending'); // 'pending' | 'all'
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletActionId, setWalletActionId] = useState(null);
  const [walletFeedback, setWalletFeedback] = useState('');
  const [walletError, setWalletError] = useState('');

  // Fetch items on load
  const fetchItems = async () => {
    try {
      const res = await axios.get(`${INVENTORY_API_BASE}`);
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching items:', err);
      setErrorMessage('Failed to load items from server.');
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchWalletRequests = async (filterMode = walletFilter) => {
    setWalletLoading(true);
    setWalletError('');
    try {
      const url =
        filterMode === 'pending'
          ? `${WALLET_API_BASE}/requests?status=pending`
          : `${WALLET_API_BASE}/requests`;
      const res = await axios.get(url);
      setWalletRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching wallet requests:', err);
      setWalletError(
        err.response?.data?.message || 'Failed to load wallet requests from server.'
      );
    } finally {
      setWalletLoading(false);
    }
  };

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

  const handleVerifyRequest = async (requestId, decision) => {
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
    } catch (err) {
      setWalletError(
        err.response?.data?.message || `Failed to ${decision} wallet request.`
      );
    } finally {
      setWalletActionId(null);
    }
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

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    setErrorMessage('');
    setStatusMessage('');

    const parsedPrice = parseFloat(formData.price);
    const parsedStock = parseInt(formData.stock, 10);

    if (Number.isNaN(parsedPrice) || parsedPrice < 0 || Number.isNaN(parsedStock) || parsedStock < 0) {
      setErrorMessage('Price and Stock quantity must be valid non-negative numbers.');
      return;
    }

    const availableSubs = SUB_CATEGORIES[formData.category] || [];
    const normalizedSubCategory = availableSubs.length > 0 ? formData.subCategory : 'None';

    const payload = {
      name: formData.name.trim(),
      category: formData.category,
      subCategory: normalizedSubCategory,
      price: parsedPrice,
      stock: parsedStock,
      imageUrl: formData.image
    };

    setSaving(true);
    try {
      if (isEditing) {
        await axios.put(`${INVENTORY_API_BASE}/${formData.id}`, {
          id: formData.id,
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

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this kiosk item?')) {
      try {
        await axios.delete(`${INVENTORY_API_BASE}/${id}`);
        setStatusMessage('Item deleted.');
        fetchItems();
      } catch (err) {
        setErrorMessage(err.response?.data?.message || 'Failed to delete item.');
      }
    }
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

  return (
    <div style={{ width: '100%', height: '100%', backgroundColor: '#fdfbfb', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', overflow: 'hidden' }}>

      {/* Admin Top Header */}
      <div style={{ backgroundColor: '#a91b1b', color: '#fff', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '800' }}>PARSERS MERCHANDISE - Admin Inventory</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            type="button"
            onClick={handleOpenWalletModal}
            style={{ backgroundColor: '#fff', color: '#a91b1b', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            💳 Wallet Requests
          </button>
          <button
            type="button"
            onClick={onLogout}
            style={{ backgroundColor: '#fff', color: '#a91b1b', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            Exit Admin X
          </button>
        </div>
      </div>

      {errorMessage && (
        <div style={{ backgroundColor: '#f9dede', color: '#a91b1b', padding: '0.8rem', textAlign: 'center', fontWeight: 'bold' }}>
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div style={{ backgroundColor: '#eafaf1', color: '#1e6b3b', padding: '0.7rem', textAlign: 'center', fontWeight: 'bold' }}>
          {statusMessage}
        </div>
      )}

      {/* Main Layout Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', padding: '1.5rem', flex: 1, overflowY: 'auto' }}>

        {/* Left Column: Add / Edit Form */}
        <div style={{ backgroundColor: '#fff', padding: '1.2rem', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #eee' }}>
          <h3 style={{ color: '#a91b1b', marginTop: 0 }}>{isEditing ? 'Edit Kiosk Item' : 'Add New Item'}</h3>

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#444' }}>Item Name:</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Org Polo Shirt" style={inputStyle} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#444' }}>Category:</label>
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
                <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#444' }}>Sub-Category:</label>
                <select
                  name="subCategory"
                  value={formData.subCategory}
                  onChange={handleChange}
                  disabled={currentSubCategories.length === 0}
                  style={{
                    ...inputStyle,
                    backgroundColor: currentSubCategories.length === 0 ? '#f2f2f2' : '#fff',
                    color: currentSubCategories.length === 0 ? '#888' : '#000',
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#444' }}>Price (PHP):</label>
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
                <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#444' }}>Stock Qty:</label>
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
              <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#444' }}>Product Image File:</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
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
                    padding: '0.6rem',
                    backgroundColor: '#f5f5f5',
                    border: '1px solid #ccc',
                    borderRadius: '6px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: 'bold',
                    color: '#333',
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
                    style={{ padding: '0.6rem 0.8rem', backgroundColor: '#d9534f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}
                  >
                    Remove
                  </button>
                )}
              </div>
              {formData.image && (
                <div style={{ marginTop: '0.5rem', padding: '0.4rem', border: '1px solid #eee', borderRadius: '6px', backgroundColor: '#fafafa', textAlign: 'center' }}>
                  <img
                    src={formData.image}
                    alt="Preview"
                    style={{ maxHeight: '90px', maxWidth: '100%', objectFit: 'contain' }}
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  flex: 1,
                  padding: '0.8rem',
                  backgroundColor: saving ? '#ccc' : '#a91b1b',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  cursor: saving ? 'not-allowed' : 'pointer'
                }}
              >
                {saving ? 'Saving...' : (isEditing ? 'Update Item' : 'Add Item')}
              </button>
              {isEditing && (
                <button type="button" onClick={() => resetForm(true)} style={{ padding: '0.8rem', backgroundColor: '#ccc', color: '#333', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right Column: Inventory List Table */}
        <div style={{ backgroundColor: '#fff', padding: '1.2rem', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #eee', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ color: '#a91b1b', marginTop: 0 }}>Existing Kiosk Inventory ({items.length})</h3>

          <div style={{ flex: 1, overflowY: 'auto', maxHeight: '520px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left', borderBottom: '2px solid #ddd' }}>
                  <th style={{ padding: '0.6rem' }}>Name</th>
                  <th style={{ padding: '0.6rem' }}>Category</th>
                  <th style={{ padding: '0.6rem' }}>Price</th>
                  <th style={{ padding: '0.6rem' }}>Stock</th>
                  <th style={{ padding: '0.6rem', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '0.6rem', fontWeight: 'bold' }}>{item.name}</td>
                    <td style={{ padding: '0.6rem' }}>
                      {item.category}{' '}
                      {item.subCategory && item.subCategory !== 'None' && (
                        <span style={{ fontSize: '0.75rem', color: '#777' }}>({item.subCategory})</span>
                      )}
                    </td>
                    <td style={{ padding: '0.6rem' }}>PHP {Number(item.price).toFixed(2)}</td>
                    <td style={{ padding: '0.6rem' }}>{item.stock}</td>
                    <td style={{ padding: '0.6rem', textAlign: 'center' }}>
                      <button onClick={() => handleEdit(item)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem', marginRight: '4px' }}>Edit</button>
                      <button onClick={() => handleDelete(item.id)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#d9534f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>Delete</button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: '#777' }}>No items found in inventory. Add your first item on the left!</td>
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
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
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
              borderRadius: '16px',
              padding: '1.35rem',
              boxShadow: '0 20px 48px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              boxSizing: 'border-box'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, color: '#a91b1b', fontSize: '1.15rem', fontWeight: '800' }}>
                Wallet Top-Up & Withdraw Verification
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
                  backgroundColor: '#a91b1b',
                  color: '#fff',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => handleChangeWalletFilter('pending')}
                  style={{
                    padding: '0.42rem 0.9rem',
                    borderRadius: '6px',
                    border: '1px solid #a91b1b',
                    backgroundColor: walletFilter === 'pending' ? '#a91b1b' : '#fff',
                    color: walletFilter === 'pending' ? '#fff' : '#a91b1b',
                    fontWeight: 'bold',
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  Pending Only
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeWalletFilter('all')}
                  style={{
                    padding: '0.42rem 0.9rem',
                    borderRadius: '6px',
                    border: '1px solid #a91b1b',
                    backgroundColor: walletFilter === 'all' ? '#a91b1b' : '#fff',
                    color: walletFilter === 'all' ? '#fff' : '#a91b1b',
                    fontWeight: 'bold',
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  All Requests
                </button>
              </div>

              <button
                type="button"
                onClick={() => fetchWalletRequests(walletFilter)}
                style={{
                  padding: '0.42rem 0.85rem',
                  borderRadius: '6px',
                  border: '1px solid #ccc',
                  backgroundColor: '#f5f5f5',
                  color: '#333',
                  fontWeight: 'bold',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                ↻ Refresh
              </button>
            </div>

            {walletError && (
              <div style={{ backgroundColor: '#f9dede', color: '#a91b1b', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 'bold' }}>
                {walletError}
              </div>
            )}

            {walletFeedback && (
              <div style={{ backgroundColor: '#eafaf1', color: '#1e6b3b', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 'bold' }}>
                {walletFeedback}
              </div>
            )}

            <div style={{ flex: 1, overflowY: 'auto', border: '1px solid #eee', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left', borderBottom: '2px solid #ddd' }}>
                    <th style={{ padding: '0.6rem' }}>ID</th>
                    <th style={{ padding: '0.6rem' }}>School ID</th>
                    <th style={{ padding: '0.6rem' }}>Type</th>
                    <th style={{ padding: '0.6rem' }}>Amount</th>
                    <th style={{ padding: '0.6rem' }}>Status</th>
                    <th style={{ padding: '0.6rem', textAlign: 'center' }}>Action</th>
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
                        <tr key={req.id} style={{ borderBottom: '1px solid #eee' }}>
                          <td style={{ padding: '0.6rem' }}>#{req.id}</td>
                          <td style={{ padding: '0.6rem', fontWeight: 'bold' }}>{req.schoolId}</td>
                          <td style={{ padding: '0.6rem', textTransform: 'uppercase', fontWeight: 'bold', color: String(req.type).toLowerCase() === 'topup' ? '#1e6b3b' : '#a91b1b' }}>
                            {req.type}
                          </td>
                          <td style={{ padding: '0.6rem', fontWeight: 'bold' }}>
                            ₱{Number(req.amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td style={{ padding: '0.6rem', textTransform: 'capitalize' }}>
                            {req.status}
                          </td>
                          <td style={{ padding: '0.6rem', textAlign: 'center' }}>
                            {isPending ? (
                              <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleVerifyRequest(req.id, 'approve')}
                                  style={{
                                    padding: '0.32rem 0.65rem',
                                    backgroundColor: '#1e6b3b',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '4px',
                                    fontSize: '0.78rem',
                                    fontWeight: 'bold',
                                    cursor: isBusy ? 'not-allowed' : 'pointer'
                                  }}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleVerifyRequest(req.id, 'reject')}
                                  style={{
                                    padding: '0.32rem 0.65rem',
                                    backgroundColor: '#d9534f',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '4px',
                                    fontSize: '0.78rem',
                                    fontWeight: 'bold',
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
  padding: '0.6rem',
  borderRadius: '6px',
  border: '1px solid #ccc',
  fontSize: '0.9rem',
  outline: 'none',
  boxSizing: 'border-box'
};