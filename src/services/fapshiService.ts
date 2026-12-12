/**
 * Bear Money — Fapshi Payment Gateway Client Service
 * Official Cameroon MTN Mobile Money & Orange Money integration for subscriptions.
 * Works seamlessly with backend API /api/fapshi and client credentials.
 */

export interface FapshiCredentials {
  apiUser: string;
  apiKey: string;
  baseUrl: string;
}

export interface FapshiInitiateResponse {
  success: boolean;
  transId?: string;
  link?: string;
  status?: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'EXPIRED';
  message?: string;
  externalId?: string;
  error?: string;
}

export interface FapshiStatusResponse {
  success: boolean;
  transId: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'EXPIRED';
  amount?: number;
  financialTransactionId?: string;
  error?: string;
}

const STORAGE_KEY_FAPSHI_API_USER = 'bear_money_fapshi_api_user';
const STORAGE_KEY_FAPSHI_API_KEY = 'bear_money_fapshi_api_key';
const STORAGE_KEY_FAPSHI_BASE_URL = 'bear_money_fapshi_base_url';

class FapshiService {
  private apiUser: string = '';
  private apiKey: string = '';
  private baseUrl: string = 'https://live.fapshi.com';

  constructor() {
    this.loadFromStorage();
    this.syncFromBackend();
  }

  private loadFromStorage() {
    try {
      const u = localStorage.getItem(STORAGE_KEY_FAPSHI_API_USER);
      const k = localStorage.getItem(STORAGE_KEY_FAPSHI_API_KEY);
      const b = localStorage.getItem(STORAGE_KEY_FAPSHI_BASE_URL);
      if (u) this.apiUser = u;
      if (k) this.apiKey = k;
      if (b) this.baseUrl = b;
    } catch {
      // Local storage not available
    }
  }

  public async syncFromBackend(): Promise<boolean> {
    try {
      const res = await fetch('/api/fapshi/config');
      if (res.ok) {
        const data = await res.json();
        if (data.baseUrl) this.baseUrl = data.baseUrl;
        return data.isConfigured || Boolean(this.apiKey && this.apiUser);
      }
    } catch {
      // Offline or direct dev mode
    }
    return Boolean(this.apiKey && this.apiUser);
  }

  public getCredentials(): FapshiCredentials {
    return {
      apiUser: this.apiUser,
      apiKey: this.apiKey,
      baseUrl: this.baseUrl,
    };
  }

  public isConfigured(): boolean {
    return Boolean(this.apiUser && this.apiKey);
  }

  public async saveCredentials(apiUser: string, apiKey: string, baseUrl: string = 'https://live.fapshi.com') {
    this.apiUser = apiUser.trim();
    this.apiKey = apiKey.trim();
    this.baseUrl = baseUrl.trim() || 'https://live.fapshi.com';

    try {
      localStorage.setItem(STORAGE_KEY_FAPSHI_API_USER, this.apiUser);
      localStorage.setItem(STORAGE_KEY_FAPSHI_API_KEY, this.apiKey);
      localStorage.setItem(STORAGE_KEY_FAPSHI_BASE_URL, this.baseUrl);
    } catch {
      // localStorage fallback
    }

    // Sync to backend
    try {
      await fetch('/api/fapshi/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiUser: this.apiUser,
          apiKey: this.apiKey,
          baseUrl: this.baseUrl,
        }),
      });
    } catch (err) {
      console.warn('[Fapshi] Failed to sync credentials to server:', err);
    }
  }

  /**
   * Initiate direct mobile money payment (push USSD to user's MTN or Orange phone)
   */
  public async directPay(params: {
    amount: number;
    phone: string;
    medium?: 'MTN' | 'ORANGE';
    userId: string;
    plan: string;
  }): Promise<FapshiInitiateResponse> {
    try {
      const response = await fetch('/api/fapshi/direct-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: params.amount,
          phone: params.phone,
          medium: params.medium,
          userId: params.userId,
          message: `Bear Money ${params.plan} Subscription (${params.amount} XAF)`,
          externalId: `bm_sub_${params.plan.toLowerCase()}_${Date.now()}`,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        // If backend says credentials missing and client has them locally, push them
        if (data?.needsConfig && this.isConfigured()) {
          await this.saveCredentials(this.apiUser, this.apiKey, this.baseUrl);
          return this.directPay(params);
        }
        return {
          success: false,
          error: data?.error || 'Failed to dispatch mobile money prompt.',
        };
      }

      return {
        success: true,
        transId: data.transId,
        status: data.status || 'PENDING',
        message: data.message,
        externalId: data.externalId,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Network error communicating with Fapshi',
      };
    }
  }

  /**
   * Initiate hosted checkout link on Fapshi (for deposits, subscriptions, or campaigns)
   */
  public async initiateHostedPay(params: {
    amount: number;
    userId: string;
    email?: string;
    plan?: string;
    purpose?: 'subscription' | 'deposit' | 'campaign';
    customMessage?: string;
    customExternalId?: string;
  }): Promise<FapshiInitiateResponse> {
    try {
      const purpose = params.purpose || (params.plan ? 'subscription' : 'deposit');
      const message =
        params.customMessage ||
        (purpose === 'deposit'
          ? `Bear Money Deposit (${params.amount} XAF)`
          : purpose === 'campaign'
          ? `Bear Money Campaign Payment (${params.amount} XAF)`
          : `Bear Money ${params.plan || 'Plan'} Subscription (${params.amount} XAF)`);

      const externalId =
        params.customExternalId ||
        `bm_${purpose}_${Date.now()}`;

      const response = await fetch('/api/fapshi/initiate-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: params.amount,
          email: params.email,
          userId: params.userId,
          message,
          externalId,
          redirectUrl: window.location.origin,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        if (data?.needsConfig && this.isConfigured()) {
          await this.saveCredentials(this.apiUser, this.apiKey, this.baseUrl);
          return this.initiateHostedPay(params);
        }
        return {
          success: false,
          error: data?.error || 'Failed to initiate hosted checkout on Fapshi.',
        };
      }

      return {
        success: true,
        link: data.link,
        transId: data.transId,
        message: data.message,
        externalId: data.externalId,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Network error communicating with Fapshi',
      };
    }
  }

  /**
   * Initiate hosted checkout link on Fapshi specifically for user withdrawals
   * Uses dedicated withdrawal credentials (API user: 826afa41-1f50-4c78-a75f-4f6b8e7884f5)
   */
  public async initiateWithdrawalCheckout(params: {
    amount: number;
    userId: string;
    email?: string;
    customMessage?: string;
    customExternalId?: string;
  }): Promise<FapshiInitiateResponse> {
    try {
      const response = await fetch('/api/fapshi/initiate-withdrawal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: params.amount,
          email: params.email,
          userId: params.userId,
          message: params.customMessage || `Bear Money Withdrawal (${params.amount} XAF)`,
          externalId: params.customExternalId || `bm_wth_${Date.now()}`,
          redirectUrl: window.location.origin,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'Failed to initiate withdrawal checkout on Fapshi.',
        };
      }

      return {
        success: true,
        link: data.link,
        transId: data.transId,
        message: data.message,
        externalId: data.externalId,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Network error communicating with Fapshi withdrawal service',
      };
    }
  }

  /**
   * Check withdrawal transaction status
   */
  public async checkWithdrawalStatus(transId: string): Promise<FapshiStatusResponse> {
    try {
      const response = await fetch(`/api/fapshi/withdrawal-status/${encodeURIComponent(transId)}`);
      const data = await response.json().catch(() => null);

      if (!response.ok || !data) {
        return {
          success: false,
          transId,
          status: 'PENDING',
          error: data?.error || 'Failed to check withdrawal status',
        };
      }

      return {
        success: true,
        transId: data.transId,
        status: data.status,
        amount: data.amount,
        financialTransactionId: data.financialTransactionId,
      };
    } catch (err: any) {
      return {
        success: false,
        transId,
        status: 'PENDING',
        error: err?.message || 'Network error checking withdrawal status',
      };
    }
  }

  /**
   * Check payment status
   */
  public async checkStatus(transId: string): Promise<FapshiStatusResponse> {
    try {
      const response = await fetch(`/api/fapshi/payment-status/${encodeURIComponent(transId)}`);
      const data = await response.json().catch(() => null);

      if (!response.ok || !data) {
        return {
          success: false,
          transId,
          status: 'PENDING',
          error: data?.error || 'Failed to check status',
        };
      }

      return {
        success: true,
        transId: data.transId,
        status: data.status,
        amount: data.amount,
        financialTransactionId: data.financialTransactionId,
      };
    } catch (err: any) {
      return {
        success: false,
        transId,
        status: 'PENDING',
        error: err?.message || 'Network error',
      };
    }
  }

  /**
   * Polls Fapshi transaction until SUCCESSFUL or timed out
   */
  public async pollStatus(
    transId: string,
    onStatusChange?: (status: string) => void,
    maxWaitSeconds: number = 60
  ): Promise<boolean> {
    const start = Date.now();
    const intervalMs = 3000;

    while (Date.now() - start < maxWaitSeconds * 1000) {
      const res = await this.checkStatus(transId);
      if (res.success) {
        if (onStatusChange) onStatusChange(res.status);
        if (res.status === 'SUCCESSFUL') {
          return true;
        }
        if (res.status === 'FAILED' || res.status === 'EXPIRED') {
          return false;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    return false;
  }

  /**
   * Disburse payout directly to user via Fapshi payout API
   */
  public async sendPayout(params: {
    amount: number;
    phone?: string;
    email?: string;
    medium?: 'mobile money' | 'orange money' | 'fapshi';
    name?: string;
    userId: string;
    message?: string;
    externalId?: string;
  }): Promise<{
    success: boolean;
    transId?: string;
    status?: string;
    message?: string;
    error?: string;
  }> {
    try {
      const response = await fetch('/api/fapshi/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'Failed to dispatch payout via Fapshi',
        };
      }

      return {
        success: true,
        transId: data.transId,
        status: data.status,
        message: data.message,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Network error communicating with Fapshi payout service',
      };
    }
  }
}

export const fapshiService = new FapshiService();
