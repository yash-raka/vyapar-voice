import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogIn,
  ShieldCheck,
  Mic,
  ShoppingBag,
  User,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import Navbar from '../components/layout/Navbar';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const submitLogin = async (idVal, pwVal) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { identifier: idVal, password: pwVal });
      const { user, accessToken } = res.data;
      setAuth(user, accessToken);
      toast.success(`Welcome back, ${user.fullName}!`);
      if (user.role === 'admin') navigate('/admin/dashboard');
      else if (user.role === 'billing') navigate('/voice-billing');
      else navigate('/shop');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitLogin(identifier, password);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col relative overflow-hidden">
      <Navbar />

      {/* Decorative Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-orange-500/15 blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-amber-500/15 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-orange-600/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-5xl grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Showcase Panel */}
          <div className="lg:col-span-6 space-y-6 hidden lg:block pr-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-600 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              MERN Stack • Unified Wholesale &amp; AI VoicePOS
            </div>

            <h1 className="text-4xl font-black text-gray-900 leading-tight tracking-tight">
              One Sign-In.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">
                Three Unified Portals.
              </span>
            </h1>

            <p className="text-gray-600 text-base leading-relaxed">
              Access your dedicated workspace—whether you are ordering wholesale goods, billing customers hands-free by voice, or managing operations.
            </p>

            <div className="space-y-3 pt-2">
              {[
                {
                  icon: ShoppingBag,
                  color: 'text-orange-600 bg-orange-50 border-orange-200',
                  title: 'Citizen & Retailer Storefront',
                  desc: 'MOQ bulk ordering, live Socket.IO tracking & instant checkout.',
                },
                {
                  icon: Mic,
                  color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
                  title: 'Counter Voice Billing POS',
                  desc: 'Marathi, Hindi & English speech billing with 42-col thermal print.',
                },
                {
                  icon: ShieldCheck,
                  color: 'text-sky-600 bg-sky-50 border-sky-200',
                  title: 'Admin Control Center',
                  desc: 'Unified revenue analytics, bulk CSV/JSON import & staff control.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-white/80 backdrop-blur border border-gray-200 rounded-2xl p-4 flex items-start gap-3.5 shadow-xs"
                  >
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
                        {item.title}
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Sign-In Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200 shadow-2xl p-7 sm:p-8 space-y-6">
              <div className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center mx-auto mb-3 shadow-lg shadow-orange-500/25">
                  <LogIn className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">Welcome Back</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Sign in to Citizen, Voice POS, or Admin portal
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                    Email, Phone, or Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="customer@mystore.com or billing"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none text-sm transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none text-sm transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {loading ? 'Signing in...' : 'Sign In to Portal'}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              {/* Quick Demo Accounts */}
              <div className="pt-4 border-t border-gray-100 space-y-2.5">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider text-center">
                  Quick Demo Login
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => submitLogin('customer@mystore.com', 'cust123')}
                    className="group p-3 rounded-2xl border border-gray-200 hover:border-orange-500 hover:bg-orange-50/70 text-center transition hover:-translate-y-0.5"
                  >
                    <ShoppingBag className="w-5 h-5 text-orange-500 mx-auto mb-1 group-hover:scale-110 transition" />
                    <span className="block text-xs font-bold text-gray-800">Citizen</span>
                    <span className="block text-[10px] text-gray-400">Shop Portal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => submitLogin('billing', 'bill123')}
                    className="group p-3 rounded-2xl border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/70 text-center transition hover:-translate-y-0.5"
                  >
                    <Mic className="w-5 h-5 text-emerald-600 mx-auto mb-1 group-hover:scale-110 transition" />
                    <span className="block text-xs font-bold text-gray-800">Voice POS</span>
                    <span className="block text-[10px] text-gray-400">Billing Staff</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => submitLogin('admin', 'Admin@123456')}
                    className="group p-3 rounded-2xl border border-gray-200 hover:border-gray-900 hover:bg-gray-100 text-center transition hover:-translate-y-0.5"
                  >
                    <ShieldCheck className="w-5 h-5 text-gray-800 mx-auto mb-1 group-hover:scale-110 transition" />
                    <span className="block text-xs font-bold text-gray-800">Admin</span>
                    <span className="block text-[10px] text-gray-400">Management</span>
                  </button>
                </div>
              </div>

              <p className="text-center text-sm text-gray-600">
                New retailer or citizen?{' '}
                <Link to="/register" className="font-bold text-orange-600 hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
