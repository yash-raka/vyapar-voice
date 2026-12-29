import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { formatPrice, formatDateTime } from '../utils/formatPrice';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../utils/constants';
import Navbar from '../components/layout/Navbar';
import ConfirmModal from '../components/common/ConfirmModal';

export default function OrdersList() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.put(`/orders/${cancelTarget._id}/cancel`);
      setOrders((prev) => prev.map((o) => (o._id === cancelTarget._id ? res.data.order : o)));
      setCancelTarget(null);
      toast.success(`Order ${cancelTarget.orderNumber} cancelled`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    api
      .get('/orders/my-orders')
      .then((r) => setOrders(r.data.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-gray-900">My Wholesale Orders</h1>
            <p className="text-sm text-gray-500">Track deliveries and payment status</p>
          </div>
          <Link to="/shop" className="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-bold">
            + New Order
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-gray-200 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="font-bold text-gray-800">No orders yet</p>
            <Link to="/shop" className="text-orange-600 font-bold text-sm mt-2 inline-block">
              Browse Wholesale Catalog →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const os = ORDER_STATUS_META[o.orderStatus] || { label: o.orderStatus, color: 'bg-gray-100 text-gray-700' };
              const ps = PAYMENT_STATUS_META[o.paymentStatus] || { label: o.paymentStatus, color: 'bg-gray-100 text-gray-700' };
              return (
                <div
                  key={o._id}
                  className="bg-white rounded-2xl border border-gray-200 p-5 hover:border-orange-400 hover:shadow-sm transition flex flex-wrap items-center justify-between gap-3"
                >
                  <Link to={`/orders/${o._id}`} className="flex-1 min-w-0">
                    <p className="font-extrabold text-gray-900">{o.orderNumber}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatDateTime(o.createdAt)} • {o.items?.length || 0} items
                    </p>
                  </Link>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${ps.color}`}>{ps.label}</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${os.color}`}>{os.label}</span>
                    <span className="font-black text-gray-900 ml-2">{formatPrice(o.pricing?.totalAmount)}</span>
                    {!['delivered', 'cancelled'].includes(o.orderStatus) && (
                      <button
                        onClick={() => setCancelTarget(o)}
                        className="px-2.5 py-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                    <Link to={`/orders/${o._id}`} className="p-1 text-gray-400 hover:text-orange-500">
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Order"
        message="Please confirm that you want to cancel this order"
        itemLabel={cancelTarget?.orderNumber}
        confirmText="Confirm Cancel"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
