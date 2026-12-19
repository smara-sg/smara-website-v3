import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { paidFilters } from '../../shared/filterCatalog.mjs';
import { useCart } from '../shop/context';
import { sellingCurrencies } from '../shop/cart';
import { useAuth } from '../auth/context';
import OptimizedImage from './OptimizedImage';
import Footer from './Footer';

export default function CartPage() {
  const cart = useCart();
  const auth = useAuth();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const samples = paidFilters.filter(filter => cart.items.includes(filter.slug));
  const priceFor = (slug: string) => cart.config?.products[slug]?.prices[cart.currency];
  const missingPrice = samples.some(sample => !priceFor(sample.slug));
  const alreadyOwned = samples.filter(sample => cart.owned.includes(sample.slug));
  const total = samples.reduce((sum, sample) => sum + (priceFor(sample.slug)?.amount ?? 0), 0);
  async function checkout() {
    setBusy(true); setError('');
    try {
      const response = await fetch('/.netlify/functions/member-billing', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'purchase', filters: cart.items, currency: cart.currency }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout could not be opened.');
      const url = new URL(data.url);
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Checkout could not be opened.');
      window.location.assign(url.href);
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); setBusy(false); }
  }
  return <div className="min-h-screen bg-white"><main className="mx-auto min-h-[65vh] max-w-3xl px-6 pb-20 pt-16 sm:pt-24">
    <h1 className="text-4xl font-semibold tracking-tight text-ink">Your cart</h1>
    <p className="mt-4 text-base leading-relaxed text-mute">Art filters for your own moments of calm. Each purchase is saved to your SMARA account.</p>
    {params.get('checkout') === 'cancelled' && <p role="status" className="mt-6 rounded-2xl bg-mist p-4 text-ink">Checkout was cancelled. Your filters are still in your cart.</p>}
    {!cart.ready ? <p role="status" className="mt-10 text-mute">Loading your cart…</p> : samples.length === 0 ? <div className="mt-10 rounded-3xl bg-mist p-8 text-center"><ShoppingBag size={40} className="mx-auto text-accent" strokeWidth={1.5} /><p className="cart-empty-message mt-4">Your cart is waiting for a little art :)</p><Link to="/buy-your-own/" className="btn-primary mt-6">Get Yours Now</Link></div> : <>
      {sellingCurrencies.length > 1 ? <fieldset disabled={busy} className="mt-8 flex items-center gap-3"><legend className="mb-2 text-sm font-medium text-ink">Currency</legend>{sellingCurrencies.map(currency => <label key={currency} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm text-ink"><input type="radio" name="currency" value={currency} checked={cart.currency === currency} onChange={() => cart.setCurrency(currency)} />{currency.toUpperCase()}</label>)}</fieldset> : <p className="mt-8 text-sm text-mute">Prices in SGD (Singapore dollars).</p>}
      <ul className="mt-6 divide-y divide-line">{samples.map(sample => <li key={sample.slug} className="flex items-center gap-4 py-5"><OptimizedImage src={sample.image} alt={sample.name} width={1080} height={1920} sizes="80px" className="h-28 w-20 shrink-0 rounded-xl object-cover" /><div className="min-w-0 flex-1"><h2 className="text-lg font-medium text-ink">{sample.name}</h2><p className="mt-1 text-sm tabular-nums text-mute">{sample.number}</p><p className="mt-2 text-sm text-ink">{cart.owned.includes(sample.slug) ? 'Already in your collection' : priceFor(sample.slug)?.label ?? 'Price to be announced'}</p></div><button disabled={busy} type="button" aria-label={`Remove ${sample.name} from cart`} onClick={() => cart.remove([sample.slug])} className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-mute hover:bg-mist hover:text-ink"><Trash2 size={20} strokeWidth={1.5} /></button></li>)}</ul>
      <section className="mt-6 rounded-3xl bg-mist p-6" aria-label="Order summary">
        <div className="flex items-center justify-between gap-4 text-lg font-semibold text-ink"><span>Total</span><span>{missingPrice ? 'Awaiting prices' : new Intl.NumberFormat('en-SG', { style: 'currency', currency: cart.currency, currencyDisplay: 'code' }).format(total / 100)}</span></div>
        {alreadyOwned.length > 0 && <p role="status" className="mt-4 text-sm text-ink">Remove the filters already in your collection before checking out.</p>}
        {!cart.config?.checkoutAvailable || missingPrice ? <p role="status" className="mt-4 text-sm leading-relaxed text-mute">{cart.configError ? 'Prices could not be loaded. Please refresh and try again.' : 'Purchases will open once pricing and checkout are ready. Your selection is saved.'}</p> : null}
        {!auth.user ? <Link to="/account/?next=%2Fcart%2F" className="btn-primary mt-6 w-full">Sign in / Create free account to checkout</Link> : <button type="button" disabled={busy || !cart.config?.checkoutAvailable || missingPrice || alreadyOwned.length > 0} onClick={() => void checkout()} className="btn-primary mt-6 min-h-12 w-full disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Opening Stripe…' : 'Secure checkout with Stripe'}</button>}
        <p className="mt-4 text-sm leading-relaxed text-mute">One-time purchase. Once payment is confirmed, open your art filters anytime from My filters.</p>
        {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
      </section>
      <Link to="/buy-your-own/" className="mt-6 inline-flex min-h-11 items-center text-sm text-accent underline">Continue collecting</Link>
    </>}
  </main><Footer /></div>;
}
