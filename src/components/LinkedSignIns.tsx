import { useState } from 'react';
import { getAuthClient } from '../auth/client';
import { useAuth } from '../auth/context';

export default function LinkedSignIns() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const providers = (['google', 'facebook'] as const).filter(provider => auth.providers[provider]);
  if (!auth.user || !auth.identityLinking || !providers.length) return null;
  async function link(provider: 'google' | 'facebook') {
    setBusy(true); setError('');
    try {
      const { client } = await getAuthClient();
      const { error } = await client.auth.linkIdentity({ provider, options: { redirectTo: `${window.location.origin}/account/` } });
      if (error) throw error;
    } catch { setError('This sign-in couldn’t be linked. It may already belong to another SMARA account. Use your original sign-in or contact hello@smara.online for help.'); setBusy(false); }
  }
  return <section className="mt-8 rounded-3xl border border-line p-6">
    <h2 className="text-lg font-semibold text-ink">Sign-in options</h2>
    <p className="mt-3 text-sm leading-relaxed text-mute">Add another way to access this same account. Your filters and purchases stay together.</p>
    <div className="mt-5 space-y-3">{providers.map(provider => {
      const linked = auth.user?.identities?.some(identity => identity.provider === provider);
      const label = provider === 'google' ? 'Google' : 'Facebook / Meta';
      return <div key={provider}>{linked ? <p className="rounded-2xl bg-mist p-4 text-sm text-ink">{label} is linked</p> : <button disabled={busy} onClick={() => void link(provider)} className="min-h-12 w-full rounded-2xl border border-line px-4 text-sm text-ink disabled:opacity-50">{busy ? 'Opening sign-in…' : `Link ${label}`}</button>}</div>;
    })}</div>
    {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
  </section>;
}
