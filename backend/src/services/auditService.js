import AuditLog from '../models/AuditLog.js';

export const recordAuditLog = async ({
  actorUserId = null,
  actorRole = 'system',
  action,
  entityType,
  entityId = null,
  summary,
  metadata = {},
  ipAddress = '',
}) => {
  try {
    return await AuditLog.create({
      actorUserId,
      actorRole,
      action,
      entityType,
      entityId,
      summary,
      metadata,
      ipAddress,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit entry:', err.message);
    return null;
  }
};
