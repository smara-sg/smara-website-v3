import { paidFilters } from '../../shared/filterCatalog.mjs';
export const paidSlugs = new Set(paidFilters.map(filter => filter.slug));
export function priceCatalog(env) {
  let configured = {};
  try { configured = JSON.parse(env.STRIPE_FILTER_PRICE_IDS || '{}'); } catch { return {}; }
  const result = {};
  for (const filter of paidFilters) {
    const prices = configured?.[filter.slug];
    result[filter.slug] = Object.fromEntries(['sgd', 'usd'].flatMap(currency => {
      const value = prices?.[currency] ?? (filter.slug === 'mountain-mandala' ? (currency === 'sgd' ? env.STRIPE_MOUNTAIN_PRICE_ID : env.STRIPE_MOUNTAIN_USD_PRICE_ID) : undefined);
      return typeof value === 'string' && /^price_[A-Za-z0-9_]+$/.test(value) ? [[currency, value]] : [];
    }));
  }
  return result;
}
export function selectedFilters(body) {
  const values = body.filters ?? (body.filter ? [body.filter] : null);
  if (!Array.isArray(values) || values.length < 1 || values.length > paidSlugs.size || !values.every(slug => paidSlugs.has(slug)) || new Set(values).size !== values.length) return null;
  return [...values].sort();
}
