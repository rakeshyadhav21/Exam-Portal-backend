import AuditLog from '../models/AuditLog.js';
export async function audit(req, action, target = '', metadata = {}) {
  try {
    await AuditLog.create({
      actor: req.user?._id || null,
      actorEmail: req.user?.email || 'anonymous',
      action,
      target: String(target || ''),
      ip: req.ip,
      userAgent: req.get('user-agent') || '',
      result: metadata.result || 'Success',
      metadata,
    });
  } catch (error) {
    console.error('Audit write failed:', error.message);
  }
}
