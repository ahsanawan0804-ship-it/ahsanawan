// ---------------------------------------------------------------------------
// AppContext keeps the three things every page needs:
//   1. The logged in user (customer or admin)
//   2. The shopping cart (saved in localStorage so it survives page refresh)
//   3. A small popup message (toast)
// ---------------------------------------------------------------------------
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../api.js';

const AppContext = createContext(null);
const CART_KEY = 'rfh_cart';

function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [cart, setCart] = useState(readCart);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // storage full or blocked - cart still works for this page
    }
  }, [cart]);

  const showToast = useCallback((text, type = 'success') => {
    setToast({ text, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // On first load, ask the server who is logged in (if a token is saved).
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!getToken()) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await api('/auth/me');
        if (alive) setUser(res.user);
      } catch {
        setToken('');
      } finally {
        if (alive) setCheckingAuth(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // ---- auth actions ----
  async function login(email, password) {
    const res = await api('/auth/login', { method: 'POST', body: { email, password }, token: '' });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function adminLogin(email, password) {
    const res = await api('/auth/admin/login', { method: 'POST', body: { email, password }, token: '' });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function register(payload) {
    const res = await api('/auth/register', { method: 'POST', body: payload, token: '' });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // even if the server call fails, forget the local token
    }
    setToken('');
    setUser(null);
  }

  async function refreshUser() {
    const res = await api('/auth/me');
    setUser(res.user);
    return res.user;
  }

  // ---- cart actions ----
  const addToCart = useCallback((food, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.foodId === food.id);
      if (existing) {
        return prev.map((i) =>
          i.foodId === food.id ? { ...i, quantity: Math.min(50, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          foodId: food.id,
          name: food.name,
          price: food.price,
          image: food.image,
          categorySlug: food.categorySlug,
          quantity
        }
      ];
    });
  }, []);

  const removeFromCart = useCallback((foodId) => {
    setCart((prev) => prev.filter((i) => i.foodId !== foodId));
  }, []);

  const changeQuantity = useCallback((foodId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.foodId === foodId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
        .map((i) => ({ ...i, quantity: Math.min(50, i.quantity) }))
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const value = useMemo(() => {
    const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
    const cartSubtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return {
      user,
      checkingAuth,
      login,
      adminLogin,
      register,
      logout,
      refreshUser,
      setUser,
      cart,
      cartCount,
      cartSubtotal,
      addToCart,
      removeFromCart,
      changeQuantity,
      clearCart,
      toast,
      showToast
    };
  }, [user, checkingAuth, cart, toast, showToast, addToCart, removeFromCart, changeQuantity, clearCart]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
