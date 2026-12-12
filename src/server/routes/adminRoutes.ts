import { Router, Response } from 'express';
import { verifyFirebaseToken, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { getAdminFirestore } from '../firebaseAdmin';

export const adminRouter = Router();

// Protect all admin routes with Firebase token verification and administrator check
adminRouter.use(verifyFirebaseToken as any);
adminRouter.use(requireAdmin as any);

/**
 * Helper to record an immutable audit log entry in Firestore
 */
async function recordServerAuditLog(params: {
  adminEmail: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  metadata?: Record<string, unknown>;
}) {
  const auditId = 'aud_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
  const entry = {
    id: auditId,
    adminId: params.adminId,
    adminEmail: params.adminEmail,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    reason: params.reason,
    timestamp: Date.now(),
    metadata: params.metadata || {},
  };

  try {
    const db = getAdminFirestore();
    await db.collection('audit_logs').doc(auditId).set(entry);
  } catch (err) {
    console.warn('[ServerAuditLog] Failed to persist audit log to Firestore:', (err as Error).message);
  }
}

/**
 * GET /api/admin/verify-clearance
 * Confirms that the caller's Firebase token grants server-side administrative clearance.
 */
adminRouter.get('/verify-clearance', (req: AuthenticatedRequest, res: Response) => {
  res.json({
    authorized: true,
    user: {
      uid: req.user?.uid,
      email: req.user?.email,
      role: req.user?.role || 'ADMIN',
      isAdmin: true,
    },
    serverTime: Date.now(),
  });
});

/**
 * POST /api/admin/users/:userId/adjust-coins
 * Server-authoritative Honey Coin adjustments with audit trail.
 */
adminRouter.post('/users/:userId/adjust-coins', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { amount, reason } = req.body || {};

  const coinDelta = parseInt(amount, 10);
  if (isNaN(coinDelta) || coinDelta === 0) {
    res.status(400).json({ error: 'Adjustment amount must be a non-zero integer.' });
    return;
  }

  if (!reason || typeof reason !== 'string' || reason.trim().length < 4) {
    res.status(400).json({ error: 'A mandatory justification reason (min 4 characters) is required.' });
    return;
  }

  try {
    const db = getAdminFirestore();
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      res.status(404).json({ error: `User "${userId}" not found in database.` });
      return;
    }

    const userData = userDoc.data() || {};
    const currentBalance = typeof userData.coinsBalance === 'number' ? userData.coinsBalance : 0;
    const newBalance = Math.max(0, currentBalance + coinDelta);
    const currentLifetime = typeof userData.lifetimeCoinsEarned === 'number' ? userData.lifetimeCoinsEarned : 0;
    const newLifetime = coinDelta > 0 ? currentLifetime + coinDelta : currentLifetime;

    await userRef.update({
      coinsBalance: newBalance,
      lifetimeCoinsEarned: newLifetime,
      lastUpdated: Date.now(),
    });

    // Record authoritative ledger entry
    const ledgerId = 'led_adj_' + Date.now();
    await db.collection('ledger').doc(ledgerId).set({
      id: ledgerId,
      userId,
      type: 'ADMIN_ADJUSTMENT',
      title: `Admin Adjustment (${coinDelta > 0 ? '+' : ''}${coinDelta} coins)`,
      coinsDelta: coinDelta,
      cashDelta: parseFloat((coinDelta * 0.001).toFixed(4)),
      referenceId: req.user?.uid,
      timestamp: Date.now(),
    });

    // Record immutable audit log
    await recordServerAuditLog({
      adminId: req.user?.uid || 'admin',
      adminEmail: req.user?.email || 'admin@bearmoney.internal',
      action: 'USER_COIN_ADJUSTMENT',
      targetType: 'USER',
      targetId: userId,
      reason: reason.trim(),
      metadata: { delta: coinDelta, oldBalance: currentBalance, newBalance },
    });

    res.json({
      success: true,
      userId,
      oldBalance: currentBalance,
      newBalance,
      delta: coinDelta,
    });
  } catch (err: unknown) {
    res.status(500).json({ error: 'Database update failed', details: (err as Error).message });
  }
});

/**
 * POST /api/admin/users/:userId/role
 * Server-authoritative user role change.
 */
adminRouter.post('/users/:userId/role', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { newRole, reason } = req.body || {};

  const allowedRoles = ['USER', 'ADMIN', 'SUPER_ADMIN', 'SUPPORT', 'FINANCE'];
  if (!allowedRoles.includes(newRole)) {
    res.status(400).json({ error: `Invalid role. Permitted: ${allowedRoles.join(', ')}` });
    return;
  }

  if (!reason || typeof reason !== 'string') {
    res.status(400).json({ error: 'A justification reason is required.' });
    return;
  }

  try {
    const db = getAdminFirestore();
    const userRef = db.collection('users').doc(userId);
    await userRef.update({
      role: newRole,
      lastUpdated: Date.now(),
    });

    await recordServerAuditLog({
      adminId: req.user?.uid || 'admin',
      adminEmail: req.user?.email || 'admin@bearmoney.internal',
      action: 'USER_ROLE_CHANGE',
      targetType: 'USER',
      targetId: userId,
      reason: reason.trim(),
      metadata: { newRole },
    });

    res.json({ success: true, userId, newRole });
  } catch (err: unknown) {
    res.status(500).json({ error: 'Failed to update user role', details: (err as Error).message });
  }
});

/**
 * POST /api/admin/campaigns/:campaignId/status
 * Approves, rejects, or pauses campaigns.
 */
adminRouter.post('/campaigns/:campaignId/status', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { campaignId } = req.params;
  const { status, reason } = req.body || {};

  const allowedStatuses = ['APPROVED', 'REJECTED', 'PAUSED', 'COMPLETED'];
  if (!allowedStatuses.includes(status)) {
    res.status(400).json({ error: `Invalid status. Permitted: ${allowedStatuses.join(', ')}` });
    return;
  }

  try {
    const db = getAdminFirestore();
    const campRef = db.collection('campaigns').doc(campaignId);
    await campRef.update({
      status,
      reviewNotes: reason || 'Reviewed by administrator',
      reviewedAt: Date.now(),
      reviewedBy: req.user?.email,
    });

    await recordServerAuditLog({
      adminId: req.user?.uid || 'admin',
      adminEmail: req.user?.email || 'admin@bearmoney.internal',
      action: `CAMPAIGN_${status}`,
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      reason: reason || `Campaign status changed to ${status}`,
      metadata: { status },
    });

    res.json({ success: true, campaignId, status });
  } catch (err: unknown) {
    res.status(500).json({ error: 'Failed to update campaign status', details: (err as Error).message });
  }
});

/**
 * POST /api/admin/payouts/:payoutId/process
 * Processes, approves, or rejects payout requests.
 */
adminRouter.post('/payouts/:payoutId/process', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { payoutId } = req.params;
  const { action, reason } = req.body || {}; // action: 'approve' | 'reject' | 'refund'

  if (!['approve', 'reject', 'refund'].includes(action)) {
    res.status(400).json({ error: 'Invalid action. Must be approve, reject, or refund.' });
    return;
  }

  try {
    const db = getAdminFirestore();
    const payoutRef = db.collection('withdrawals').doc(payoutId);
    const payoutDoc = await payoutRef.get();

    if (!payoutDoc.exists) {
      res.status(404).json({ error: 'Withdrawal not found' });
      return;
    }

    const payoutData = payoutDoc.data() || {};
    let newStatus = 'completed';
    let withdrawalState = 'PAID';

    if (action === 'reject') {
      newStatus = 'failed';
      withdrawalState = 'FAILED';
    } else if (action === 'refund') {
      newStatus = 'failed';
      withdrawalState = 'REFUNDED';

      // Restore user coins
      const userId = payoutData.userId;
      const refundCoins = payoutData.grossCoins || 0;
      if (userId && refundCoins > 0) {
        const userRef = db.collection('users').doc(userId);
        const userDoc = await userRef.get();
        if (userDoc.exists) {
          const currentCoins = userDoc.data()?.coinsBalance || 0;
          await userRef.update({
            coinsBalance: currentCoins + refundCoins,
          });
        }
      }
    }

    await payoutRef.update({
      status: newStatus,
      withdrawalState,
      processedAt: Date.now(),
      processedBy: req.user?.email,
    });

    await recordServerAuditLog({
      adminId: req.user?.uid || 'admin',
      adminEmail: req.user?.email || 'admin@bearmoney.internal',
      action: `PAYOUT_${action.toUpperCase()}`,
      targetType: 'WITHDRAWAL',
      targetId: payoutId,
      reason: reason || `Payout marked ${action} by administrator`,
      metadata: { action, newStatus, withdrawalState },
    });

    res.json({ success: true, payoutId, action, status: newStatus });
  } catch (err: unknown) {
    res.status(500).json({ error: 'Failed to process payout', details: (err as Error).message });
  }
});
