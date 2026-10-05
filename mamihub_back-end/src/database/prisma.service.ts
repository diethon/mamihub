import { Injectable } from '@nestjs/common';
import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    super({ adapter: new PrismaPg({ connectionString }, { schema: new URL(connectionString).searchParams.get('schema') ?? 'public' }) });
  }
  async onModuleInit(): Promise<void> {
    try { await this.$connect(); await this.$queryRaw`SELECT 1`; }
    catch { throw new Error('Mamihub database connection failed'); }
  }
  async onModuleDestroy(): Promise<void> { await this.$disconnect(); }
}
