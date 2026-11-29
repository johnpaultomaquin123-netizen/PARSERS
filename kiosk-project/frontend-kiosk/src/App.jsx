import axios from 'axios';
import { useEffect, useState } from 'react';
import './App.css';

import AuthScreen from './components/AuthScreen';
import CartView from './components/CartView';
import CatalogView from './components/CatalogView';
import LoginScreen from './components/LoginScreen';
import ProductModal from './components/ProductModal';
import ReceiptScreen from './components/ReceiptScreen';
import RegisterScreen from './components/RegisterScreen';
import RewardsScreen from './components/RewardsScreen';
import WelcomeScreen from './components/WelcomeScreen';

const API_BASE = 'http://localhost:5099/api';

// Reusable floating modal: dimmed backdrop + centered card + close (✕) button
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
        className="float-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width,
          height,
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          overflow: 'auto',
          // transform makes this card the container for any fixed/absolute children inside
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

export default function App() {
  const [screen, setScreen] = useState('idle'); // idle, auth, login, register, catalog, rewards, cart, receipt
  const [currentUser, setCurrentUser] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Catalog State
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Shirts');
  const [selectedSubCategory, setSelectedSubCategory] = useState('All');
  const [cart, setCart] = useState([]);

  // Modals & Drawers
  const [activeItem, setActiveItem] = useState(null);
  const [appliedDiscount, setAppliedDiscount] = useState(0);

  // Fetch Items on load
  useEffect(() => {
    axios.get(`${API_BASE}/kioskitems`)
      .then(res => setItems(res.data))
      .catch(err => console.error("Error fetching items:", err));
  }, []);

  const handleLogin = async (schoolId) => {
    try {
      const res = await axios.post(`${API_BASE}/students/login`, { schoolId });
      setCurrentUser(res.data);
      setErrorMessage('');
      setScreen('catalog');
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Login failed');
    }
  };

  const handleRegister = async (schoolId, birthDate) => {
    try {
      await axios.post(`${API_BASE}/students/register`, { schoolId, birthDate });
      setErrorMessage('');
      setScreen('login');
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Registration failed');
    }
  };

  const addToCart = (item, qty) => {
    const existing = cart.find(c => c.id === item.id);
    if (existing) {
      setCart(cart.map(c => c.id === item.id ? { ...c, quantity: c.quantity + qty } : c));
    } else {
      setCart([...cart, { ...item, quantity: qty }]);
    }
    setActiveItem(null);
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  // The catalog stays mounted behind the Rewards and Cart modals
  const showCatalog = screen === 'catalog' || screen === 'rewards' || screen === 'cart';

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
      `}</style>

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
          <WelcomeScreen onStart={() => setScreen('auth')} />
        )}

        {screen === 'auth' && (
          <AuthScreen
            onSelectMode={(mode) => setScreen(mode)}
            onBack={() => setScreen('idle')}
          />
        )}

        {screen === 'login' && (
          <LoginScreen
            onLogin={handleLogin}
            onBack={() => setScreen('auth')}
            errorMessage={errorMessage}
          />
        )}

        {screen === 'register' && (
          <RegisterScreen
            onRegister={handleRegister}
            onBack={() => setScreen('auth')}
            errorMessage={errorMessage}
          />
        )}

        {showCatalog && (
          <CatalogView
            items={items}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedSubCategory={selectedSubCategory}
            setSelectedSubCategory={setSelectedSubCategory}
            currentUser={currentUser}
            onOpenRewards={() => setScreen('rewards')}
            onSelectItem={(item) => setActiveItem(item)}
            onShowCart={() => setScreen('cart')}
            cartCount={cartCount}
          />
        )}

        {activeItem && (
          <ProductModal
            item={activeItem}
            onClose={() => setActiveItem(null)}
            onAddToCart={addToCart}
          />
        )}

        {/* Rewards: floating modal */}
        {screen === 'rewards' && (
          <FloatingModal onClose={() => setScreen('catalog')}>
            <RewardsScreen
              currentUser={currentUser}
              onRedeemDiscount={(amt) => { setAppliedDiscount(amt); setScreen('catalog'); }}
            />
          </FloatingModal>
        )}

        {/* Cart: floating modal */}
        {screen === 'cart' && (
          <FloatingModal
            onClose={() => setScreen('catalog')}
            width="min(94vw, 920px)"
            height="min(88vh, 720px)"
          >
            <CartView
              cart={cart}
              appliedDiscount={appliedDiscount}
              onBack={() => setScreen('catalog')}
              onCancelOrder={() => { setCart([]); setScreen('catalog'); }}
              onCheckout={() => setScreen('receipt')}
            />
          </FloatingModal>
        )}

        {screen === 'receipt' && (
          <ReceiptScreen
            onHome={() => { setCart([]); setAppliedDiscount(0); setScreen('idle'); }}
          />
        )}

      </div>
    </div>
  );
}