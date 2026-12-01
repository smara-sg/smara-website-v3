export type SocialPlatform = 'instagram' | 'facebook' | 'tiktok';
export type SocialProfiles = Record<SocialPlatform, string | null>;

// These are optional profile links, never evidence of identity or filter ownership.
export function normalizeSocialProfile(platform: SocialPlatform, input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  const host = platform === 'facebook' ? 'facebook.com' : `${platform}.com`;
  let handle = value.replace(/^@/, '');
  let facebookId: string | undefined;
  if (/^(?:https?:\/\/|(?:www\.)?(?:instagram|facebook|tiktok)\.com\/)/i.test(value)) {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || ![host, `www.${host}`].includes(url.hostname.toLowerCase()) || url.hash) throw new Error('Use your profile link or username.');
    if (platform === 'facebook' && url.pathname === '/profile.php') {
      facebookId = url.searchParams.get('id') ?? '';
      if (!/^\d{1,30}$/.test(facebookId)) throw new Error('Use a valid Facebook profile link.');
    } else handle = url.pathname.replace(/^\/@?/, '').replace(/\/$/, '');
  }
  if (facebookId) return `https://www.facebook.com/profile.php?id=${facebookId}`;
  const valid = platform === 'facebook' ? /^[a-zA-Z0-9.]{1,100}$/ : /^[a-zA-Z0-9._]{1,100}$/;
  if (!valid.test(handle)) throw new Error('Use your profile link or username.');
  return `https://www.${host}/${platform === 'tiktok' ? '@' : ''}${handle}/`;
}
