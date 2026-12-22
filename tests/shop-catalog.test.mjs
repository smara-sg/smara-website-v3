import assert from 'node:assert/strict';
import test from 'node:test';
import { filters, shopFilters, paidFilters } from '../shared/filterCatalog.mjs';
import { selectedFilters, priceCatalog } from '../netlify/lib/shop-catalog.mjs';
import { createShopConfigHandler } from '../netlify/functions/shop-config.mjs';

test('stable catalog exposes all available filters, preserves the gift, and keeps waterfall private',()=>{
 assert.equal(filters.length,10); assert.equal(shopFilters.length,9); assert.equal(paidFilters.length,8);
 assert.equal(shopFilters.filter(filter=>filter.free).map(filter=>filter.slug).join(),'moonlit-mandala');
 assert.ok(shopFilters.every(filter=>!filter.slug.includes('waterfall')));
 assert.equal(new Set(filters.map(filter=>filter.number)).size,10);
 assert.equal(new Set(filters.map(filter=>filter.slug)).size,10);
});
test('client selections cannot invent products or duplicate purchases',()=>{
 for(const value of [null,[],{},['moonlit-mandala'],['waterfall-peace'],['unknown'],['mountain-mandala','mountain-mandala']]) assert.equal(selectedFilters({filters:value}),null);
 assert.deepEqual(selectedFilters({filters:['snow-cones','beach-doorway']}),['beach-doorway','snow-cones']);
});
test('catalog takes only explicit supported prices, including the legacy mountain setting',()=>{
 const catalog=priceCatalog({STRIPE_MOUNTAIN_PRICE_ID:'price_mountain',STRIPE_FILTER_PRICE_IDS:'{"beach-doorway":{"sgd":"price_door","eur":"price_other"},"unknown":{"sgd":"price_fake"}}'});
 assert.deepEqual(catalog['mountain-mandala'],{sgd:'price_mountain'});
 assert.deepEqual(catalog['beach-doorway'],{sgd:'price_door'});
 assert.equal(catalog.unknown,undefined);
 assert.deepEqual(priceCatalog({STRIPE_FILTER_PRICE_IDS:'broken'}),{});
});
test('public shop config exposes verified labels and minor amounts without server secrets',async()=>{
 const services={configured:true,env:{STRIPE_CHECKOUT_ENABLED:'true',STRIPE_CART_ENABLED:'true',STRIPE_MOUNTAIN_PRICE_ID:'price_mountain',STRIPE_SECRET_KEY:'secret-should-not-leak'},stripe:{prices:{retrieve:async()=>({active:true,currency:'sgd',unit_amount:1200})}}};
 const response=await createShopConfigHandler(services)();
 const config=JSON.parse(response.body);
 assert.deepEqual(config.products['mountain-mandala'].prices.sgd,{amount:1200,label:'SGD 12.00'});
 assert.equal(config.checkoutAvailable,true);
 assert.ok(!response.body.includes('secret-should-not-leak')&&!response.body.includes('price_mountain'));
 services.stripe.prices.retrieve=async()=>({active:false,currency:'sgd',unit_amount:1200});
 assert.deepEqual(JSON.parse((await createShopConfigHandler(services)()).body).products['mountain-mandala'].prices,{});
 services.configured=false;
 assert.equal(JSON.parse((await createShopConfigHandler(services)()).body).checkoutAvailable,false);
});
test('prices can be verified while purchases stay disabled, and failed verification hides them',async()=>{
 const services={configured:true,env:{STRIPE_CHECKOUT_ENABLED:'false',STRIPE_CART_ENABLED:'false',STRIPE_MOUNTAIN_PRICE_ID:'price_mountain'},stripe:{prices:{retrieve:async()=>({active:true,currency:'sgd',unit_amount:5990})}}};
 const config=JSON.parse((await createShopConfigHandler(services)()).body);
 assert.equal(config.checkoutAvailable,false);
 assert.deepEqual(config.products['mountain-mandala'].prices.sgd,{amount:5990,label:'SGD 59.90'});
 assert.deepEqual(config.products['moonlit-mandala'].prices,{});
 services.stripe.prices.retrieve=async()=>{throw new Error('Invalid API key')};
 const unavailable=JSON.parse((await createShopConfigHandler(services)()).body);
 assert.equal(unavailable.checkoutAvailable,false);
 assert.deepEqual(unavailable.products['mountain-mandala'].prices,{});
});
