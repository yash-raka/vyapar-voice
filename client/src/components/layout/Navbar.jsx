import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Mic,
  LayoutDashboard,
  Package,
  LogOut,
  User,
  Menu,
  X,
  Receipt,
  Store,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useCartStore from '../../store/cartStore';
import api from '../../api/client';
import CartDrawer from '../shop/CartDrawer';
import ThemeToggle from '../common/ThemeToggle';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const cartItems = useCartStore((s) => s.items);
  const cartCount = cartItems.length;
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (_) {}
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const portalHome = !isAuthenticated
    ? '/'
    : user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'billing'
        ? '/voice-billing'
        : '/shop';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {user?.role === 'billing' ? (
            <div />
          ) : (
            <Link to={portalHome} className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-black shadow-sm">
                W
              </div>
              <div>
                <span className="font-extrabold text-gray-900 text-lg tracking-tight">WholeSale</span>
                <span className="font-extrabold text-orange-500 text-lg tracking-tight">Mart</span>
                {user?.role !== 'customer' && (
                  <span className="hidden sm:inline-block ml-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200">
                    + VoicePOS
                  </span>
                )}
              </div>
            </Link>
          )}

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {isAuthenticated && user?.role === 'customer' && (
              <>
                <Link
                  to="/shop"
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                    isActive('/shop') ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  Shop
                </Link>
                <Link
                  to="/orders"
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                    isActive('/orders') ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  My Orders
                </Link>
              </>
            )}

            {user?.role === 'billing' && (
              <>
                <Link
                  to="/voice-billing"
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                    isActive('/voice-billing')
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-orange-600 bg-orange-50 hover:bg-orange-100'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                  Voice POS
                </Link>
                <Link
                  to="/voice-bills"
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                    isActive('/voice-bills') ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Receipt className="w-4 h-4" />
                  POS Bills
                </Link>
              </>
            )}

            {user?.role === 'admin' && (
              <Link
                to="/admin/dashboard"
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                  location.pathname.startsWith('/admin')
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Admin Console
              </Link>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isAuthenticated && user?.role === 'customer' && (
              <button
                onClick={() => setCartOpen(true)}
                className="relative px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition"
                title="Open Cart & Proceed to Checkout"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Proceed to Checkout</span>
                {cartCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-white text-orange-600 text-[11px] font-extrabold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-gray-200">
                <div className="text-right leading-tight">
                  <p className="text-xs font-bold text-gray-900">{user.fullName}</p>
                  <p className="text-[11px] text-gray-500 uppercase font-semibold">{user.role}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-gray-500 hover:text-red-600 hover:bg-red-50 transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white shadow-sm transition"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-xl text-gray-700 hover:bg-gray-100"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-1.5">
            {isAuthenticated && user?.role === 'customer' && (
              <>
                <Link to="/shop" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-700 hover:bg-orange-50">
                  Shop Catalog
                </Link>
                <Link to="/orders" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-700 hover:bg-orange-50">
                  My Orders
                </Link>
              </>
            )}
            {user?.role === 'billing' && (
              <>
                <Link to="/voice-billing" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-orange-600 bg-orange-50">
                  AI Voice Billing POS
                </Link>
                <Link to="/voice-bills" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-700 hover:bg-orange-50">
                  POS Bills History
                </Link>
              </>
            )}
            {user?.role === 'admin' && (
              <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-900 bg-gray-100">
                Admin Dashboard
              </Link>
            )}
            {isAuthenticated ? (
              <button onClick={handleLogout} className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50">
                Logout ({user.fullName})
              </button>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-xl border border-gray-200 text-sm font-semibold">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-xl bg-orange-500 text-white text-sm font-semibold">
                  Register
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
