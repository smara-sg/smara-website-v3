import { shopFilters } from '../../shared/filterCatalog.mjs';
// Only a verifier is deployed. The owner password is never included in source.
const owner = {"username":"smara","salt":"d3f5539af0ab97ce1250da8ee0070a93","passwordHash":"e2791c2546449fc1a5a3beed4bbb85dea048da94a1f5c6bce08b468215c1a19d"};

const privateSlugs = new Set(['moonlit-mandala', 'mountain-mandala', 'rainforest-mandala', 'beach-doorway', 'mountain-mist', 'sun-and-sea', 'waterfall-peace', 'dancing-lights', 'snow-cones']);
const retiredSlugs = new Set(['moonlit-lotus-pond', 'misty-mountain', 'tropical-beach']);
function secureHeaders(headers = new Headers()) {
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('CDN-Cache-Control', 'no-store');
  headers.set('Netlify-CDN-Cache-Control', 'no-store');
  headers.set('Vary', [headers.get('Vary'), 'Authorization', 'Cookie'].filter(Boolean).join(', '));
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  return headers;
}
async function authorized(request, owner) {
  const value = request.headers.get('Authorization') || '';
  if (value.length > 1024 || !/^Basic [A-Za-z0-9+/]+=*$/i.test(value)) return false;
  let decoded;
  try { decoded = atob(value.slice(6)); } catch { return false; }
  const separator = decoded.indexOf(':');
  if (separator < 0 || decoded.slice(0, separator) !== owner.username) return false;
  const password = decoded.slice(separator + 1);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('smara-working-filters-v1:' + owner.salt + ':' + password)));
  const expected = owner.passwordHash.match(/../g).map(hex => parseInt(hex, 16));
  let difference = digest.length ^ expected.length;
  for (let i = 0; i < digest.length; i++) difference |= digest[i] ^ expected[i];
  return difference === 0;
}
async function memberAllowed(request, slug) {
  const token = cookieToken(request.headers.get('Cookie'));
  if (!token) return false;
  const service = createMemberService({
    url: globalThis.Netlify?.env?.get('SUPABASE_URL'),
    key: globalThis.Netlify?.env?.get('SUPABASE_PUBLISHABLE_KEY'),
  });
  return service.allowed(token, slug);
}
export function createWorkingFilterGate(owner, allowMember = memberAllowed, {
  hiddenFiltersPublic = false,
  checkoutEnabled = () => ['STRIPE_CHECKOUT_ENABLED', 'STRIPE_CART_ENABLED'].some(key => globalThis.Netlify?.env?.get(key) === 'true'),
} = {}) {
  return async (request, context) => {
    const url = new URL(request.url);
    let path;
    try { path = decodeURIComponent(url.pathname).replace(/\/+/g, '/').toLowerCase().replace(/\/index\.html$/, '').replace(/\/$/, '') || '/'; }
    catch { return new Response('Invalid address', { status: 400 }); }
    if (path === '/hidden-working-filters' || path.startsWith('/hidden-working-filters/')) {
      const destination = '/hiddenpage' + path.slice('/hidden-working-filters'.length) + (path === '/hidden-working-filters' ? '/' : '') + url.search;
      return new Response(null, { status: 302, headers: secureHeaders(new Headers({ Location: destination })) });
    }
    const slug = url.searchParams.get('filter');
    if (path === '/ar-camera' || path === '/ar-experience') {
      const destination = privateSlugs.has(slug) ? '/hiddenpage/camera/?filter=' + encodeURIComponent(slug)
        : retiredSlugs.has(slug) ? '/ar-experience/' : null;
      if (destination) return new Response(null, { status: 302, headers: secureHeaders(new Headers({ Location: destination })) });
    }
    const hiddenFilterPath = path === '/hiddenpage' || path.startsWith('/hiddenpage/')
      || /^\/images\/ar-mandala-(2g|3b)\.mp4$/.test(path);
    const protectedPath = hiddenFilterPath;
    if (path === '/gameproduction' || path.startsWith('/gameproduction/')) {
      const destination = '/letsplay' + path.slice('/gameproduction'.length) + (path === '/gameproduction' ? '/' : '') + url.search;
      const headers = new Headers({ Location: destination, 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer' });
      return new Response(null, { status: 301, headers });
    }
    if (path === '/letsplay' || path.startsWith('/letsplay/')) {
      const response = await context.next();
      const headers = new Headers(response.headers);
      headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      headers.set('Referrer-Policy', 'no-referrer');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Content-Security-Policy', path.endsWith('.html') && path !== '/letsplay/index.html' ? "frame-ancestors 'self'" : "frame-ancestors 'none'");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    if (!protectedPath) return context.next();
    const mediaSlug = shopFilters.find(filter => filter.video === path)?.slug ?? (path === '/hiddenpage/media/moonlit-mandala.mp4' ? 'moonlit-mandala' : path === '/hiddenpage/media/mountain-mandala.mp4' ? 'mountain-mandala' : null);
    const temporaryPublicAccess = hiddenFiltersPublic && !checkoutEnabled() && hiddenFilterPath;
    const ownerAccess = temporaryPublicAccess || await authorized(request, owner);
    const customerAccess = !ownerAccess && mediaSlug && await allowMember(request, mediaSlug);
    if (!customerAccess && !ownerAccess) {
      const headers = secureHeaders(new Headers({
        'WWW-Authenticate': 'Basic realm="SMARA working filters", charset="UTF-8"',
        'Content-Type': 'text/html; charset=utf-8',
      }));
      return new Response(request.method === 'HEAD' ? null : '<!doctype html><title>Owner access required</title><h1>Owner access required</h1>', { status: 401, headers });
    }
    if (path === '/hiddenpage/access.json') {
      return new Response(request.method === 'HEAD' ? null : JSON.stringify({ authorized: true }), {
        headers: secureHeaders(new Headers({ 'Content-Type': 'application/json' })),
      });
    }
    const response = await context.next();
    const headers = secureHeaders(new Headers(response.headers));
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  };
}
// Owner-requested previews stay public only while checkout is disabled.
// Enabling either checkout flag restores owner/member checks automatically.
// Set hiddenFiltersPublic back to false to restore protection before sales open.
export default createWorkingFilterGate(owner, memberAllowed, { hiddenFiltersPublic: true });
export const config = { path: '/*' };

import { cookieToken, createMemberService } from '../lib/member-access.mjs';
