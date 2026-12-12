/**
 * MicroWorkers API Adapter Layer
 * Normalizes external task payloads from MicroWorkers (or other future task partners)
 * into a standard format decoupled from the frontend and reward calculation engine.
 */

import { calculateHoneyCoins } from './rewardEngine';

export interface NormalizedTaskData {
  taskId: string;
  title: string;
  taskPayoutUsd: number;
  calculatedHoneyCoins: number;
  taskStatus: 'available' | 'completed' | 'paused' | 'expired';
  completionStatus?: 'pending' | 'submitted' | 'approved' | 'rejected';
  source: 'microworkers';
  category?: string;
  durationSeconds?: number;
  rawPayload?: Record<string, unknown>;
}

export class MicroWorkersAdapter {
  /**
   * Transforms raw MicroWorkers API object into normalized task representation.
   * Handles diverse possible field names from MicroWorkers (payout, payment, rate, amount_usd, etc.)
   */
  public static normalizeTask(raw: Record<string, unknown>): NormalizedTaskData {
    const rawId = raw.taskId || raw.id || raw.job_id || raw.campaign_id;
    const taskId = String(rawId || `mw_${Date.now()}`);

    // Map any possible MicroWorkers payout field into numeric taskPayoutUsd
    const rawPayout =
      raw.taskPayoutUsd ??
      raw.payoutUsd ??
      raw.payout ??
      raw.payment ??
      raw.rate ??
      raw.reward ??
      raw.amount;

    let taskPayoutUsd = 0;
    if (typeof rawPayout === 'number') {
      taskPayoutUsd = rawPayout;
    } else if (typeof rawPayout === 'string') {
      const parsed = parseFloat(rawPayout.replace(/[^0-9.]/g, ''));
      taskPayoutUsd = Number.isFinite(parsed) ? parsed : 0;
    }

    // Server-authoritative deterministic calculation
    const calculatedHoneyCoins = calculateHoneyCoins(taskPayoutUsd);

    return {
      taskId,
      title: String(raw.title || raw.name || 'MicroWorkers Campaign Task'),
      taskPayoutUsd,
      calculatedHoneyCoins,
      taskStatus: (raw.taskStatus as NormalizedTaskData['taskStatus']) || 'available',
      completionStatus: raw.completionStatus as NormalizedTaskData['completionStatus'],
      source: 'microworkers',
      category: typeof raw.category === 'string' ? raw.category : 'Micro Task',
      durationSeconds: typeof raw.durationSeconds === 'number' ? raw.durationSeconds : 15,
      rawPayload: raw,
    };
  }

  /**
   * Prepares a batch of tasks from raw MicroWorkers API array.
   */
  public static normalizeBatch(rawTasks: Record<string, unknown>[]): NormalizedTaskData[] {
    return rawTasks.map((t) => this.normalizeTask(t));
  }
}
