import { z } from 'zod';

export const PERMISSIONS = ['AI_RUN', 'AI_VIEW', 'CATALOG_EDIT', 'APPROVE', 'HANDOFF', 'ORDERS', 'SHIPPING',
  'INVENTORY', 'PURCHASE', 'RETURNS', 'REFUNDS', 'FINANCE', 'CUSTOMERS'] as const;
export type Permission = typeof PERMISSIONS[number];
export type Role = 'PLATFORM_ADMIN' | 'OWNER' | 'STAFF' | 'CUSTOMER';
export const INDUSTRIES = { fashion: 'Thời trang', beauty: 'Mỹ phẩm', homeware: 'Đồ gia dụng', other: 'Ngành khác' } as const;
export const THEMES = ['olive', 'clay', 'ink'] as const;
export const LAYOUTS = ['split', 'cover'] as const;
export const TOOL_NAMES = ['catalog.search', 'catalog.proposePublish', 'support.request'] as const;

export function authority(value: string | null | undefined) {
  if (!value || value.length > 260 || !/^[a-z0-9.-]+(?::[0-9]{1,5})?$/i.test(value)) return null;
  const [rawHost, port] = value.toLowerCase().split(':');
  const host = rawHost.endsWith('.') ? rawHost.slice(0, -1) : rawHost;
  if (!host || host.length > 253 || (port && (Number(port) < 1 || Number(port) > 65535))) return null;
  if (host.split('.').some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return null;
  return { host, originHost: port ? host + ':' + String(Number(port)) : host };
}

const short = (max: number) => z.string().trim().min(1).max(max);
const slug = z.string().min(2).max(45).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const emailSchema = z.email().max(254).transform(value => value.toLowerCase());
const password = z.string().min(12).max(128);
export const uuidSchema = z.uuid();
export const assetKey = z.string().min(1).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const amount = z.number().int().min(0).max(1_000_000_000);
const grants = z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length).refine(list => new Set(list).size === list.length);
const accent = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const loginSchema = z.strictObject({ email: emailSchema, password: z.string().min(1).max(128) });
export const accountSchema = z.strictObject({ name: short(80), email: emailSchema, password });
export const brandSchema = z.strictObject({
  name: short(80), logo: short(24), eyebrow: short(48), headline: short(100),
  description: short(240), theme: z.enum(THEMES), layout: z.enum(LAYOUTS),
  accent, heroAsset: assetKey.nullable(),
});
export const shopCreateSchema = z.strictObject({
  name: short(80), slug, industry: z.enum(['fashion', 'beauty', 'homeware', 'other']),
  owner: accountSchema, theme: z.enum(THEMES), layout: z.enum(LAYOUTS), aiLimit: amount.max(10_000_000),
});
export const shopUpdateSchema = z.strictObject({
  status: z.enum(['ACTIVE', 'SUSPENDED']), aiLimit: amount.max(10_000_000),
});
export const staffCreateSchema = accountSchema.extend({ grants });
export const staffUpdateSchema = z.strictObject({ active: z.boolean(), grants });
export const categorySchema = z.strictObject({ name: short(60), slug });
export const productSchema = z.strictObject({
  name: short(100), sku: short(40).regex(/^[a-zA-Z0-9_-]+$/), description: short(1000),
  categoryId: uuidSchema, price: amount, stock: z.number().int().min(0).max(1_000_000),
  assetKey: assetKey.nullable(),
  attributes: z.array(z.strictObject({ label: short(32), value: short(80) })).max(12),
});
export const productUpdateSchema = productSchema.extend({ version: z.number().int().positive() });
export const catalogQuerySchema = z.strictObject({
  q: z.string().trim().max(120).optional(), category: slug.optional(),
});
export const enqueueSchema = z.strictObject({
  tool: z.enum(TOOL_NAMES),
  input: z.unknown(),
  idempotencyKey: z.string().min(8).max(80).regex(/^[a-zA-Z0-9_-]+$/),
});
export const searchInput = z.strictObject({ query: short(120) });
export const publishInput = z.strictObject({ productId: uuidSchema });
export const supportInput = z.strictObject({ message: short(300) });
export const decisionSchema = z.strictObject({
  decision: z.enum(['APPROVE', 'REJECT']), reason: short(300), contentHash: z.string().regex(/^[a-f0-9]{64}$/),
});
export const handoffActionSchema = z.strictObject({ action: z.enum(['CLAIM', 'RESOLVE', 'RETURN']) });

export type Brand = z.infer<typeof brandSchema>;
export type StoreServiceStatus={salesAllowed:boolean;aiAvailable:boolean;maintenance:boolean};
export type ShopCreate = z.infer<typeof shopCreateSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type ToolName = typeof TOOL_NAMES[number];
export type Industry = keyof typeof INDUSTRIES;
export type Account = { id: string; name: string; email: string; role: Role; grants: Permission[] };
export type Context =
  | { realm: 'platform'; host: string }
  | { realm: 'shop'; host: string; industry: Industry; brand: Brand;
      service?:StoreServiceStatus };
export type Category = { id: string; name: string; slug: string };
export type Product = ProductInput & {
  id: string; category: string; version: number; status: 'DRAFT' | 'PUBLISHED' | 'DISCONTINUED';
};
export type Catalog = { categories: Category[]; products: Product[] };
export type DemoJob = {
  id: string; tool: ToolName; status: string; requestedBy: string; createdAt: string;
  result: { items?: Pick<Product, 'id' | 'name' | 'price' | 'stock'>[]; approvalId?: string; handoffId?: string } | null;
  errorCode: string | null;
};
export type Approval = {
  id: string; status: string; productVersion: number; contentHash: string; snapshot: Product;
  requestedBy: string; decidedBy: string | null; expiresAt: string; reason: string | null;
  result: unknown;
};
export type Handoff = {
  id: string; status: string; reason: string; context: { text?: string }; createdAt: string; assignedTo: string | null;
};
export type AuditEvent = { id: string; event: string; entityId: string; createdAt: string; actorId: string | null };
export type ShopSummary = {
  id: string; name: string; slug: string; host: string; industry: Industry;
  status: 'ACTIVE' | 'SUSPENDED'; aiLimit: number; createdAt: string; ownerName?: string|null;
};
export type Overview = {
  used: number; limit: number; jobs: number; pending: number | null; handoffs: number | null;
  audit: AuditEvent[];
};
export type StaffMember = Pick<Account, 'id' | 'name' | 'email' | 'grants'> & { active: boolean };
export * from './commerce';
export * from './commerce-tools';
export * from './ai-platform';
export * from './ai-agents';
export * from './saas';
