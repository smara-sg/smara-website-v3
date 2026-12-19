import { paidFilters } from '../../shared/filterCatalog.mjs';
const allowed = new Set(paidFilters.map(filter => filter.slug));
export function cleanCart(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((slug): slug is string => typeof slug === 'string' && allowed.has(slug)))];
}
export type Currency = 'sgd' | 'usd';
export const sellingCurrencies: Currency[] = ['sgd'];
export function cleanCurrency(value: unknown): Currency { return sellingCurrencies.find(currency => currency === value) ?? 'sgd'; }
