import { createBillingServices } from '../lib/billing.mjs';
import { priceCatalog } from '../lib/shop-catalog.mjs';
import { shopFilters } from '../../shared/filterCatalog.mjs';
export function createShopConfigHandler(services) {
  return async () => {
    const catalog = priceCatalog(services.env);
    const products = Object.fromEntries(shopFilters.map(filter => [filter.slug, { prices: {} }]));
    const checkoutAvailable = services.configured && services.env.STRIPE_CHECKOUT_ENABLED === 'true' && services.env.STRIPE_CART_ENABLED === 'true';
    // Price verification is read-only and can run before checkout is opened.
    if (services.configured) await Promise.all(Object.entries(catalog).flatMap(([slug, currencies]) => Object.entries(currencies).map(async ([currency, id]) => {
      try {
        const price = await services.stripe.prices.retrieve(id);
        if (price.active && !price.recurring && Number.isSafeInteger(price.unit_amount) && price.unit_amount > 0 && price.currency === currency) products[slug].prices[currency] = { amount: price.unit_amount, label: new Intl.NumberFormat('en-SG', { style: 'currency', currency, currencyDisplay: 'code' }).format(price.unit_amount / 100) };
      } catch { /* Unverified prices cannot be purchased. */ }
    })));
    // Keep legacy price labels for existing clients during deployment.
    const prices = Object.fromEntries(Object.entries(products['mountain-mandala'].prices).map(([currency, price]) => [currency, price.label]));
    return { statusCode: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' }, body: JSON.stringify({ prices, products, billingAvailable: services.configured, checkoutAvailable }) };
  };
}
export const handler = () => createShopConfigHandler(createBillingServices())();
