import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import useAuthStore from './store/authStore';
import useThemeStore from './store/themeStore';

// Public & Auth
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';

// Customer / Citizen Storefront
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Checkout from './pages/Checkout';
import Payment from './pages/Payment';
import OrderConfirmed from './pages/OrderConfirmed';
import OrdersList from './pages/OrdersList';
import OrderDetail from './pages/OrderDetail';

// Voice Billing POS
import VoiceBillingPOS from './pages/VoiceBillingPOS';
import VoiceBillsHistory from './pages/VoiceBillsHistory';

// Admin Console
import AdminDashboard from './pages/admin/Dashboard';
import AdminProducts from './pages/admin/Products';
import ProductForm from './pages/admin/ProductForm';
import AdminOrders from './pages/admin/Orders';
import AdminOrderDetail from './pages/admin/OrderDetail';
import VoiceAnalytics from './pages/admin/VoiceAnalytics';
import AdminUsers from './pages/admin/Users';
import AdminSettings from './pages/admin/Settings';
import AdminPOSBills from './pages/admin/POSBills';

// Guards
import ProtectedRoute, { AdminRoute, BillingRoute } from './components/common/ProtectedRoute';

function AdminSocketListener() {
  const { user } = useAuthStore();

  useEffect(() => {
    if (user?.role !== 'admin') return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      withCredentials: true,
    });

    socket.on('connect', () => socket.emit('join_admin_room'));

    socket.on('new_order', ({ orderNumber, customerName, totalAmount }) => {
      toast.success(`New B2B Order ${orderNumber} from ${customerName} (₹${totalAmount})`, {
        duration: 5000,
      });
    });

    socket.on('new_bill', ({ billNumber, customerName, total }) => {
      toast.success(`Voice POS Bill ${billNumber} (${customerName}) — ₹${total}`, {
        duration: 4000,
      });
    });

    return () => socket.disconnect();
  }, [user?.role]);

  return null;
}

function HomeOrPortalRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (isAuthenticated && user) {
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'billing') return <Navigate to="/voice-billing" replace />;
    return <Navigate to="/shop" replace />;
  }
  return <Landing />;
}

export default function App() {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <BrowserRouter>
      <AdminSocketListener />
      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: '12px', fontFamily: 'Inter, sans-serif', fontSize: '14px' },
        }}
      />
      <Routes>
        {/* Public & Auth */}
        <Route path="/" element={<HomeOrPortalRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin-login" element={<AdminLogin />} />

        {/* Storefront (Public browse + Protected checkout/orders) */}
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:slug" element={<ProductDetail />} />
        <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="/checkout/payment" element={<ProtectedRoute><Payment /></ProtectedRoute>} />
        <Route path="/order-confirmed/:id" element={<ProtectedRoute><OrderConfirmed /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><OrdersList /></ProtectedRoute>} />
        <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />

        {/* Voice Billing POS (Billing Staff Portal Only) */}
        <Route path="/voice-billing" element={<ProtectedRoute roles={['billing']}><VoiceBillingPOS /></ProtectedRoute>} />
        <Route path="/voice-bills" element={<ProtectedRoute roles={['billing']}><VoiceBillsHistory /></ProtectedRoute>} />

        {/* Admin Console */}
        <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
        <Route path="/admin/products/new" element={<AdminRoute><ProductForm /></AdminRoute>} />
        <Route path="/admin/products/:id/edit" element={<AdminRoute><ProductForm /></AdminRoute>} />
        <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
        <Route path="/admin/orders/:id" element={<AdminRoute><AdminOrderDetail /></AdminRoute>} />
        <Route path="/admin/pos-bills" element={<AdminRoute><AdminPOSBills /></AdminRoute>} />
        <Route path="/admin/voice-analytics" element={<AdminRoute><VoiceAnalytics /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
        <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
