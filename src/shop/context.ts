import { createContext, useContext } from 'react';
import type { Currency } from './cart';
export type ShopPrice = { amount: number; label: string };
export type ShopConfig = { products: Record<string, { prices: Partial<Record<Currency, ShopPrice>> }>; billingAvailable: boolean; checkoutAvailable: boolean };
export type CartState = {
  items: string[]; currency: Currency; ready: boolean; owned: string[];
  config: ShopConfig | null; configError: boolean;
  add: (slug: string) => void; remove: (slugs: string[]) => void; setCurrency: (currency: Currency) => void;
};
export const CartContext = createContext<CartState | null>(null);
export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('Cart provider missing');
  return context;
}
