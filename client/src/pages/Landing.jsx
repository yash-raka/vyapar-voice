import React from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  ShoppingBag,
  ShieldCheck,
  Printer,
  TrendingUp,
  Languages,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import useAuthStore from '../store/authStore';

export default function Landing() {
  const { user, isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-900 to-orange-950 text-white py-20 px-4">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-xs font-bold">
              <Mic className="w-3.5 h-3.5" />
              MERN Stack • Multilingual AI Voice POS + B2B E-Commerce
            </div>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
              Wholesale Ordering &amp;{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">
                AI Voice Billing
              </span>{' '}
              in One Platform
            </h1>
            <p className="text-gray-300 text-lg max-w-xl leading-relaxed">
              Citizens and retail shopkeepers order bulk goods online with live tracking, while counter staff generate thermal bills hands-free in Marathi, Hindi, and English.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/shop"
                className="px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center gap-2 shadow-lg transition"
              >
                <ShoppingBag className="w-5 h-5" />
                Browse Wholesale Shop
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={isAuthenticated && (user?.role === 'billing' || user?.role === 'admin') ? '/voice-billing' : '/login'}
                className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold flex items-center gap-2 transition"
              >
                <Mic className="w-5 h-5 text-orange-400" />
                Launch Voice Billing POS
              </Link>
            </div>
          </div>

          {/* Right Feature Card */}
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 className="font-extrabold text-xl text-white">Three Unified Portals</h2>
            <div className="space-y-3.5">
              <Link
                to="/login"
                className="block p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-orange-300">1. Citizen / Retailer Storefront</span>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
                <p className="text-xs text-gray-300 mt-1">
                  Browse 30+ wholesale categories, MOQ cart, UPI payment proof &amp; live Socket.IO order tracking.
                </p>
              </Link>

              <Link
                to="/login"
                className="block p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300">2. Counter Voice Billing POS</span>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
                <p className="text-xs text-gray-300 mt-1">
                  Speak “कांदा 5 किलो” or “tandul 2 bag” — Levenshtein fuzzy matching, unit conversion &amp; 42-col thermal print.
                </p>
              </Link>

              <Link
                to="/admin-login"
                className="block p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-300">3. Admin Control Center</span>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
                <p className="text-xs text-gray-300 mt-1">
                  Unified revenue dashboard, bulk CSV/JSON inventory import, multilingual alias editor &amp; voice analytics.
                </p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-black text-gray-900">Built for Modern Wholesale Operations</h2>
          <p className="text-gray-500 mt-2">
            Combining B2B e-commerce with real-time multilingual voice recognition on a single MongoDB database.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Languages,
              title: 'Marathi, Hindi & English Voice',
              desc: 'Web Speech API with continuous listening, Devanagari & Romanized number/unit parsing, and voice commands.',
            },
            {
              icon: CheckCircle2,
              title: 'Levenshtein Fuzzy Matching',
              desc: 'Matches spoken aliases even with accent variations, and shows interactive disambiguation cards when close.',
            },
            {
              icon: ShoppingBag,
              title: 'B2B Storefront & MOQ Cart',
              desc: 'Wholesale pricing, MRP comparison, minimum order quantities, and instant cart drawer.',
            },
            {
              icon: Printer,
              title: '42-Col Thermal Receipt Print',
              desc: 'Server-formatted thermal receipts with GST, discount, INR formatting, and instant browser print.',
            },
            {
              icon: TrendingUp,
              title: 'Real-Time Socket.IO & Analytics',
              desc: 'Live order notifications for admins, live order status updates for citizens, and voice match-rate analytics.',
            },
            {
              icon: ShieldCheck,
              title: 'Role-Based JWT Security',
              desc: 'Separate protected workflows for Citizens, Billing Operators, and Administrators.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs hover:shadow-md transition">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-gray-900 text-lg">{f.title}</h3>
                <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
