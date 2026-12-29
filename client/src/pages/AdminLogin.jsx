import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import ThemeToggle from '../components/common/ThemeToggle';

export default function AdminLogin() {
  const [identifier, setIdentifier] = useState('admin@mystore.com');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        identifier,
        password,
        requiredRole: 'admin',
      });
      setAuth(res.data.user, res.data.accessToken);
      toast.success('Admin access granted');
      navigate('/admin/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gray-900 text-orange-400 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-gray-900">Admin Portal</h1>
          <p className="text-sm text-gray-500 mt-1">WholeSaleMart &amp; VoicePOS Control Center</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Admin Email or Username</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin@123456"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold transition disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Enter Admin Console'}
          </button>
        </form>

        <div className="text-center text-xs text-gray-500">
          Default seed: <code>admin@mystore.com</code> / <code>Admin@123456</code>
          <div className="mt-2">
            <Link to="/login" className="text-orange-600 font-bold hover:underline">
              ← Back to Standard Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
