/**
 * Microworkers Official API v2 Client
 * Grounded in authoritative documentation:
 * - Base URL: https://ttv.microworkers.com/api/v2
 * - Header: MicroworkersApiKey: <KEY>
 * - Confirmed operations: Account info, campaigns retrieval, campaign details.
 */

export interface MicroworkersAccountInfo {
  id?: string;
  email?: string;
  name?: string;
  balance?: number;
  currency?: string;
  isEmployer?: boolean;
  status?: string;
  raw?: unknown;
}

export interface MicroworkersCampaign {
  id: string;
  name: string;
  title?: string;
  payment: number;
  status: string;
  category?: string;
  slotsTotal?: number;
  slotsAvailable?: number;
  raw?: unknown;
}

export class MicroworkersClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(apiKey?: string, baseUrl?: string) {
    this.apiKey = apiKey || process.env.MICROWORKERS_API_KEY || 'PLACEHOLDER_MICROWORKERS_API_KEY';
    this.baseUrl = baseUrl || process.env.MICROWORKERS_API_BASE_URL || 'https://ttv.microworkers.com/api/v2';
  }

  /**
   * Checks whether a live API key has been configured (not placeholder).
   */
  public hasConfiguredApiKey(): boolean {
    return (
      Boolean(this.apiKey) &&
      this.apiKey.trim().length > 0 &&
      !this.apiKey.includes('PLACEHOLDER')
    );
  }

  private getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'MicroworkersApiKey': this.apiKey,
      'Authorization': `Bearer ${this.apiKey}`,
    };
  }

  /**
   * Confirmed endpoint: GET /api/v2/accounts/me
   * Retrieves authenticated employer profile and account balance.
   */
  public async getAccountInfo(): Promise<MicroworkersAccountInfo> {
    if (!this.hasConfiguredApiKey()) {
      return {
        id: 'acc_mw_demo_mode',
        email: 'employer@bearmoney.internal',
        name: 'Bear Money Employer Account (Placeholder Mode)',
        balance: 150.0,
        currency: 'USD',
        status: 'demo_placeholder',
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/accounts/me`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Microworkers API returned HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      return {
        id: data.id || data.account_id,
        email: data.email,
        name: data.name || data.fullname,
        balance: typeof data.balance === 'number' ? data.balance : parseFloat(data.balance || '0'),
        currency: data.currency || 'USD',
        status: data.status || 'ACTIVE',
        raw: data,
      };
    } catch (err: unknown) {
      console.warn('[MicroworkersClient] getAccountInfo error:', (err as Error).message);
      throw err;
    }
  }

  /**
   * Confirmed endpoint: GET /api/v2/campaigns
   * Lists campaigns associated with the employer.
   */
  public async getCampaigns(): Promise<MicroworkersCampaign[]> {
    if (!this.hasConfiguredApiKey()) {
      // Return predefined active Bear Money campaigns for local testing
      return [
        {
          id: 'a928cdi22135',
          name: 'Bear Money Signup & First Micro-Task Verification',
          title: 'Bear Money Platform Verification',
          payment: 0.25,
          status: 'RUNNING',
          category: 'Promotion',
          slotsTotal: 1000,
          slotsAvailable: 480,
        },
        {
          id: 'camp_bm_visit_ad_01',
          name: 'Visit Partner Website & Explore Features',
          title: 'Partner Visit & Ad Engagement',
          payment: 0.15,
          status: 'RUNNING',
          category: 'Website Visit',
          slotsTotal: 500,
          slotsAvailable: 215,
        },
      ];
    }

    try {
      const response = await fetch(`${this.baseUrl}/campaigns`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Microworkers API returned HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const list = Array.isArray(data) ? data : (data.campaigns || data.items || []);
      return list.map((c: any) => ({
        id: String(c.id || c.campaign_id),
        name: c.name || c.title || 'Microworkers Campaign',
        payment: typeof c.payment === 'number' ? c.payment : parseFloat(c.payment || '0'),
        status: c.status || 'ACTIVE',
        category: c.category,
        slotsTotal: c.slots_total,
        slotsAvailable: c.slots_available,
        raw: c,
      }));
    } catch (err: unknown) {
      console.warn('[MicroworkersClient] getCampaigns error:', (err as Error).message);
      throw err;
    }
  }

  /**
   * Confirmed endpoint: GET /api/v2/campaigns/{id}
   * Retrieves single campaign status.
   */
  public async getCampaignDetails(campaignId: string): Promise<MicroworkersCampaign | null> {
    const cleanId = campaignId.trim();
    if (!this.hasConfiguredApiKey()) {
      const campaigns = await this.getCampaigns();
      return campaigns.find((c) => c.id === cleanId) || null;
    }

    try {
      const response = await fetch(`${this.baseUrl}/campaigns/${encodeURIComponent(cleanId)}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(`Microworkers API returned HTTP ${response.status}`);
      }

      const c = await response.json();
      return {
        id: String(c.id || c.campaign_id || cleanId),
        name: c.name || c.title,
        payment: typeof c.payment === 'number' ? c.payment : parseFloat(c.payment || '0'),
        status: c.status || 'ACTIVE',
        category: c.category,
        raw: c,
      };
    } catch (err: unknown) {
      console.warn('[MicroworkersClient] getCampaignDetails error:', (err as Error).message);
      throw err;
    }
  }
}

export const microworkersClient = new MicroworkersClient();
