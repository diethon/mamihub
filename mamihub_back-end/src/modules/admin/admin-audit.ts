import type { Prisma } from '../../generated/prisma/client.js';

export const ADMIN_ACTIONS = ['LOGIN_ADMIN', 'APPROVE_LISTING', 'REJECT_LISTING', 'HIDE_LISTING', 'LOCK_USER', 'UNLOCK_USER', 'CREATE_CATEGORY', 'UPDATE_CATEGORY', 'DISABLE_CATEGORY', 'CREATE_COUPON', 'UPDATE_COUPON', 'DISABLE_COUPON', 'RESOLVE_REPORT', 'PROCESS_REPORT', 'CANCEL_ORDER_GROUP'] as const;
export type AdminAction = typeof ADMIN_ACTIONS[number];
// Only explicit safe metadata. Never persist DTOs, session payloads or credentials.
export async function writeAdminAudit(tx: Prisma.TransactionClient, actorId: string | undefined, action: AdminAction, targetType: string, targetId: string, targetName: string, reason?: string | null) {
  if (!actorId) return; // Internal callers without an actor are not exposed as admin endpoints.
  const actor = await tx.user.findUnique({ where: { id: actorId }, select: { name: true } });
  if (!actor) throw new Error('Authenticated administrator not found');
  await tx.adminAuditLog.create({ data: { actorId, actorName: actor.name, action, targetType, targetId, targetName: targetName.slice(0, 200), reason: reason?.trim().slice(0, 1000) || null } });
}
