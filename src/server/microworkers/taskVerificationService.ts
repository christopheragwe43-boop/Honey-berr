import { VcodeService, VcodeGenerationResult } from './vcodeService';
import { microworkersClient } from './microworkersClient';
import { getAdminFirestore } from '../firebaseAdmin';

export interface VerifyTaskRequest {
  campaignId: string;
  workerId: string;
  taskId?: string;
  completionProof?: string;
  clientIp?: string;
}

export interface VerifyTaskResult {
  success: boolean;
  vcode?: string;
  isIdempotent?: boolean;
  verificationId?: string;
  verifiedAt?: number;
  campaignId?: string;
  workerId?: string;
  error?: string;
}

export interface StoredVerificationRecord {
  id: string;
  campaignId: string;
  workerId: string;
  vcode: string;
  hash: string;
  taskId?: string;
  completionProof?: string;
  verifiedAt: number;
  clientIp?: string;
  status: 'verified';
}

// In-memory fallback cache for development/offline testing if Firestore is unavailable
const memoryVerificationStore = new Map<string, StoredVerificationRecord>();

// Pre-approved Bear Money campaigns that can issue Microworkers VCODEs
const SUPPORTED_CAMPAIGN_IDS = new Set([
  'a928cdi22135',
  'camp_bm_visit_ad_01',
  'camp_bear_881',
  'camp_test_001',
]);

export class TaskVerificationService {
  /**
   * Generates a deterministic document ID for campaign & worker combination.
   */
  public static getVerificationDocId(campaignId: string, workerId: string): string {
    const cleanCamp = campaignId.trim().toLowerCase();
    const cleanWorker = workerId.trim().toLowerCase();
    return `${cleanCamp}_${cleanWorker}`;
  }

  /**
   * Validates whether a campaign is active and eligible for Bear Money task verification.
   */
  public static async isCampaignSupported(campaignId: string): Promise<boolean> {
    const cleanId = campaignId.trim();
    if (SUPPORTED_CAMPAIGN_IDS.has(cleanId)) {
      return true;
    }

    try {
      const details = await microworkersClient.getCampaignDetails(cleanId);
      if (details && (details.status === 'RUNNING' || details.status === 'ACTIVE')) {
        return true;
      }
    } catch {
      // Ignore
    }

    // Check Firestore active campaigns
    try {
      const db = getAdminFirestore();
      const doc = await db.collection('campaigns').doc(cleanId).get();
      if (doc.exists && doc.data()?.status === 'APPROVED') {
        return true;
      }
    } catch {
      // Ignore
    }

    return false;
  }

  /**
   * Performs idempotent verification of a Microworkers task and issues a valid VCODE.
   *
   * Crucial Architecture Guarantees:
   * 1. Validates campaign support and completion proof.
   * 2. Checks for prior verification to guarantee idempotency (same campaign+worker returns identical VCODE).
   * 3. Persists record into 'microworkers_verifications' Firestore collection.
   * 4. STRICT SEPARATION: Does NOT mutate Bear Money Honey Coins or the internal financial ledger.
   */
  public static async verifyTaskAndIssueVcode(
    params: VerifyTaskRequest
  ): Promise<VerifyTaskResult> {
    const { campaignId, workerId, taskId, completionProof, clientIp } = params;

    // 1. Validate identifiers
    const validation = VcodeService.validateIdentifiers(campaignId, workerId);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const cleanCampaign = campaignId.trim();
    const cleanWorker = workerId.trim();
    const docId = this.getVerificationDocId(cleanCampaign, cleanWorker);

    // 2. Validate campaign eligibility
    const supported = await this.isCampaignSupported(cleanCampaign);
    if (!supported) {
      return {
        success: false,
        error: `Campaign "${cleanCampaign}" is not a recognized or active Bear Money campaign.`,
      };
    }

    // 3. Validate completion proof
    // Tasks must demonstrate genuine execution or submission token
    if (!completionProof || completionProof.trim().length < 3) {
      return {
        success: false,
        error: 'Task completion proof token or verification hash is required before issuing VCODE.',
      };
    }

    // 4. Idempotency Check (Check Firestore first, then in-memory cache)
    try {
      const db = getAdminFirestore();
      const existingDoc = await db.collection('microworkers_verifications').doc(docId).get();

      if (existingDoc.exists) {
        const data = existingDoc.data() as StoredVerificationRecord;
        return {
          success: true,
          isIdempotent: true,
          vcode: data.vcode,
          verificationId: docId,
          verifiedAt: data.verifiedAt,
          campaignId: data.campaignId,
          workerId: data.workerId,
        };
      }
    } catch (firestoreErr) {
      console.warn('[TaskVerificationService] Firestore lookup warning, checking memory store:', (firestoreErr as Error).message);
      if (memoryVerificationStore.has(docId)) {
        const mem = memoryVerificationStore.get(docId)!;
        return {
          success: true,
          isIdempotent: true,
          vcode: mem.vcode,
          verificationId: docId,
          verifiedAt: mem.verifiedAt,
          campaignId: mem.campaignId,
          workerId: mem.workerId,
        };
      }
    }

    // 5. Generate official VCODE
    const vcodeResult: VcodeGenerationResult = VcodeService.generateVcode(cleanCampaign, cleanWorker);

    const record: StoredVerificationRecord = {
      id: docId,
      campaignId: cleanCampaign,
      workerId: cleanWorker,
      vcode: vcodeResult.vcode,
      hash: vcodeResult.hash,
      taskId: taskId?.trim(),
      completionProof: completionProof?.trim(),
      verifiedAt: vcodeResult.generatedAt,
      clientIp,
      status: 'verified',
    };

    // 6. Persist verification record
    try {
      const db = getAdminFirestore();
      await db.collection('microworkers_verifications').doc(docId).set(record);
    } catch (persistErr) {
      console.warn('[TaskVerificationService] Firestore persist warning, saving to memory:', (persistErr as Error).message);
    }

    // Always update memory store as fast cache
    memoryVerificationStore.set(docId, record);

    return {
      success: true,
      isIdempotent: false,
      vcode: record.vcode,
      verificationId: docId,
      verifiedAt: record.verifiedAt,
      campaignId: cleanCampaign,
      workerId: cleanWorker,
    };
  }

  /**
   * Retrieves an existing verification record by campaign and worker ID.
   */
  public static async getVerificationRecord(
    campaignId: string,
    workerId: string
  ): Promise<StoredVerificationRecord | null> {
    const docId = this.getVerificationDocId(campaignId, workerId);

    try {
      const db = getAdminFirestore();
      const doc = await db.collection('microworkers_verifications').doc(docId).get();
      if (doc.exists) {
        return doc.data() as StoredVerificationRecord;
      }
    } catch {
      // Fallback to memory store
    }

    return memoryVerificationStore.get(docId) || null;
  }
}
