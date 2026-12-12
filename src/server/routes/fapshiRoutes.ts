import { Router, Request, Response } from 'express';

export const fapshiRouter = Router();

// In-memory credential config with environment fallback for Collection/Deposits
let fapshiConfig = {
  apiUser: process.env.FAPSHI_API_USER || '',
  apiKey: process.env.FAPSHI_API_KEY || '',
  baseUrl: process.env.FAPSHI_BASE_URL || 'https://live.fapshi.com',
};

// Dedicated credential config for Payout / Disbursement service
let fapshiPayoutConfig = {
  apiUser: process.env.FAPSHI_PAYOUT_API_USER || '826afa41-1f50-4c78-a75f-4f6b8e7884f5',
  apiKey: process.env.FAPSHI_PAYOUT_API_KEY || 'FAK_295a56038d9525fe66ae1e911fa80fc1',
  baseUrl: process.env.FAPSHI_PAYOUT_BASE_URL || 'https://live.fapshi.com',
};

/**
 * GET /api/fapshi/config
 * Check if Fapshi credentials are configured
 */
fapshiRouter.get('/config', (_req: Request, res: Response) => {
  const isConfigured = Boolean(
    fapshiConfig.apiUser &&
    fapshiConfig.apiKey &&
    !fapshiConfig.apiUser.includes('YOUR_FAPSHI') &&
    !fapshiConfig.apiKey.includes('YOUR_FAPSHI')
  );

  const isPayoutConfigured = Boolean(
    fapshiPayoutConfig.apiUser &&
    fapshiPayoutConfig.apiKey
  );

  res.json({
    isConfigured,
    apiUser: fapshiConfig.apiUser ? `${fapshiConfig.apiUser.slice(0, 4)}***` : '',
    hasApiKey: Boolean(fapshiConfig.apiKey),
    baseUrl: fapshiConfig.baseUrl,
    isPayoutConfigured,
    payoutApiUser: fapshiPayoutConfig.apiUser ? `${fapshiPayoutConfig.apiUser.slice(0, 4)}***` : '',
  });
});

/**
 * POST /api/fapshi/config
 * Update Fapshi credentials dynamically
 */
fapshiRouter.post('/config', (req: Request, res: Response) => {
  const { apiUser, apiKey, baseUrl } = req.body;

  if (typeof apiUser === 'string') {
    fapshiConfig.apiUser = apiUser.trim();
  }
  if (typeof apiKey === 'string') {
    fapshiConfig.apiKey = apiKey.trim();
  }
  if (typeof baseUrl === 'string' && baseUrl.trim()) {
    fapshiConfig.baseUrl = baseUrl.trim();
  }

  const isConfigured = Boolean(
    fapshiConfig.apiUser &&
    fapshiConfig.apiKey &&
    !fapshiConfig.apiUser.includes('YOUR_FAPSHI') &&
    !fapshiConfig.apiKey.includes('YOUR_FAPSHI')
  );

  res.json({
    success: true,
    message: 'Fapshi credentials updated successfully.',
    isConfigured,
    baseUrl: fapshiConfig.baseUrl,
  });
});

/**
 * POST /api/fapshi/initiate-pay
 * Initiates hosted checkout on Fapshi for MTN MoMo & Orange Money
 */
fapshiRouter.post('/initiate-pay', async (req: Request, res: Response) => {
  try {
    const { amount, email, userId, externalId, redirectUrl, message } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid payment amount' });
    }

    if (!fapshiConfig.apiUser || !fapshiConfig.apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Fapshi API credentials not configured. Please provide FAPSHI_API_USER and FAPSHI_API_KEY.',
        needsConfig: true,
      });
    }

    const payload = {
      amount: Math.round(Number(amount)),
      email: email || 'user@bearmoney.app',
      userId: userId || 'usr_bear_anonymous',
      externalId: externalId || `bm_sub_${Date.now()}`,
      redirectUrl: redirectUrl || '',
      message: message || `Bear Money Subscription (${amount} XAF)`,
    };

    const targetUrl = `${fapshiConfig.baseUrl.replace(/\/$/, '')}/initiate-pay`;

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        apiuser: fapshiConfig.apiUser,
        apikey: fapshiConfig.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      const errMsg = data?.message || `Fapshi error: ${response.status} ${response.statusText}`;
      return res.status(response.status || 500).json({
        success: false,
        error: errMsg,
        details: data,
      });
    }

    return res.json({
      success: true,
      link: data.link,
      transId: data.transId,
      message: data.message || 'Payment initiated successfully',
      externalId: payload.externalId,
    });
  } catch (err: any) {
    console.error('[Fapshi initiate-pay error]', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to initiate Fapshi payment',
    });
  }
});

/**
 * POST /api/fapshi/direct-pay
 * Sends direct USSD payment prompt to MTN Mobile Money or Orange Money phone
 */
fapshiRouter.post('/direct-pay', async (req: Request, res: Response) => {
  try {
    const { amount, phone, medium, userId, externalId, message } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid payment amount' });
    }

    if (!phone) {
      return res.status(400).json({ success: false, error: 'Phone number is required for direct mobile money payment' });
    }

    if (!fapshiConfig.apiUser || !fapshiConfig.apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Fapshi API credentials not configured. Please provide FAPSHI_API_USER and FAPSHI_API_KEY.',
        needsConfig: true,
      });
    }

    // Clean Cameroon phone format: e.g. "237673101882" or "673101882"
    let cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('237') && cleanPhone.length === 12) {
      cleanPhone = cleanPhone.slice(3);
    }

    const payload = {
      amount: Math.round(Number(amount)),
      phone: cleanPhone,
      medium: medium || undefined,
      userId: userId || 'usr_bear_anonymous',
      externalId: externalId || `bm_sub_${Date.now()}`,
      message: message || `Bear Money Subscription (${amount} XAF)`,
    };

    const targetUrl = `${fapshiConfig.baseUrl.replace(/\/$/, '')}/direct-pay`;

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        apiuser: fapshiConfig.apiUser,
        apikey: fapshiConfig.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      const errMsg = data?.message || `Fapshi error: ${response.status} ${response.statusText}`;
      return res.status(response.status || 500).json({
        success: false,
        error: errMsg,
        details: data,
      });
    }

    return res.json({
      success: true,
      transId: data.transId,
      status: data.status || 'PENDING',
      message: data.message || 'Payment prompt dispatched to your phone',
      externalId: payload.externalId,
    });
  } catch (err: any) {
    console.error('[Fapshi direct-pay error]', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to dispatch direct mobile payment',
    });
  }
});

/**
 * GET /api/fapshi/payment-status/:transId
 * Checks status of a Fapshi transaction
 */
fapshiRouter.get('/payment-status/:transId', async (req: Request, res: Response) => {
  try {
    const { transId } = req.params;

    if (!transId) {
      return res.status(400).json({ success: false, error: 'Transaction ID is required' });
    }

    if (!fapshiConfig.apiUser || !fapshiConfig.apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Fapshi API credentials not configured',
      });
    }

    const targetUrl = `${fapshiConfig.baseUrl.replace(/\/$/, '')}/payment-status/${encodeURIComponent(transId)}`;

    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        apiuser: fapshiConfig.apiUser,
        apikey: fapshiConfig.apiKey,
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      return res.status(response.status || 500).json({
        success: false,
        error: data?.message || 'Failed to fetch payment status from Fapshi',
      });
    }

    // Fapshi returns status: "SUCCESSFUL" | "FAILED" | "PENDING" | "EXPIRED"
    return res.json({
      success: true,
      transId: data.transId || transId,
      status: data.status,
      amount: data.amount,
      financialTransactionId: data.financialTransactionId,
      dateInitiated: data.dateInitiated,
    });
  } catch (err: any) {
    console.error('[Fapshi status error]', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to check Fapshi transaction status',
    });
  }
});

/**
 * POST /api/fapshi/initiate-withdrawal
 * Initiates hosted checkout redirect on Fapshi for user withdrawal using dedicated withdrawal credentials
 * (API user key: 826afa41-1f50-4c78-a75f-4f6b8e7884f5, Live API: FAK_295a56038d9525fe66ae1e911fa80fc1)
 */
fapshiRouter.post('/initiate-withdrawal', async (req: Request, res: Response) => {
  try {
    const { amount, email, userId, externalId, redirectUrl, message } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid withdrawal amount' });
    }

    if (!fapshiPayoutConfig.apiUser || !fapshiPayoutConfig.apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Fapshi Withdrawal API credentials not configured',
      });
    }

    const payload = {
      amount: Math.round(Number(amount)),
      email: email || 'user@bearmoney.app',
      userId: userId || 'usr_bear_withdrawal',
      externalId: externalId || `bm_wth_${Date.now()}`,
      redirectUrl: redirectUrl || '',
      message: message || `Bear Money Withdrawal Cashout (${amount} XAF)`,
    };

    const targetUrl = `${fapshiPayoutConfig.baseUrl.replace(/\/$/, '')}/initiate-pay`;

    console.log(`[Fapshi Withdrawal Checkout] Request to ${targetUrl}`, {
      amount: payload.amount,
      externalId: payload.externalId,
    });

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        apiuser: fapshiPayoutConfig.apiUser,
        apikey: fapshiPayoutConfig.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      const errMsg = data?.message || `Fapshi error: ${response.status} ${response.statusText}`;
      console.warn('[Fapshi initiate-withdrawal warning]', response.status, data);
      return res.status(response.status || 500).json({
        success: false,
        error: errMsg,
        details: data,
      });
    }

    return res.json({
      success: true,
      link: data.link,
      transId: data.transId,
      message: data.message || 'Withdrawal checkout initiated successfully',
      externalId: payload.externalId,
    });
  } catch (err: any) {
    console.error('[Fapshi initiate-withdrawal error]', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to initiate Fapshi withdrawal checkout',
    });
  }
});

/**
 * GET /api/fapshi/withdrawal-status/:transId
 * Checks status of a withdrawal transaction on Fapshi
 */
fapshiRouter.get('/withdrawal-status/:transId', async (req: Request, res: Response) => {
  try {
    const { transId } = req.params;

    if (!transId) {
      return res.status(400).json({ success: false, error: 'Transaction ID is required' });
    }

    if (!fapshiPayoutConfig.apiUser || !fapshiPayoutConfig.apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Fapshi Withdrawal API credentials not configured',
      });
    }

    const targetUrl = `${fapshiPayoutConfig.baseUrl.replace(/\/$/, '')}/payment-status/${encodeURIComponent(transId)}`;

    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        apiuser: fapshiPayoutConfig.apiUser,
        apikey: fapshiPayoutConfig.apiKey,
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      return res.status(response.status || 500).json({
        success: false,
        error: data?.message || 'Failed to check withdrawal status on Fapshi',
      });
    }

    return res.json({
      success: true,
      transId: data.transId || transId,
      status: data.status,
      amount: data.amount,
      financialTransactionId: data.financialTransactionId,
      dateInitiated: data.dateInitiated,
    });
  } catch (err: any) {
    console.error('[Fapshi withdrawal-status error]', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to check Fapshi withdrawal status',
    });
  }
});

/**
 * POST /api/fapshi/payout
 * Disburse cashout directly to user's MTN Mobile Money, Orange Money, or Fapshi account
 * Uses dedicated Fapshi Disbursement API credentials.
 */
fapshiRouter.post('/payout', async (req: Request, res: Response) => {
  try {
    const { amount, phone, email, medium, name, userId, externalId, message } = req.body;

    if (!amount || Number(amount) < 100) {
      return res.status(400).json({
        success: false,
        error: 'Minimum payout amount is 100 XAF',
      });
    }

    if (!fapshiPayoutConfig.apiUser || !fapshiPayoutConfig.apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Fapshi Payout API credentials not configured',
      });
    }

    let cleanPhone = (phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('237') && cleanPhone.length === 12) {
      cleanPhone = cleanPhone.slice(3);
    }

    const payload: any = {
      amount: Math.round(Number(amount)),
      userId: userId || 'usr_bear_payout',
      externalId: externalId || `bm_payout_${Date.now()}`,
      message: message || `Bear Money Payout Withdrawal (${amount} XAF)`,
    };

    if (medium) {
      payload.medium = medium;
    }

    if (medium === 'fapshi') {
      if (!email) {
        return res.status(400).json({ success: false, error: 'Email is required for Fapshi account payout' });
      }
      payload.email = email.trim();
    } else {
      if (!cleanPhone) {
        return res.status(400).json({ success: false, error: 'Phone number is required for Mobile Money payout' });
      }
      payload.phone = cleanPhone;
      if (email) payload.email = email.trim();
    }

    if (name) payload.name = name.trim();

    const targetUrl = `${fapshiPayoutConfig.baseUrl.replace(/\/$/, '')}/payout`;

    console.log(`[Fapshi Payout Request] to ${targetUrl}`, {
      amount: payload.amount,
      phone: payload.phone ? `${payload.phone.slice(0, 3)}***` : undefined,
      medium: payload.medium,
    });

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        apiuser: fapshiPayoutConfig.apiUser,
        apikey: fapshiPayoutConfig.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      const errMsg = data?.message || `Fapshi Payout Error: ${response.status} ${response.statusText}`;
      console.error('[Fapshi Payout Failed]', response.status, data);
      return res.status(response.status || 500).json({
        success: false,
        error: errMsg,
        details: data,
      });
    }

    console.log('[Fapshi Payout Dispatched Successfully]', data);

    return res.json({
      success: true,
      transId: data.transId,
      status: data.status || 'SUCCESSFUL',
      message: data.message || 'Disbursement dispatched successfully via Fapshi',
      externalId: payload.externalId,
    });
  } catch (err: any) {
    console.error('[Fapshi payout exception]', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to dispatch payout via Fapshi',
    });
  }
});

/**
 * POST /api/fapshi/webhook
 * Webhook callback receiver
 */
fapshiRouter.post('/webhook', (req: Request, res: Response) => {
  const event = req.body;
  console.log('[Fapshi Webhook Received]', event);
  res.status(200).json({ received: true });
});
