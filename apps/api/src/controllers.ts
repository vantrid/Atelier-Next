import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, Res, StreamableFile } from '@nestjs/common';
import {
  accountSchema, assetKey, brandSchema, catalogQuerySchema, categorySchema, decisionSchema, enqueueSchema,
  handoffActionSchema, loginSchema, productSchema, productUpdateSchema, shopCreateSchema, shopUpdateSchema,
  staffCreateSchema, staffUpdateSchema, uuidSchema, type Category, type Context, type Overview,
  type ShopSummary, type StaffMember, type THEMES,
} from '@atelier/contracts';
import type { Request, Response } from 'express';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Access, can, hashPassword, must, requestId } from './auth.js';
import { catalog, brand, writeBrand, writeProduct } from './catalog.js';
import { actOnHandoff, approvals, decide, enqueue, handoffs, jobs } from './ai.js';
import { CURRENT_PERIOD } from './ai-gateway.js';
import { audit, bindTenant, Database, one, recentAudit, type Tx } from './db.js';
import { conflict, denied, Failure, missing, parse, unauthenticated } from './errors.js';
import { event, initializeShopCommerce, platformSignals } from './commerce/policy.js';
import { uploadedAsset } from './commerce/media.js';
import { capacity, serviceAccess } from './saas/service.js';

const accents: Record<typeof THEMES[number], string> = { olive: '#46513b', clay: '#874333', ink: '#32465d' };
const summaryCols = `s.id,s.slug,s.name,s.industry,s.status,s.ai_limit AS "aiLimit",
  s.created_at AS "createdAt",s.owner_name AS "ownerName",d.host`;
const mediaRoot = fileURLToPath(new URL('../../../assets/demo-media/', import.meta.url));

@Controller()
export class HealthController {
  constructor(private readonly db: Database) {}

  @Get('health')
  async health() {
    try {
      await this.db.pool.query('SELECT 1 FROM shops LIMIT 1');
      return { status: 'ready' };
    } catch {
      throw new Failure(503, 'NOT_READY', 'Cơ sở dữ liệu chưa sẵn sàng.');
    }
  }
}

@Controller('v1')
export class StoreController {
  constructor(private readonly access: Access) {}

  @Get('context')
  async context(@Req() req: Request): Promise<Context> {
    const scope = await this.access.scope(req);
    if (scope.realm === 'platform') return scope;
    return this.access.db.inShop(scope.id, async db => {
      const access=await serviceAccess(db);
      return {realm:'shop',host:scope.host,industry:scope.industry,brand:await brand(db),
        service:access.managed?{salesAllowed:access.salesAllowed,aiAvailable:access.agents.length>0,
          maintenance:access.websiteState!=='READY'}:undefined};
    });
  }

  @Post('auth/login')
  login(@Req() req: Request, @Body() body: unknown) {
    const input = parse(loginSchema, body);
    return this.access.login(req,input.email,input.password);
  }

  @Post('auth/register')
  register(@Req() req: Request, @Body() body: unknown) {
    return this.access.register(req,parse(accountSchema,body));
  }

  @Get('auth/me')
  async me(@Req() req: Request) {
    const scope = await this.access.scope(req);
    const getAccount = (db: Tx) => this.access.account(db, req, scope);
    const account = scope.realm === 'shop' ? await this.access.db.inShop(scope.id,getAccount)
      : await this.access.db.transaction(getAccount);
    return { account };
  }

  @Post('auth/logout')
  logout(@Req() req: Request) { return this.access.logout(req); }

  @Get('store/catalog')
  publicCatalog(@Req() req: Request, @Query() query: unknown) {
    const input = parse(catalogQuerySchema,query);
    return this.access.shop(req, db => catalog(db,input.q,input.category));
  }

  @Get('media/:key')
  async media(@Req() req: Request, @Param('key') key: string, @Res({ passthrough: true }) res: Response) {
    const bytes = await this.access.shop(req, async (db,scope) => {
      const asset = parse(assetKey,key);
      const row = await one<{ file: string|null }>(db,"SELECT fixture_file AS file FROM tenant_assets WHERE key=$1 AND purpose='CATALOG'", [asset]);
      if (!row) throw missing();
      if (row.file && /^[a-z0-9-]+\.webp$/.test(row.file)) {
        return readFile(resolve(mediaRoot,row.file)).catch(() => { throw missing(); });
      }
      const viewer=await this.access.account(db,req,scope);
      const result=await uploadedAsset(db,asset,!!viewer&&(can(viewer,'CATALOG_EDIT')||can(viewer,'APPROVE')));
      if(!result) throw missing();
      return result.bytes;
    });
    res.set('Content-Type','image/webp');
    return new StreamableFile(bytes, { type: 'image/webp' });
  }
}

@Controller('v1/platform')
export class PlatformController {
  constructor(private readonly access: Access) {}

  @Get('shops')
  list(@Req() req: Request) {
    return this.access.platform(req, async db => (await db.query<ShopSummary>(
      'SELECT ' + summaryCols + ' FROM shops s JOIN domains d ON d.tenant_id=s.id AND d.primary_host ORDER BY s.created_at DESC LIMIT 200')).rows);
  }

  @Post('shops')
  create(@Req() req: Request, @Body() body: unknown) {
    return this.access.platform(req, async (db, actor) => {
      if (process.env.ATELIER_MODE !== 'local') throw new Failure(409,'DOMAIN_SETUP_REQUIRED','Cần xác minh tên miền trước khi kích hoạt.');
      const data = parse(shopCreateSchema,body);
      const host = data.slug + '.localhost';
      if (host === (process.env.ATELIER_PLATFORM_HOST || 'atelier.localhost').toLowerCase()) throw conflict('Tên miền đang dành cho nền tảng.');
      const hash = await hashPassword(data.owner.password);
      const shop = await one<Omit<ShopSummary, 'host'>>(db,
        `INSERT INTO shops(slug,name,industry,ai_limit) VALUES($1,$2,$3,$4)
           RETURNING id,slug,name,industry,status,ai_limit AS "aiLimit",created_at AS "createdAt"`,
        [data.slug,data.name,data.industry,data.aiLimit]);
      await db.query("INSERT INTO domains(host,tenant_id,verification) VALUES($1,$2,'LOCAL')", [host,shop!.id]);
      await bindTenant(db,shop!.id);
      await initializeShopCommerce(db);
      await writeBrand(db,{
        name: data.name, logo: data.name.slice(0,24), eyebrow: 'CỬA HÀNG',
        headline: data.name, description: 'Khám phá danh mục sản phẩm của ' + data.name + '.',
        theme: data.theme, layout: data.layout, accent: accents[data.theme], heroAsset: null,
      },true);
      await db.query(
        "INSERT INTO shop_users(tenant_id,role,name,email,password_hash) VALUES(current_tenant(),'OWNER',$1,$2,$3)",
        [data.owner.name,data.owner.email,hash]);
      await db.query('UPDATE shops SET owner_name=$1 WHERE id=$2',[data.owner.name,shop!.id]);
      await audit(db,actor.id,shop!.id,'shop.created',requestId(req),'platform');
      return { ...shop!, host, ownerName:data.owner.name };
    });
  }

  @Patch('shops/:id')
  update(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.access.platform(req, async (db, actor) => {
      const target = parse(uuidSchema,id);
      const data = parse(shopUpdateSchema,body);
      if(!await one(db,'SELECT id FROM shops WHERE id=$1 FOR UPDATE',[target])) throw missing();
      await bindTenant(db,target);
      const {plan}=await serviceAccess(db);
      if(plan&&data.aiLimit>plan.aiUnits) throw conflict('Hạn mức AI vượt hạn mức đi kèm gói.');
      const updated = await one<ShopSummary>(db,
        `UPDATE shops s SET status=$1,ai_limit=$2 FROM domains d
           WHERE s.id=$3 AND d.tenant_id=s.id AND d.primary_host RETURNING ${summaryCols}`, [data.status,data.aiLimit,target]);
      if (!updated) throw missing();
      await audit(db,actor.id,target,'shop.settings_changed',requestId(req),'platform');
      return updated;
    });
  }

  @Get('audit')
  events(@Req() req: Request) { return this.access.platform(req, db => recentAudit(db,'platform')); }

  @Get('operations')
  operations(@Req() req: Request) { return this.access.platform(req,platformSignals); }
}

@Controller('v1/shop')
export class ShopController {
  constructor(private readonly access: Access) {}

  private secure<T>(req: Request, permission: Parameters<typeof must>[1], fn: (db: Tx, actor: ReturnType<typeof must>) => Promise<T>) {
    return this.access.shop(req, async (db,scope) => fn(db,must(await this.access.account(db,req,scope),permission)));
  }

  @Get('brand')
  readBrand(@Req() req: Request) { return this.secure(req,'OWNER',brand); }

  @Put('brand')
  updateBrand(@Req() req: Request, @Body() body: unknown) {
    return this.secure(req,'OWNER',async (db, actor) => {
      const updated = await writeBrand(db,parse(brandSchema,body));
      const privateId = await one<{ id: string }>(db,'SELECT current_tenant() AS id');
      await audit(db,actor.id,privateId!.id,'brand.updated',requestId(req));
      return updated;
    });
  }

  @Get('staff')
  staff(@Req() req: Request) {
    return this.secure(req,'OWNER',async db => (await db.query<StaffMember>(
      "SELECT id,name,email,grants,active FROM shop_users WHERE role='STAFF' ORDER BY name,id LIMIT 100")).rows);
  }

  @Post('staff')
  addStaff(@Req() req: Request, @Body() body: unknown) {
    return this.secure(req,'OWNER',async (db,actor) => {
      const data = parse(staffCreateSchema,body);
      await capacity(db,'staff',1);
      const hash = await hashPassword(data.password);
      const result = await one<StaffMember>(db,
        `INSERT INTO shop_users(tenant_id,role,name,email,password_hash,grants)
         VALUES(current_tenant(),'STAFF',$1,$2,$3,$4) RETURNING id,name,email,grants,active`,
        [data.name,data.email,hash,data.grants]);
      await audit(db,actor.id,result!.id,'staff.created',requestId(req));
      return result!;
    });
  }

  @Patch('staff/:id')
  updateStaff(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.secure(req,'OWNER',async (db,actor) => {
      const target = parse(uuidSchema,id);
      const data = parse(staffUpdateSchema,body);
      if(data.active&&!await one(db,"SELECT id FROM shop_users WHERE role='STAFF' AND id=$1 AND active",[target]))
        await capacity(db,'staff',1);
      const updated = await one<StaffMember>(db,
        "UPDATE shop_users SET grants=$1,active=$2 WHERE role='STAFF' AND id=$3 RETURNING id,name,email,grants,active",
        [data.grants,data.active,target]);
      if (!updated) throw missing();
      if (!data.active) await db.query('DELETE FROM shop_sessions WHERE user_id=$1',[target]);
      await audit(db,actor.id,target,'staff.access_changed',requestId(req));
      return updated;
    });
  }

  @Get('catalog')
  internalCatalog(@Req() req: Request) { return this.secure(req,'CATALOG_EDIT',db => catalog(db,'',undefined,true)); }

  @Post('categories')
  addCategory(@Req() req: Request, @Body() body: unknown) {
    return this.secure(req,'CATALOG_EDIT',async (db,actor) => {
      const input = parse(categorySchema,body);
      const category = await one<Category>(db,
        'INSERT INTO categories(tenant_id,name,slug) VALUES(current_tenant(),$1,$2) RETURNING id,name,slug',
        [input.name,input.slug]);
      await audit(db,actor.id,category!.id,'category.created',requestId(req));
      return category!;
    });
  }

  @Post('products')
  addProduct(@Req() req: Request, @Body() body: unknown) {
    return this.secure(req,'CATALOG_EDIT',async (db,actor) => {
      const result = await writeProduct(db,parse(productSchema,body));
      await event(db,'ProductCreated',result.id,result.id,{productId:result.id,version:result.version});
      await audit(db,actor.id,result.id,'product.draft_created',requestId(req));
      return result;
    });
  }

  @Put('products/:id')
  updateProduct(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.secure(req,'CATALOG_EDIT',async (db,actor) => {
      const { version, ...input } = parse(productUpdateSchema,body);
      const result = await writeProduct(db,input,{ id: parse(uuidSchema,id),version });
      await audit(db,actor.id,result.id,'product.draft_updated',requestId(req));
      return result;
    });
  }

  @Get('overview')
  overview(@Req() req: Request): Promise<Overview> {
    return this.access.shop(req, async (db,scope,limit) => {
      const actor = await this.access.account(db,req,scope);
      if (!actor) throw unauthenticated();
      if (actor.role !== 'OWNER' && actor.role !== 'STAFF') throw denied();
      const usage = await one<{ used: number }>(db,'SELECT used_units AS used FROM quota_periods WHERE period_start=' + CURRENT_PERIOD);
      const counter = async (table: 'ai_jobs' | 'approvals' | 'handoffs', where: string, params: unknown[] = []) =>
        (await one<{ total: number }>(db,'SELECT count(*)::int AS total FROM ' + table + where, params))!.total;
      return {
        used: usage?.used ?? 0, limit,
        jobs: await counter('ai_jobs', can(actor,'AI_VIEW') ? '' : ' WHERE requested_by=$1', can(actor,'AI_VIEW') ? [] : [actor.id]),
        pending: can(actor,'APPROVE') ? await counter('approvals'," WHERE status='PENDING'") : null,
        handoffs: can(actor,'HANDOFF') ? await counter('handoffs'," WHERE status IN ('OPEN','CLAIMED')") : null,
        audit: actor.role === 'OWNER' ? await recentAudit(db,'shop') : [],
      };
    });
  }

  @Get('approvals')
  approvalList(@Req() req: Request) { return this.secure(req,'APPROVE',approvals); }

  @Post('approvals/:id/decision')
  approvalDecision(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.secure(req,'APPROVE',(db,actor) =>
      decide(db,actor,parse(uuidSchema,id),parse(decisionSchema,body),requestId(req)));
  }

  @Get('handoffs')
  handoffList(@Req() req: Request) { return this.secure(req,'HANDOFF',handoffs); }

  @Post('handoffs/:id/action')
  handoffAction(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.secure(req,'HANDOFF',(db,actor) =>
      actOnHandoff(db,actor,parse(uuidSchema,id),parse(handoffActionSchema,body).action,requestId(req)));
  }
}

@Controller('v1/ai/jobs')
export class AiController {
  constructor(private readonly access: Access) {}

  private signedIn<T>(req: Request, run: (db: Tx, actor: NonNullable<Awaited<ReturnType<Access['account']>>>) => Promise<T>) {
    return this.access.shop(req, async (db,scope) => {
      const actor = await this.access.account(db,req,scope);
      if (!actor) throw unauthenticated();
      if (actor.role === 'STAFF' && !['AI_RUN','AI_VIEW'].some(grant => actor.grants.some(key => key === grant))) {
        throw denied();
      }
      return run(db,actor);
    });
  }

  @Get()
  jobList(@Req() req: Request) { return this.signedIn(req,jobs); }

  @Get(':id')
  job(@Req() req: Request, @Param('id') id: string) {
    return this.signedIn(req, async (db,actor) => (await jobs(db,actor,parse(uuidSchema,id)))[0]);
  }

  @Post()
  queue(@Req() req: Request, @Body() body: unknown) {
    return this.signedIn(req,(db,actor) => {
      const input = parse(enqueueSchema,body);
      return enqueue(db,actor,input.tool,input.input,input.idempotencyKey,requestId(req));
    });
  }
}
