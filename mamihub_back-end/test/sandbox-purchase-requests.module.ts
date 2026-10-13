import { Module, type DynamicModule, type INestApplication } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { PrivateContactStore } from '../src/modules/private-contact/private-contact.store.js';
import { PurchaseRequestsController } from '../src/modules/purchase-requests/purchase-requests.controller.js';
import { PurchaseRequestsService, type PurchaseCapturePolicy } from '../src/modules/purchase-requests/purchase-requests.service.js';
import { CONTACT_POLICY_VERSION } from '../src/modules/private-contact/consent-policy.js';
import { verifyTestDatabase } from './test-safety.mjs';
import { JwtAuthGuard, SessionVerifier } from '../src/common/auth.js';
import { PurchaseQuotesService } from '../src/modules/purchase-requests/purchase-quotes.service.js';
import { SellerPurchaseRequestsController } from '../src/modules/purchase-requests/seller-purchase-requests.controller.js';
import { PurchaseAcceptanceService } from '../src/modules/purchase-requests/purchase-acceptance.service.js';

/** Lives under test/, never imported by production. Not an activation environment flag. */
export async function syntheticCapturePolicy(): Promise<PurchaseCapturePolicy> {
  await verifyTestDatabase();
  return { async assertAvailable(version: string) {
    await verifyTestDatabase();
    if (version !== CONTACT_POLICY_VERSION) throw new Error('Synthetic policy version refused');
  } };
}
@Module({})
class SandboxPurchaseRequestsModule {}
export async function sandboxPurchaseModule(db: PrismaClient, store: PrivateContactStore, schema: string): Promise<DynamicModule> {
  await verifyTestDatabase();
  const policy = await syntheticCapturePolicy();
  const quotes = new PurchaseQuotesService(db, store, policy, schema);
  return { module: SandboxPurchaseRequestsModule, controllers: [PurchaseRequestsController, SellerPurchaseRequestsController],
    providers: [JwtAuthGuard, SessionVerifier, { provide: PurchaseRequestsService, useValue: new PurchaseRequestsService(db, store, policy, schema) },
      { provide: PurchaseQuotesService, useValue: quotes },
      { provide: PurchaseAcceptanceService, useValue: new PurchaseAcceptanceService(db, store, quotes, policy, schema) }] };
}
export function privatePurchaseHeaders(app: INestApplication): void {
  app.use(['/api/purchase-requests', '/api/seller/purchase-requests'], (_req: Request, res: Response, next: NextFunction) => { res.setHeader('Cache-Control', 'no-store'); next(); });
}
