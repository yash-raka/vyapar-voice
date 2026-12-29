import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import useCartStore from '../store/cartStore';
import { formatPrice } from '../utils/formatPrice';
import Navbar from '../components/layout/Navbar';

export default function Checkout() {
  const { user } = useAuthStore();
  const { items, getTotals, clearCart } = useCartStore();
  const { subtotal } = getTotals();
  const navigate = useNavigate();

  const [gstPct, setGstPct] = useState(5);
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({
    businessName: user?.businessName || '',
    contactPerson: user?.fullName || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    area: user?.address?.area || '',
    city: user?.address?.city || '',
    pincode: user?.address?.pincode || '',
  });

  useEffect(() => {
    api
      .get('/admin/settings/public')
      .then((res) => setGstPct(res.data.settings?.gstPercentage ?? 5))
      .catch(() => {});
  }, []);

  const gstAmount = Number(((subtotal * gstPct) / 100).toFixed(2));
  const totalAmount = Number((subtotal + gstAmount).toFixed(2));

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error('Cart is empty');
    setLoading(true);
    try {
      const res = await api.post('/orders', {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        deliveryAddress: address,
      });
      clearCart();
      toast.success('Order created! Proceed to payment.');
      navigate(`/checkout/payment?orderId=${res.data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setAddress((a) => ({ ...a, [k]: e.target.value }));

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8 grid lg:grid-cols-3 gap-6">
        <form onSubmit={handlePlaceOrder} className="lg:col-span-2 bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <MapPin className="w-5 h-5 text-orange-500" />
            <h1 className="text-xl font-extrabold text-gray-900">Delivery Address</h1>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Business / Shop Name *</label>
              <input required value={address.businessName} onChange={set('businessName')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Contact Person *</label>
              <input required value={address.contactPerson} onChange={set('contactPerson')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Phone *</label>
              <input required value={address.phone} onChange={set('phone')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Pincode *</label>
              <input required value={address.pincode} onChange={set('pincode')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Street / Shop No. *</label>
              <input required value={address.street} onChange={set('street')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Area / Locality</label>
              <input value={address.area} onChange={set('area')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">City *</label>
              <input required value={address.city} onChange={set('city')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || items.length === 0}
            className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {loading ? 'Placing Order...' : 'Place Wholesale Order & Proceed to Payment'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="bg-white rounded-3xl border border-gray-200 p-6 h-fit space-y-4">
          <h2 className="font-extrabold text-gray-900">Order Summary ({items.length})</h2>
          <div className="divide-y divide-gray-100 max-h-64 overflow-y-auto">
            {items.map((i) => (
              <div key={i.productId} className="py-2.5 flex justify-between text-sm">
                <div>
                  <p className="font-semibold text-gray-900">{i.name}</p>
                  <p className="text-xs text-gray-500">{i.quantity} {i.unit} × {formatPrice(i.wholesalePrice)}</p>
                </div>
                <span className="font-bold">{formatPrice(i.quantity * i.wholesalePrice)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>GST ({gstPct}%)</span>
              <span>{formatPrice(gstAmount)}</span>
            </div>
            <div className="flex justify-between text-lg font-black text-gray-900 pt-1">
              <span>Total</span>
              <span className="text-orange-600">{formatPrice(totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
