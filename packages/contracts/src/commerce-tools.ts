import {z} from 'zod';
import {catalogFilters,cartInput,quoteInput,reportInput,threadInput} from './commerce';

const id=z.uuid();
/** Contracts for a later orchestrator. No connector is registered by importing this catalog. */
export const COMMERCE_TOOL_CONTRACTS={
  'catalog.search':{input:catalogFilters,audience:'PUBLIC',mode:'READ',limit:12},
  'catalog.price':{input:z.strictObject({variantId:id}),audience:'PUBLIC',mode:'READ',limit:1},
  'inventory.available':{input:z.strictObject({variantId:id}),audience:'PUBLIC',mode:'READ',limit:1},
  'orders.status':{input:z.strictObject({orderId:id}),audience:'ORDER_OWNER_OR_ORDERS',mode:'READ',limit:1},
  'cart.prepare':{input:z.strictObject({lines:z.array(cartInput).min(1).max(20)}),audience:'CUSTOMER_SELF',mode:'DRAFT',limit:20},
  'order.prepare':{input:quoteInput,audience:'CUSTOMER_SELF',mode:'DRAFT',limit:1},
  'finance.report':{input:reportInput,audience:'FINANCE',mode:'READ',limit:366},
  'purchases.suggest':{input:z.strictObject({variantId:id,quantity:z.number().int().min(1).max(100000)}),audience:'PURCHASE',mode:'APPROVAL_REQUIRED',limit:1},
  'support.request':{input:threadInput,audience:'CUSTOMER_SELF',mode:'HANDOFF',limit:1},
  'approval.propose':{input:z.strictObject({productId:id,version:z.number().int().positive()}),audience:'CATALOG_EDIT',mode:'APPROVAL_REQUIRED',limit:1},
} as const;
