import { useEffect, useState, type FormEvent } from 'react';
import { Facebook, Instagram, Link2 } from 'lucide-react';
import { getAuthClient } from '../auth/client';
import { normalizeSocialProfile, type SocialPlatform } from '../auth/socialProfiles';

const platforms = [
  { key: 'instagram', label: 'Instagram', placeholder: '@yourname or profile link', icon: Instagram },
  { key: 'facebook', label: 'Facebook / Meta', placeholder: 'Your Facebook profile link', icon: Facebook },
  { key: 'tiktok', label: 'TikTok', placeholder: '@yourname or profile link', icon: Link2 },
] as const;
const empty = { instagram: '', facebook: '', tiktok: '' };

export default function SocialProfiles({ userId }: { userId: string }) {
  const [values, setValues] = useState<Record<SocialPlatform, string>>(empty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    void getAuthClient().then(async ({ client }) => {
      const { data, error } = await client.from('member_profiles').select('instagram_url,facebook_url,tiktok_url').eq('user_id', userId).maybeSingle();
      if (!active) return;
      if (error) { setFailed(true); setMessage('Your profile links couldn’t be loaded. Please refresh before editing.'); }
      else { setValues({ instagram: data?.instagram_url ?? '', facebook: data?.facebook_url ?? '', tiktok: data?.tiktok_url ?? '' }); setLoading(false); }
    }).catch(() => { if (active) { setFailed(true); setMessage('Your profile links couldn’t be loaded. Please refresh before editing.'); } });
    return () => { active = false; };
  }, [userId]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(''); setFailed(false);
    try {
      const links = Object.fromEntries(platforms.map(({ key }) => [key, normalizeSocialProfile(key, values[key])]));
      const { client } = await getAuthClient();
      const { error } = await client.from('member_profiles').upsert({ user_id: userId, instagram_url: links.instagram, facebook_url: links.facebook, tiktok_url: links.tiktok }, { onConflict: 'user_id' });
      if (error) throw new Error('Your profile links couldn’t be saved. Please try again.');
      setValues({ instagram: links.instagram ?? '', facebook: links.facebook ?? '', tiktok: links.tiktok ?? '' });
      setMessage('Your profile links are saved.');
    } catch (error) { setFailed(true); setMessage(error instanceof Error ? error.message : 'Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className="mt-8 rounded-3xl border border-line p-6">
    <h2 className="text-lg font-semibold text-ink">Your social profiles</h2>
    <p className="mt-3 text-sm leading-relaxed text-mute">Keep your profiles together in your SMARA account. These optional links don’t change how you sign in.</p>
    <form onSubmit={event => void save(event)} className="mt-5 space-y-5">
      {platforms.map(({ key, label, placeholder, icon: Icon }) => <label key={key} className="block text-sm font-medium text-ink"><span className="flex items-center gap-2"><Icon size={18} strokeWidth={1.5} aria-hidden="true" />{label}</span><input value={values[key]} onChange={event => setValues(current => ({ ...current, [key]: event.target.value }))} placeholder={placeholder} maxLength={254} autoComplete="off" disabled={loading || busy} className="field mt-2 w-full disabled:opacity-50" /></label>)}
      <button disabled={loading || busy} className="btn-primary min-h-12 w-full disabled:opacity-50">{busy ? 'Saving…' : loading ? 'Loading profiles…' : 'Save profile links'}</button>
    </form>
    <p className="mt-4 text-sm leading-relaxed text-mute">Your links stay private in your account. Saving a link doesn’t verify ownership or connect posting permissions.</p>
    {message && <p role={failed ? 'alert' : 'status'} className={`mt-4 text-sm ${failed ? 'text-red-800' : 'text-accent'}`}>{message}</p>}
  </section>;
}
