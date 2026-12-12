/**
 * Payment Provider Abstraction Layer
 * Decouples Bear Money's withdrawal accounting and reward engine from specific payment gateways.
 * Future integration for Airtm or other providers can plug in directly without altering core rules.
 */

export interface PayoutRequestPayload {
  withdrawalId: string;
  userId: string;
  grossCoins: number;
  feeCoins: number;
  netCoins: number;
  grossUsd: number;
  feeUsd: number;
  netUsd: number;
  destinationAccount: string;
  method: string;
}

export interface PayoutProviderResponse {
  success: boolean;
  providerReference: string;
  status: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED';
  rawResponse?: Record<string, unknown>;
  errorMessage?: string;
}

export interface PaymentProvider {
  name: string;
  createPayout(payload: PayoutRequestPayload): Promise<PayoutProviderResponse>;
  getPayoutStatus(providerReference: string): Promise<PayoutProviderResponse>;
  cancelPayout(providerReference: string): Promise<boolean>;
  handlePayoutCallback?(payload: Record<string, unknown>): Promise<void>;
}

/**
 * Standard simulated/adapter provider ready for Airtm / External Webhooks
 */
export class DefaultAirtmPaymentProvider implements PaymentProvider {
  public name = 'Airtm / Universal Provider Adapter';

  public async createPayout(payload: PayoutRequestPayload): Promise<PayoutProviderResponse> {
    // Generate deterministic provider transaction reference
    const ref = `AIRTM-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    return {
      success: true,
      providerReference: ref,
      status: 'PROCESSING',
      rawResponse: {
        method: payload.method,
        netUsd: payload.netUsd,
        destination: payload.destinationAccount,
      },
    };
  }

  public async getPayoutStatus(providerReference: string): Promise<PayoutProviderResponse> {
    return {
      success: true,
      providerReference,
      status: 'PAID',
    };
  }

  public async cancelPayout(providerReference: string): Promise<boolean> {
    return true;
  }
}

export const activePaymentProvider: PaymentProvider = new DefaultAirtmPaymentProvider();
