import { assertTestEnvironment, verifyTestDatabase } from '../test/test-safety.mjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import * as argon2 from 'argon2';
import data from './seed-data.json' with { type: 'json' };
import type { ProductCondition, Role } from '../src/generated/prisma/enums.js';

function condition(value: string): ProductCondition {
  switch (value) {
    case 'NEW': case 'LIKE_NEW': case 'GOOD': case 'USED': return value;
    default: throw new Error('Invalid seed condition');
  }
}

if (process.env.NODE_ENV !== 'development') throw new Error('Mamihub seed is development-only');
assertTestEnvironment();
await verifyTestDatabase();
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const demoEnabled = process.env.SEED_DEMO_DATA === 'true';
const demoPassword = process.env.SEED_DEMO_PASSWORD;
if (demoEnabled && (!demoPassword || demoPassword.length < 12)) {
  throw new Error('Set SEED_DEMO_PASSWORD (at least 12 characters) before enabling demo data');
}
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
try {
  for (const category of data.categories) {
    await db.category.upsert({ where: { id: category.id }, create: { id: category.id, name: category.name, slug: category.slug }, update: {} });
  }
  if (demoEnabled && demoPassword) {
    const passwordHash = await argon2.hash(demoPassword);
    const accounts: { id: string; email: string; name: string; role: Role; location: string; avatar?: string }[] = [
      { id: 'demo-admin', email: 'admin@mamihub.test', name: 'Admin mẫu', role: 'ADMIN', location: 'Hà Nội' },
      { id: 'demo-buyer', email: 'buyer@mamihub.test', name: 'Mẹ An', role: 'USER', location: 'Hà Nội' },
      { id: 'demo-seller-hanoi', email: 'trang@mamihub.test', name: 'Thu Trang (Mẹ Bắp)', role: 'USER', location: 'Hà Nội', avatar: data.users[0]?.avatar },
      { id: 'demo-seller-hcm', email: 'mai@mamihub.test', name: 'Nguyễn Thị Mai', role: 'USER', location: 'TP. HCM', avatar: data.users[1]?.avatar },
    ];
    await db.$transaction(async tx => {
      for (const account of accounts) {
        const existing = await tx.user.findFirst({ where: { OR: [{ id: account.id }, { email: account.email }] } });
        if (existing && (existing.id !== account.id || existing.email !== account.email || existing.role !== account.role)) {
          throw new Error(`Demo account identity conflict for ${account.email}; existing account was not changed`);
        }
        await tx.user.upsert({ where: { id: account.id }, create: { ...account, passwordHash, emailVerifiedAt: new Date() }, update: {} });
        if (account.role === 'USER') {
          await tx.address.upsert({ where: { id: `${account.id}-address` }, create: {
            id: `${account.id}-address`, userId: account.id, recipientName: account.name,
            phone: '0900000000', address: `Địa chỉ mẫu để kiểm thử, ${account.location}`, label: 'Nhà',
            instructions: 'Dữ liệu kiểm thử; không giao hàng thực tế.',
          }, update: {} });
        }
      }
      for (const [index, product] of data.products.entries()) {
        const sellerId = index % 2 === 0 ? 'demo-seller-hanoi' : 'demo-seller-hcm';
        const create = {
          name: product.name.trim(), description: 'Sản phẩm mẫu để kiểm thử dự án. Có thể thử giỏ hàng, thanh toán COD và quản lý tin đăng.',
          price: product.price, originalPrice: product.originalPrice, stock: 5, imageAlt: product.imageAlt,
          categoryId: product.categoryId, sellerId, condition: condition(product.condition),
          conditionDescription: product.conditionDescription, location: index % 2 === 0 ? 'Hà Nội' : 'TP. HCM',
          allowCod: true, allowInspection: true,
        };
        await tx.listing.upsert({ where: { id: product.id }, create: {
          ...create, id: product.id, slug: product.slug, listingType: 'SALE', status: 'ACTIVE',
          images: { create: product.images.map((url, sortOrder) => ({ url, sortOrder })) },
        }, update: {} });
        if (index === 2 || index === 5) {
          const id = `demo-free-${index}`;
          await tx.listing.upsert({ where: { id }, create: {
            ...create, id, slug: id, name: `Tặng 0đ: ${product.name.trim()}`, price: 0, originalPrice: 0, stock: 1,
            description: 'Món tặng mẫu để thử gửi yêu cầu nhận đồ, chấp nhận hoặc từ chối và hoàn tất trao tặng.',
            listingType: 'FREE_EXCHANGE', status: 'ACTIVE', allowCod: false,
            images: { create: product.images.map((url, sortOrder) => ({ url, sortOrder })) },
          }, update: {} });
        }
        if (index < 2) {
          const id = `demo-pending-${index}`;
          await tx.listing.upsert({ where: { id }, create: {
            ...create, id, slug: id, name: `Chờ duyệt: ${product.name.trim()}`, listingType: 'SALE', status: 'PENDING',
            description: 'Tin mẫu đang chờ ADMIN duyệt. Chỉ chủ tin và ADMIN có thể xem trước khi công khai.',
            images: { create: product.images.map((url, sortOrder) => ({ url, sortOrder })) },
          }, update: {} });
        }
      }
    }, { timeout: 60000 });
    console.log('Demo data ready: 4 accounts, 8 sale listings, 2 free listings and 2 pending listings (existing records preserved)');
  }
  if (process.env.SEED_ADMIN_EMAIL || process.env.SEED_ADMIN_PASSWORD) {
    const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!email || !password || password.length < 12) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (at least 12 characters) together');
    const existing = await db.user.findUnique({ where: { email } });
    if (existing && existing.role !== 'ADMIN') throw new Error('Seed will not promote an existing normal user');
    await db.user.upsert({ where: { email }, create: { email, name: 'Mamihub Admin', role: 'ADMIN', passwordHash: await argon2.hash(password), emailVerifiedAt: new Date() }, update: {} });
  }
  console.log('Mamihub development seed completed');
} finally { await db.$disconnect(); }
