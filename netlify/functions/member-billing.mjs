import { createBillingHandler, createBillingServices } from '../lib/billing.mjs';
export const handler = event => createBillingHandler(createBillingServices())(event);
