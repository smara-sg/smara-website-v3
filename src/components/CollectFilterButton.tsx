import { useEffect, useState } from 'react';
import { Gift, ShoppingBasket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/context';

let catalogue: Promise<{ prices?: Record<string, string> }> | undefined;
export default function CollectFilterButton({ slug, className }: { slug: string; className: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [currency, setCurrency] = useState('sgd');
  const price = prices[currency];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (slug !== 'mountain-mandala') return;
    if (!catalogue) catalogue = fetch('/.netlify/functions/shop-config').then(response => response.ok ? response.json() : {} ).catch(() => ({}));
    let active = true;
    void catalogue.then(data => { if (active) { setPrices(data.prices ?? {}); setCurrency(data.prices?.sgd ? 'sgd' : 'usd'); } });
    return () => { active = false; };
  }, [slug]);
  async function buy() {
    if (!user) { navigate('/account/?next=' + encodeURIComponent('/buy-your-own/')); return; }
    setBusy(true); setError('');
    try {
      const response = await fetch('/.netlify/functions/member-billing', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'purchase', filter: slug, currency }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout could not be opened.');
      const url = new URL(data.url);
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Checkout could not be opened.');
      window.location.assign(url.href);
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); setBusy(false); }
  }
  if (slug === 'moonlit-mandala') return <Link to={user ? '/my-filters/' : '/account/'} className={className}><Gift size={72} strokeWidth={1.5} aria-hidden="true" /><span>Free with your account</span></Link>;
  return <div className="text-center">
    <button disabled={!price || busy} onClick={() => void buy()} className={className}><ShoppingBasket size={72} strokeWidth={1.5} aria-hidden="true" /><span>{busy ? 'Opening Stripe…' : price ? 'collect this filter!' : 'Coming soon'}</span>{price && <span className="text-base">{price} · one-time purchase</span>}</button>
    {Object.keys(prices).length > 1 && <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-white p-1 shadow-md" aria-label="Purchase currency">{['sgd', 'usd'].filter(value => prices[value]).map(value => <button key={value} disabled={busy} aria-pressed={currency === value} onClick={() => setCurrency(value)} className={`min-h-11 rounded-full px-4 text-sm ${currency === value ? 'bg-ink text-white' : 'text-ink'}`}>{value.toUpperCase()}</button>)}</div>}
    {error && <p role="alert" className="mt-3 rounded-xl bg-white p-3 text-sm text-ink">{error} <Link to="/my-filters/" className="underline">My filters</Link></p>}
  </div>;
}
