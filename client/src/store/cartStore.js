import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity) => {
        const qty = Math.max(product.moq || 1, Number(quantity) || product.moq || 1);
        set((state) => {
          const existing = state.items.find((i) => i.productId === product._id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.productId === product._id
                  ? { ...i, quantity: i.quantity + qty }
                  : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                productId: product._id,
                name: product.name,
                slug: product.slug,
                image: product.image?.url || '',
                unit: product.unit,
                moq: product.moq || 1,
                wholesalePrice: product.wholesalePrice,
                quantity: qty,
              },
            ],
          };
        });
      },

      updateQuantity: (productId, quantity) => {
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId
              ? { ...i, quantity: Math.max(i.moq || 1, Number(quantity) || i.moq || 1) }
              : i
          ),
        }));
      },

      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        }));
      },

      clearCart: () => set({ items: [] }),

      getTotals: () => {
        const items = get().items;
        const itemCount = items.length;
        const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
        const subtotal = items.reduce((s, i) => s + i.wholesalePrice * i.quantity, 0);
        return { itemCount, totalUnits, subtotal: Number(subtotal.toFixed(2)) };
      },
    }),
    {
      name: 'wholesalemart-cart',
    }
  )
);

export default useCartStore;
