export const CATEGORIES = [
  'All',
  'Grains & Pulses',
  'Vegetables & Produce',
  'Oils',
  'Spices & Masalas',
  'Packaged Food',
  'Cold Drinks & Beverages',
  'Personal Care',
  'Household Cleaning',
  'Snacks & Namkeen',
  'Dairy & Bakery',
  'Other',
];

export const PRODUCT_CATEGORIES = CATEGORIES.filter((c) => c !== 'All');

export const UNITS = ['kg', 'gram', 'litre', 'piece', 'packet', 'box', 'dozen', 'bag', 'tin'];

export const ORDER_STATUS_META = {
  awaiting_payment: { label: 'Awaiting Payment', color: 'bg-amber-100 text-amber-800' },
  payment_verified: { label: 'Payment Verified', color: 'bg-blue-100 text-blue-800' },
  packing: { label: 'Packing', color: 'bg-indigo-100 text-indigo-800' },
  out_for_delivery: { label: 'Out for Delivery', color: 'bg-purple-100 text-purple-800' },
  delivered: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-800' },
};

export const PAYMENT_STATUS_META = {
  pending_upload: { label: 'Upload Pending', color: 'bg-gray-100 text-gray-700' },
  pending_verification: { label: 'Verifying', color: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Approved', color: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
};
