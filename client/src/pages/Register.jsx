import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import Navbar from '../components/layout/Navbar';

export default function Register() {
  const [form, setForm] = useState({
    fullName: '',
    businessName: '',
    phone: '',
    email: '',
    password: '',
    city: '',
    pincode: '',
    gstNumber: '',
  });
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        fullName: form.fullName,
        businessName: form.businessName || `${form.fullName} Enterprises`,
        phone: form.phone,
        email: form.email || undefined,
        password: form.password,
        gstNumber: form.gstNumber || undefined,
        address: { city: form.city, pincode: form.pincode },
      });
      setAuth(res.data.user, res.data.accessToken);
      toast.success('Account created! Welcome to WholeSaleMart.');
      navigate('/shop');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-gray-200 shadow-xl p-8 space-y-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center mx-auto mb-3">
              <UserPlus className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-gray-900">Citizen &amp; Retailer Registration</h1>
            <p className="text-sm text-gray-500 mt-1">Order wholesale products at direct APMC rates</p>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Full Name *</label>
              <input type="text" required value={form.fullName} onChange={set('fullName')} placeholder="Rajesh Patil" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Shop / Business Name</label>
              <input type="text" value={form.businessName} onChange={set('businessName')} placeholder="Patil Kirana & General Stores" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Phone Number *</label>
              <input type="tel" required value={form.phone} onChange={set('phone')} placeholder="9876543210" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Email</label>
              <input type="email" value={form.email} onChange={set('email')} placeholder="rajesh@shop.com" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">City</label>
              <input type="text" value={form.city} onChange={set('city')} placeholder="Pune" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Pincode</label>
              <input type="text" value={form.pincode} onChange={set('pincode')} placeholder="411005" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Password *</label>
              <input type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="Minimum 6 characters" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <button type="submit" disabled={loading} className="sm:col-span-2 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-sm transition disabled:opacity-50">
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-orange-600 hover:underline">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
