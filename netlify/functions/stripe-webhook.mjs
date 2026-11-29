import { createWebhookHandler, createBillingServices } from '../lib/billing.mjs';
export const handler = event => createWebhookHandler(createBillingServices())(event);
