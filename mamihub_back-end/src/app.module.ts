import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnvironment } from './config/env.validation.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './database/prisma.module.js';
import { JwtAuthGuard, RolesGuard, SessionVerifier } from './common/auth.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { LocationsModule } from './modules/locations/locations.module.js';
import { ListingsModule } from './modules/listings/listings.module.js';
import { PricingModule } from './modules/pricing/pricing.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { FavoritesModule } from './modules/favorites/favorites.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ExchangeModule } from './modules/exchange/exchange.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { FeedbackModule } from './modules/feedback/feedback.module.js';
import { SocialModule } from './modules/social/social.module.js';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnvironment }),
    PrismaModule,
    JwtModule.register({ global: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    AuthModule, PricingModule,
    LocationsModule, UsersModule, ListingsModule, CategoriesModule, FavoritesModule, UploadsModule,
    CartModule, OrdersModule, ExchangeModule, ReportsModule, AdminModule, FeedbackModule, SocialModule,
    SubscriptionsModule,
  ],
  controllers: [AppController],
  providers: [AppService, SessionVerifier,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
