import { createBillingServices, mountainPrices } from '../lib/billing.mjs';
export const handler = async () => {
  const services = createBillingServices();
  const prices = {};
  if (services.configured && services.env.STRIPE_CHECKOUT_ENABLED === 'true') {
    await Promise.all(Object.entries(mountainPrices(services.env)).map(async ([currency, priceId]) => {
      if (!priceId) return;
      try {
        const price = await services.stripe.prices.retrieve(priceId);
        if (price.active && !price.recurring && price.unit_amount > 0 && price.currency === currency) {
          prices[currency] = new Intl.NumberFormat('en-SG', { style: 'currency', currency, currencyDisplay: 'code' }).format(price.unit_amount / 100);
        }
      } catch { /* Unverified prices stay unavailable. */ }
    }));
  }
  return { statusCode: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=120' }, body: JSON.stringify({ prices, billingAvailable: services.configured }) };
};
