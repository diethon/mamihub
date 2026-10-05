// Development-only enrichment of the exact curated seed IDs. No real-user
// listings, prices, stocks, moderation states or delivery addresses are changed.
import 'reflect-metadata';
import dotenv from 'dotenv';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../dist/database/prisma.service.js';
import { VietnamLocationsService } from '../dist/modules/locations/vietnam-locations.service.js';
import data from './seed-data.json' with { type: 'json' };
dotenv.config({ quiet: true });
if (process.env.NODE_ENV !== 'development') throw new Error('Demo enrichment is development-only');
const config = new ConfigService(process.env);
const db = new PrismaService(config);
try {
  const provinces = await new VietnamLocationsService(config).provinces();
  const hanoi = provinces.find(p => p.name === 'Thành phố Hà Nội');
  const hcm = provinces.find(p => p.name === 'Thành phố Hồ Chí Minh');
  if (!hanoi || !hcm) throw new Error('Current administrative data unavailable');
  const ids = [...data.products.slice(0, 8).map(p => p.id), 'demo-free-2', 'demo-free-5', 'demo-pending-0', 'demo-pending-1'];
  const results = await db.$transaction([
    db.listing.updateMany({ where: { id: { in: ids }, sellerId: 'demo-seller-hanoi', location: 'Hà Nội', provinceCode: null }, data: { provinceCode: hanoi.code, provinceName: hanoi.name } }),
    db.listing.updateMany({ where: { id: { in: ids }, sellerId: 'demo-seller-hcm', location: 'TP. HCM', provinceCode: null }, data: { provinceCode: hcm.code, provinceName: hcm.name } }),
  ]);
  console.log(JSON.stringify({ enrichedDemoListings: results.reduce((sum, result) => sum + result.count, 0) }));
} finally { await db.$disconnect(); }
