import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/context';
import { cleanCart, cleanCurrency, type Currency } from './cart';
import { CartContext, type ShopConfig } from './context';

const key = (owner: string) => `smara-cart:v1:${owner}`;
function read(owner: string) {
  try { return cleanCart(JSON.parse(localStorage.getItem(key(owner)) || '[]')); } catch { return []; }
}
export default function CartProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const owner = auth.loading ? null : auth.user?.id ?? 'guest';
  const [cart, setCart] = useState<{ owner: string | null; items: string[] }>({ owner: null, items: [] });
  const [currency, updateCurrency] = useState<Currency>('sgd');
  const [owned, setOwned] = useState<{ owner: string; items: string[] }>({ owner: '', items: [] });
  const [config, setConfig] = useState<ShopConfig | null>(null);
  const [configError, setConfigError] = useState(false);
  useEffect(() => {
    if (!owner) return;
    const items = cleanCart([...read(owner), ...(owner !== 'guest' ? read('guest') : [])]);
    setCart({ owner, items });
    try {
      updateCurrency(cleanCurrency(localStorage.getItem('smara-cart-currency')));
      if (owner !== 'guest') { localStorage.setItem(key(owner), JSON.stringify(items)); localStorage.removeItem(key('guest')); }
    } catch { /* The current tab still works when browser storage is unavailable. */ }
  }, [owner]);
  useEffect(() => {
    if (!cart.owner || cart.owner !== owner) return;
    try { localStorage.setItem(key(cart.owner), JSON.stringify(cart.items)); } catch { /* Memory cart remains usable. */ }
  }, [cart, owner]);
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/.netlify/functions/shop-config', { signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error(); return response.json(); })
      .then(data => { if (!controller.signal.aborted) setConfig({ products: data.products ?? {}, billingAvailable: data.billingAvailable === true, checkoutAvailable: data.checkoutAvailable === true }); })
      .catch(() => { if (!controller.signal.aborted) setConfigError(true); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!owner || owner === 'guest') return;
    const controller = new AbortController();
    const load = () => {
      void fetch('/.netlify/functions/member-filters', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
        .then(async response => response.ok ? response.json() : null)
        .then(data => { if (!controller.signal.aborted && Array.isArray(data?.filters)) setOwned({ owner, items: data.filters.filter((slug: unknown): slug is string => typeof slug === 'string') }); })
        .catch(() => {});
    };
    load(); window.addEventListener('smara-collection-updated', load);
    return () => { controller.abort(); window.removeEventListener('smara-collection-updated', load); };
  }, [owner]);
  const add = useCallback((slug: string) => setCart(current => current.owner !== owner ? current : { ...current, items: cleanCart([...current.items, slug]) }), [owner]);
  const remove = useCallback((slugs: string[]) => setCart(current => current.owner !== owner ? current : { ...current, items: current.items.filter(slug => !slugs.includes(slug)) }), [owner]);
  const setCurrency = (value: Currency) => { const selected = cleanCurrency(value); updateCurrency(selected); try { localStorage.setItem('smara-cart-currency', selected); } catch { /* Use in-memory selection. */ } };
  return <CartContext.Provider value={{ items: cart.owner === owner ? cart.items : [], ready: !!owner && cart.owner === owner, currency, setCurrency, add, remove, config, configError, owned: owned.owner === owner ? owned.items : [] }}>{children}</CartContext.Provider>;
}
