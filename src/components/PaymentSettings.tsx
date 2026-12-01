import { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';

export default function PaymentSettings() {
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/.netlify/functions/shop-config', { signal: controller.signal })
      .then(async response => response.ok ? response.json() : {})
      .then(data => { if (!controller.signal.aborted) setAvailable(data.billingAvailable === true); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  async function open(action: 'add' | 'manage') {
    setBusy(true); setError('');
    try {
      const response = await fetch('/.netlify/functions/member-billing', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Payment settings could not be opened.');
      const url = new URL(data.url);
      if (url.protocol !== 'https:' || !['checkout.stripe.com', 'billing.stripe.com'].includes(url.hostname)) throw new Error('Payment settings could not be opened.');
      window.location.assign(url.href);
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again shortly.'); setBusy(false); }
  }
  if (!available) return null;
  return <section className="mt-8 rounded-3xl border border-line p-6">
    <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><CreditCard size={20} strokeWidth={1.5} />Payment methods</h2>
    <p className="mt-3 text-sm leading-relaxed text-mute">Optionally save a payment method securely with Stripe for easier future purchases. SMARA never stores your card number. Adding a card does not make a purchase.</p>
    <div className="mt-5 flex flex-col gap-3">
      <button disabled={busy} onClick={() => void open('add')} className="btn-primary min-h-12 disabled:opacity-50">{busy ? 'Opening Stripe…' : 'Add payment method'}</button>
      <button disabled={busy} onClick={() => void open('manage')} className="min-h-12 rounded-full border border-line px-4 text-sm text-ink disabled:opacity-50">Manage saved methods</button>
    </div>
    {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
  </section>;
}
