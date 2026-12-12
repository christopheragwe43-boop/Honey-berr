import { Router, Request, Response } from 'express';
import { TaskVerificationService } from '../microworkers/taskVerificationService';
import { microworkersClient } from '../microworkers/microworkersClient';
import { verifyFirebaseToken, requireAdmin, AuthenticatedRequest } from '../middleware/auth';

export const microworkersRouter = Router();

// Rate limiting map for IP brute-force protection
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, limit = 30, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count++;
  return true;
}

/**
 * POST /api/microworkers/verify-task
 * Validates task completion on Bear Money and issues an official Basic Campaign VCODE.
 * Strictly idempotent: identical campaignId & workerId will not duplicate records.
 * NEVER mutates Bear Money internal coin balances.
 */
microworkersRouter.post('/verify-task', async (req: Request, res: Response): Promise<void> => {
  const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  if (!checkRateLimit(clientIp, 45, 60000)) {
    res.status(429).json({
      error: 'Too Many Requests: Rate limit exceeded. Please wait a moment before retrying.',
    });
    return;
  }

  const { campaignId, workerId, taskId, completionProof } = req.body || {};

  if (!campaignId || !workerId) {
    res.status(400).json({
      error: 'Missing required parameters: campaignId and workerId must be provided.',
    });
    return;
  }

  try {
    const result = await TaskVerificationService.verifyTaskAndIssueVcode({
      campaignId: String(campaignId),
      workerId: String(workerId),
      taskId: taskId ? String(taskId) : undefined,
      completionProof: completionProof ? String(completionProof) : undefined,
      clientIp,
    });

    if (!result.success) {
      res.status(400).json({
        error: result.error || 'Verification failed',
      });
      return;
    }

    res.json({
      success: true,
      vcode: result.vcode,
      campaignId: result.campaignId,
      workerId: result.workerId,
      verifiedAt: result.verifiedAt,
      isIdempotent: result.isIdempotent,
      message: result.isIdempotent
        ? 'Existing verification record retrieved.'
        : 'Task verified and VCODE issued successfully.',
    });
  } catch (err: unknown) {
    console.error('[MicroworkersRoute] Error verifying task:', err);
    res.status(500).json({
      error: 'Internal server error processing task verification',
    });
  }
});

/**
 * GET /api/microworkers/campaigns
 * Retrieves available campaigns verified for Bear Money integration.
 */
microworkersRouter.get('/campaigns', async (_req: Request, res: Response): Promise<void> => {
  try {
    const campaigns = await microworkersClient.getCampaigns();
    res.json({
      success: true,
      campaigns,
    });
  } catch (err: unknown) {
    res.status(500).json({
      error: 'Failed to retrieve Microworkers campaigns',
      details: (err as Error).message,
    });
  }
});

/**
 * GET /api/microworkers/verification/:campaignId/:workerId
 * Queries existing verification record for given campaign and worker.
 */
microworkersRouter.get('/verification/:campaignId/:workerId', async (req: Request, res: Response): Promise<void> => {
  const { campaignId, workerId } = req.params;
  try {
    const record = await TaskVerificationService.getVerificationRecord(campaignId, workerId);
    if (!record) {
      res.status(404).json({
        found: false,
        message: 'No verification record found for this worker and campaign.',
      });
      return;
    }

    res.json({
      found: true,
      verification: {
        campaignId: record.campaignId,
        workerId: record.workerId,
        vcode: record.vcode,
        verifiedAt: record.verifiedAt,
        status: record.status,
      },
    });
  } catch (err: unknown) {
    res.status(500).json({
      error: 'Failed to check verification record',
      details: (err as Error).message,
    });
  }
});

/**
 * GET /api/microworkers/account-status
 * Privileged endpoint: Requires verified Firebase admin clearance.
 * Checks official employer account status from Microworkers API v2 GET /api/v2/accounts/me.
 */
microworkersRouter.get(
  '/account-status',
  verifyFirebaseToken as any,
  requireAdmin as any,
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const accountInfo = await microworkersClient.getAccountInfo();
      res.json({
        success: true,
        account: accountInfo,
        apiKeyConfigured: microworkersClient.hasConfiguredApiKey(),
      });
    } catch (err: unknown) {
      res.status(500).json({
        error: 'Failed to query Microworkers account status',
        details: (err as Error).message,
      });
    }
  }
);
