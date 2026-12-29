import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ShoppingBag } from 'lucide-react';
import api from '../api/client';
import { formatPrice } from '../utils/formatPrice';
import Navbar from '../components/layout/Navbar';

export default function OrderConfirmed() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data.order)).catch(() => {});
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black text-gray-900">Order Confirmed!</h1>
          {order && (
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-sm space-y-1">
              <p className="font-bold text-gray-900">Order #{order.orderNumber}</p>
              <p className="text-gray-600">Total: {formatPrice(order.pricing.totalAmount)}</p>
              <p className="text-xs text-amber-600 font-semibold">Payment verification pending</p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to={`/orders/${id}`}
              className="flex-1 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center justify-center gap-1.5"
            >
              Track Order
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/shop"
              className="flex-1 py-3 rounded-xl border border-gray-300 font-bold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
