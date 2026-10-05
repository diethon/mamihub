// Explicit development maintenance. Preview by default; --apply writes data.
import 'reflect-metadata';
import dotenv from 'dotenv';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../dist/database/prisma.service.js';
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
dotenv.config({ quiet: true });
if (process.env.NODE_ENV !== 'development') throw new Error('Catalog refresh is development-only');
const apply = process.argv.includes('--apply');
const db = new PrismaService(new ConfigService(process.env));
const catalog = JSON.parse(await readFile(new URL('./catalog-data.json', import.meta.url), 'utf8'));
const fixtureEmail = /^(browser|e2e)-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}-(buyer|seller|admin|outsider|register)@example\.com$/;
const conditionLabels = { NEW: 'Mới 100%', LIKE_NEW: 'Như mới', GOOD: 'Còn tốt', USED: 'Đã sử dụng' };
const products = catalog.products.flatMap((product, index) => {
  const sellerId = index % 2 === 0 ? 'demo-seller-hanoi' : 'demo-seller-hcm';
  const base = { ...product, sellerId, listingType: 'SALE', stock: 3 };
  return ['catalog-fabler-bear', 'catalog-uppsta-cups'].includes(product.id)
    ? [base, { ...base, id: `${product.id}-free`, slug: `${product.slug}-tang-0d`, name: `Tặng 0đ: ${product.name}`, price: 0, stock: 1, listingType: 'FREE_EXCHANGE' }]
    : [base];
});
try {
  // Validate all inputs before touching the database, including the local images.
  if (new Set(products.map(p => p.id)).size !== products.length || new Set(products.map(p => p.slug)).size !== products.length) throw new Error('Duplicate catalog identity');
  for (const product of products) {
    if (!conditionLabels[product.condition] || !Number.isInteger(product.price) || product.price < 0 || product.images.length < 3 || new Set(product.images).size !== product.images.length) throw new Error(`Invalid catalog entry: ${product.id}`);
    for (const image of product.images) {
      if (!image.startsWith(`/assets/catalog/${product.id.replace(/-free$/, '')}/`) || image.includes('..')) throw new Error('Invalid local image path');
      if ((await stat(new URL(`../../mevabe_front-end/public${image}`, import.meta.url))).size < 5000) throw new Error(`Missing image: ${product.id}`);
    }
  }
  const summary = await db.$transaction(async tx => {
    for (const [id, email] of [['demo-seller-hanoi', 'trang@mamihub.test'], ['demo-seller-hcm', 'mai@mamihub.test']]) {
      const seller = await tx.user.findUnique({ where: { id } });
      if (!seller || seller.email !== email || seller.role !== 'USER' || seller.suspendedAt) throw new Error('Run the demo seed first; catalog seller identity must match');
    }
    for (const product of products) {
      const category = await tx.category.findUnique({ where: { id: product.categoryId } });
      if (!category || category.hidden) throw new Error(`Category unavailable: ${product.categoryId}`);
      const conflict = await tx.listing.findFirst({ where: { OR: [{ id: product.id }, { slug: product.slug }] } });
      if (conflict && (conflict.id !== product.id || conflict.slug !== product.slug || conflict.sellerId !== product.sellerId || conflict.listingType !== product.listingType)) throw new Error(`Catalog identity conflict: ${product.id}`);
    }
    const users = (await tx.user.findMany({ where: { OR: [{ email: { startsWith: 'browser-' } }, { email: { startsWith: 'e2e-' } }] } })).filter(user => fixtureEmail.test(user.email));
    const prefixes = [...new Set(users.map(user => user.email.replace(/-(buyer|seller|admin|outsider|register)@example\.com$/, '')))];
    const snapshot = { capturedAt: new Date().toISOString(), groups: [], existingCatalog: await tx.listing.findMany({ where: { id: { in: products.map(p => p.id) } }, include: { images: true } }) };
    const groups = [];
    for (const prefix of prefixes) {
      const groupUsers = users.filter(user => user.email.startsWith(`${prefix}-`));
      const userIds = groupUsers.map(user => user.id);
      const listings = await tx.listing.findMany({ where: { sellerId: { in: userIds } } });
      const listingIds = listings.map(row => row.id);
      const uploads = await tx.upload.findMany({ where: { ownerId: { in: userIds } } });
      const uploadIds = uploads.map(row => row.id);
      const categories = await tx.category.findMany({ where: { OR: [{ slug: prefix }, { slug: `${prefix}-managed` }] } });
      const categoryIds = categories.map(row => row.id);
      const conversations = await tx.conversation.findMany({ where: { OR: [{ productId: { in: listingIds } }, { participants: { some: { userId: { in: userIds } } } }, { messages: { some: { senderId: { in: userIds } } } }] }, include: { participants: true, messages: true } });
      // Any link crossing the fixture boundary prevents hard deletion of the group.
      const external = await Promise.all([
        tx.favorite.count({ where: { productId: { in: listingIds }, userId: { notIn: userIds } } }),
        tx.cartItem.count({ where: { productId: { in: listingIds }, userId: { notIn: userIds } } }),
        tx.orderItem.count({ where: { OR: [{ productId: { in: listingIds } }, { sellerId: { in: userIds } }], order: { userId: { notIn: userIds } } } }),
        tx.orderItem.count({ where: { order: { userId: { in: userIds } }, sellerId: { notIn: userIds } } }),
        tx.exchangeRequest.count({ where: { OR: [{ productId: { in: listingIds }, requesterId: { notIn: userIds } }, { requesterId: { in: userIds }, product: { sellerId: { notIn: userIds } } }] } }),
        tx.report.count({ where: { OR: [{ reporterId: { notIn: userIds }, OR: [{ userId: { in: userIds } }, { productId: { in: listingIds } }] }, { reporterId: { in: userIds }, OR: [{ userId: { not: null, notIn: userIds } }, { productId: { not: null, notIn: listingIds } }] }] } }),
        tx.user.count({ where: { id: { notIn: userIds }, avatarUploadId: { in: uploadIds } } }),
        tx.listingImage.count({ where: { listingId: { notIn: listingIds }, uploadId: { in: uploadIds } } }),
        tx.chatMessage.count({ where: { senderId: { notIn: userIds }, uploadId: { in: uploadIds } } }),
        tx.listing.count({ where: { categoryId: { in: categoryIds }, sellerId: { notIn: userIds } } }),
      ]);
      const sharedChat = conversations.some(chat => chat.participants.some(person => !userIds.includes(person.userId)) || chat.messages.some(message => !userIds.includes(message.senderId)));
      const archive = external.some(Boolean) || sharedChat;
      const group = { prefix, action: archive ? 'archive' : 'delete', userIds, listingIds, categoryIds, conversationIds: conversations.map(row => row.id), externalCategory: external[9] > 0 };
      groups.push(group);
      snapshot.groups.push({ ...group, users: groupUsers, listings, uploads, categories, conversations,
        images: await tx.listingImage.findMany({ where: { listingId: { in: listingIds } } }),
        addresses: await tx.address.findMany({ where: { userId: { in: userIds } } }),
        orders: await tx.order.findMany({ where: { userId: { in: userIds } }, include: { items: true } }),
        favorites: await tx.favorite.findMany({ where: { userId: { in: userIds } } }),
        cart: await tx.cartItem.findMany({ where: { userId: { in: userIds } } }),
        exchanges: await tx.exchangeRequest.findMany({ where: { OR: [{ requesterId: { in: userIds } }, { productId: { in: listingIds } }] } }),
        reports: await tx.report.findMany({ where: { OR: [{ reporterId: { in: userIds } }, { userId: { in: userIds } }, { productId: { in: listingIds } }] } }),
        sessions: await tx.session.findMany({ where: { userId: { in: userIds } } }),
        verifications: await tx.emailVerification.findMany({ where: { userId: { in: userIds } } }),
        resets: await tx.passwordReset.findMany({ where: { userId: { in: userIds } } }),
      });
    }
    const result = { applied: apply, catalogListings: products.length, sale: products.filter(p => p.listingType === 'SALE').length, free: products.filter(p => p.listingType === 'FREE_EXCHANGE').length, sourcePhotos: catalog.products.reduce((count, product) => count + product.images.length, 0), fixtureGroups: groups.map(group => ({ prefix: group.prefix, action: group.action, users: group.userIds.length, listings: group.listingIds.length, categories: group.categoryIds.length })) };
    if (!apply) return result;
    const backupDirectory = new URL('../.tmp/catalog-backups/', import.meta.url);
    await mkdir(backupDirectory, { recursive: true });
    const backupName = `catalog-${Date.now()}.json`;
    await writeFile(new URL(backupName, backupDirectory), `${JSON.stringify(snapshot, null, 2)}\n`, { mode: 0o600 });
    result.backup = `.tmp/catalog-backups/${backupName}`;
    const now = new Date();
    for (const group of groups) {
      const { userIds, listingIds, categoryIds, conversationIds } = group;
      if (group.action === 'archive') {
        await tx.listing.updateMany({ where: { id: { in: listingIds } }, data: { status: 'HIDDEN', deletedAt: now } });
        if (!group.externalCategory) await tx.category.updateMany({ where: { id: { in: categoryIds } }, data: { hidden: true } });
        await tx.session.updateMany({ where: { userId: { in: userIds } }, data: { revokedAt: now } });
        await tx.user.updateMany({ where: { id: { in: userIds } }, data: { suspendedAt: now } });
        continue;
      }
      await tx.conversation.deleteMany({ where: { id: { in: conversationIds } } });
      await tx.report.deleteMany({ where: { OR: [{ reporterId: { in: userIds } }, { userId: { in: userIds } }, { productId: { in: listingIds } }] } });
      await tx.exchangeRequest.deleteMany({ where: { OR: [{ requesterId: { in: userIds } }, { productId: { in: listingIds } }] } });
      await tx.order.deleteMany({ where: { userId: { in: userIds } } });
      await tx.cartItem.deleteMany({ where: { userId: { in: userIds } } });
      await tx.favorite.deleteMany({ where: { userId: { in: userIds } } });
      await tx.listing.deleteMany({ where: { id: { in: listingIds } } });
      await tx.user.updateMany({ where: { id: { in: userIds } }, data: { avatarUploadId: null } });
      await tx.upload.deleteMany({ where: { ownerId: { in: userIds } } });
      await tx.address.deleteMany({ where: { userId: { in: userIds } } });
      await tx.user.deleteMany({ where: { id: { in: userIds } } });
      await tx.category.deleteMany({ where: { id: { in: categoryIds } } });
    }
    for (const [index, product] of products.entries()) {
      const existing = await tx.listing.findUnique({ where: { id: product.id } });
      if (existing) continue; // Preserve stock, moderation, orders and seller edits on reruns.
      const hanoi = product.sellerId === 'demo-seller-hanoi';
      await tx.listing.create({ data: {
        id: product.id, slug: product.slug, name: product.name, description: `${product.description}\n\nTin mẫu cho bản demo Mamihub. Giá minh họa bằng VND; ảnh tham khảo từ IKEA, không phải ảnh kiểm định tình trạng hàng thực tế.`,
        price: product.price, originalPrice: 0, stock: product.stock, imageAlt: product.name,
        categoryId: product.categoryId, sellerId: product.sellerId, condition: product.condition, conditionDescription: conditionLabels[product.condition],
        listingType: product.listingType, status: 'ACTIVE', location: hanoi ? 'Hà Nội' : 'TP. HCM',
        provinceCode: hanoi ? '01' : '79', provinceName: hanoi ? 'Thành phố Hà Nội' : 'Thành phố Hồ Chí Minh',
        allowCod: product.listingType === 'SALE', allowInspection: true,
        createdAt: new Date(now.getTime() - index * 60000),
        images: { create: product.images.map((url, sortOrder) => ({ url, sortOrder })) },
      } });
    }
    return result;
  }, { isolationLevel: 'Serializable', timeout: 60000, maxWait: 10000 });
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  // Only print our own diagnostics; Prisma/driver errors may contain credentials.
  const message = error instanceof Error && !error.constructor.name.startsWith('Prisma') && !('code' in error) ? error.message : 'Catalog maintenance failed; no partial database changes were committed.';
  console.error(message);
  process.exitCode = 1;
} finally { await db.$disconnect(); }
