import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  Receipt,
  Mic,
  AlertTriangle,
  ArrowRight,
  Package,
} from 'lucide-react';
import api from '../../api/client';
import { formatPrice, formatDateTime } from '../../utils/formatPrice';
import { ORDER_STATUS_META } from '../../utils/constants';
import AdminLayout from '../../components/layout/AdminLayout';

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/admin/dashboard').then((r) => setData(r.data)).catch(() => {});
  }, []);

  const stats = data?.stats || {};

  return (
    <AdminLayout
      title="Unified Operations Dashboard"
      subtitle="Real-time overview of WholeSaleMart B2B Orders & Voice POS Analytics"
    >
      <div className="space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase">
              <span>Combined Revenue</span>
              <IndianRupee className="w-4 h-4 text-orange-500" />
            </div>
            <p className="text-2xl font-black text-gray-900 mt-2">{formatPrice(stats.totalRevenue)}</p>
            <p className="text-xs text-gray-500 mt-1">
              Web: {formatPrice(stats.orderRevenue)} • POS: {formatPrice(stats.posRevenue)}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase">
              <span>B2B Web Orders</span>
              <ShoppingCart className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-2xl font-black text-gray-900 mt-2">{stats.totalOrders ?? 0}</p>
            <p className="text-xs text-amber-600 font-semibold mt-1">
              {stats.pendingVerifications ?? 0} pending payment verification
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase">
              <span>Voice POS Bills</span>
              <Receipt className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-black text-gray-900 mt-2">{stats.totalBills ?? 0}</p>
            <p className="text-xs text-gray-500 mt-1">{stats.todayBillsCount ?? 0} generated today</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase">
              <span>Voice NLP Accuracy</span>
              <Mic className="w-4 h-4 text-purple-500" />
            </div>
            <p className="text-2xl font-black text-gray-900 mt-2">{stats.voiceMatchRate ?? 100}%</p>
            <p className="text-xs text-gray-500 mt-1">{stats.totalVoiceLogs ?? 0} transcripts logged</p>
          </div>
        </div>

        {/* Recent Orders & Recent POS Bills */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-gray-900">Recent B2B Orders</h2>
              <Link to="/admin/orders" className="text-xs font-bold text-orange-600 flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-gray-100">
              {(data?.recentOrders || []).length === 0 ? (
                <p className="text-sm text-gray-400 py-6 text-center">No B2B orders yet</p>
              ) : (
                data.recentOrders.map((o) => {
                  const os = ORDER_STATUS_META[o.orderStatus] || { label: o.orderStatus, color: 'bg-gray-100' };
                  return (
                    <Link key={o._id} to={`/admin/orders/${o._id}`} className="py-3 flex items-center justify-between hover:bg-gray-50 px-2 rounded-xl">
                      <div>
                        <p className="font-bold text-sm text-gray-900">{o.orderNumber}</p>
                        <p className="text-xs text-gray-500">{o.customer?.businessName || o.customer?.fullName}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm">{formatPrice(o.pricing?.totalAmount)}</p>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${os.color}`}>{os.label}</span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-gray-900">Recent Voice POS Bills</h2>
              <Link to="/admin/pos-bills" className="text-xs font-bold text-orange-600 flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-gray-100">
              {(data?.recentBills || []).length === 0 ? (
                <p className="text-sm text-gray-400 py-6 text-center">No POS bills yet</p>
              ) : (
                data.recentBills.map((b) => (
                  <div key={b._id} className="py-3 flex items-center justify-between px-2">
                    <div>
                      <p className="font-bold text-sm text-gray-900">{b.billNumber}</p>
                      <p className="text-xs text-gray-500">{b.customerName} • {formatDateTime(b.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm text-emerald-700">{formatPrice(b.total)}</p>
                      <p className="text-[10px] font-bold uppercase text-gray-400">{b.paymentMethod}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Low Stock Alert */}
        {(data?.lowStockProducts || []).length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-amber-800 font-extrabold text-sm mb-3">
              <AlertTriangle className="w-4 h-4" />
              Low Stock Alerts ({data.lowStockProducts.length})
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
              {data.lowStockProducts.map((p) => (
                <Link
                  key={p._id}
                  to={`/admin/products/${p._id}/edit`}
                  className="bg-white p-3 rounded-xl border border-amber-200 hover:border-orange-500 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-gray-900 truncate">{p.name}</p>
                    <p className="text-[11px] text-red-600 font-semibold">Only {p.stock} {p.unit} left</p>
                  </div>
                  <Package className="w-4 h-4 text-amber-500 shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
