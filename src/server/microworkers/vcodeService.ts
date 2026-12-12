import crypto from 'crypto';

export interface VcodeGenerationResult {
  vcode: string;
  campaignId: string;
  workerId: string;
  hash: string;
  generatedAt: number;
}

export class VcodeService {
  /**
   * Retrieves the configured VCODE secret key from server environment.
   * Never exposed to frontend or logged.
   */
  public static getVcodeSecret(): string {
    const secret = process.env.MICROWORKERS_VCODE_SECRET;
    if (secret && secret.trim().length > 0) {
      return secret.trim();
    }
    // Safe placeholder for development when environment variable has not been configured
    return 'PLACEHOLDER_VCODE_SECRET_DEV_ONLY';
  }

  /**
   * Validates campaign and worker IDs according to Microworkers identifiers format.
   */
  public static validateIdentifiers(campaignId: string, workerId: string): { valid: boolean; error?: string } {
    if (!campaignId || typeof campaignId !== 'string') {
      return { valid: false, error: 'Campaign ID is required and must be a string' };
    }
    if (!workerId || typeof workerId !== 'string') {
      return { valid: false, error: 'Worker ID is required and must be a string' };
    }

    const trimmedCampaign = campaignId.trim();
    const trimmedWorker = workerId.trim();

    if (trimmedCampaign.length === 0 || trimmedCampaign.length > 128) {
      return { valid: false, error: 'Campaign ID length must be between 1 and 128 characters' };
    }
    if (trimmedWorker.length === 0 || trimmedWorker.length > 128) {
      return { valid: false, error: 'Worker ID length must be between 1 and 128 characters' };
    }

    // Permitted characters: alphanumeric, hyphens, underscores
    const idRegex = /^[a-zA-Z0-9_\-]+$/;
    if (!idRegex.test(trimmedCampaign)) {
      return { valid: false, error: 'Campaign ID contains invalid characters. Only alphanumeric, dashes and underscores allowed.' };
    }
    if (!idRegex.test(trimmedWorker)) {
      return { valid: false, error: 'Worker ID contains invalid characters. Only alphanumeric, dashes and underscores allowed.' };
    }

    return { valid: true };
  }

  /**
   * Generates the official Basic Campaign VCODE:
   * Formula: "mw-" + SHA256(CampaignID + WorkerID + VCODE_SECRET)
   *
   * @param campaignId Unique Microworkers campaign identifier
   * @param workerId Unique Microworkers worker identifier
   * @param explicitSecret Optional secret override (primarily used for deterministic unit tests)
   */
  public static generateVcode(
    campaignId: string,
    workerId: string,
    explicitSecret?: string
  ): VcodeGenerationResult {
    const validation = this.validateIdentifiers(campaignId, workerId);
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid campaign or worker identifier');
    }

    const cleanCampaign = campaignId.trim();
    const cleanWorker = workerId.trim();
    const secret = explicitSecret !== undefined ? explicitSecret : this.getVcodeSecret();

    // Basic Campaign VCODE concatenation
    const payloadToHash = cleanCampaign + cleanWorker + secret;
    const hash = crypto.createHash('sha256').update(payloadToHash, 'utf8').digest('hex');
    const vcode = `mw-${hash}`;

    return {
      vcode,
      campaignId: cleanCampaign,
      workerId: cleanWorker,
      hash,
      generatedAt: Date.now(),
    };
  }

  /**
   * Verifies whether a submitted candidate VCODE matches the expected hash for a given campaign and worker.
   */
  public static verifyVcode(
    campaignId: string,
    workerId: string,
    candidateVcode: string,
    explicitSecret?: string
  ): boolean {
    if (!candidateVcode || typeof candidateVcode !== 'string') {
      return false;
    }
    try {
      const generated = this.generateVcode(campaignId, workerId, explicitSecret);
      // Timing-safe comparison to prevent side-channel timing attacks
      const expectedBuf = Buffer.from(generated.vcode, 'utf8');
      const candidateBuf = Buffer.from(candidateVcode.trim(), 'utf8');

      if (expectedBuf.length !== candidateBuf.length) {
        return false;
      }
      return crypto.timingSafeEqual(expectedBuf, candidateBuf);
    } catch {
      return false;
    }
  }
}
