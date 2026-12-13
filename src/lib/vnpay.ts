import crypto from 'crypto';

export interface VnpayConfig {
  tmnCode: string;
  hashSecret: string;
  vnpUrl: string;
  returnUrl: string;
  isConfigured: boolean;
}

export interface CreateVnpayUrlParams {
  invoiceId: string;
  invoiceCode: string;
  amountVnd: number;
  orderInfo: string;
  ipAddr: string;
  now?: Date;
  config?: Partial<VnpayConfig>;
}

/**
 * Resolve VNPay Sandbox / Production configuration from environment variables.
 */
export function getVnpayConfig(override?: Partial<VnpayConfig>): VnpayConfig {
  const envTmn = process.env.VNPAY_TMN_CODE?.trim() || '';
  const envSecret = process.env.VNPAY_HASH_SECRET?.trim() || '';
  const baseUrl = process.env.NEXTAUTH_URL?.trim() || 'http://localhost:3000';

  const tmnCode = override?.tmnCode ?? envTmn;
  const hashSecret = override?.hashSecret ?? envSecret;
  const vnpUrl =
    override?.vnpUrl ??
    (process.env.VNPAY_URL?.trim() || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html');
  const returnUrl =
    override?.returnUrl ??
    (process.env.VNPAY_RETURN_URL?.trim() || `${baseUrl}/api/payments/vnpay/return`);

  return {
    tmnCode,
    hashSecret,
    vnpUrl,
    returnUrl,
    isConfigured: Boolean(tmnCode && hashSecret),
  };
}

/**
 * Format date to VNPay yyyyMMddHHmmss in Asia/Ho_Chi_Minh (+07:00).
 */
export function formatVnpayDate(date: Date = new Date()): string {
  const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(vnTime.getUTCFullYear()) +
    pad(vnTime.getUTCMonth() + 1) +
    pad(vnTime.getUTCDate()) +
    pad(vnTime.getUTCHours()) +
    pad(vnTime.getUTCMinutes()) +
    pad(vnTime.getUTCSeconds())
  );
}

/**
 * Sort object keys alphabetically and URL-encode values per VNPay v2.1.0 spec.
 */
export function buildSortedVnpayQuery(params: Record<string, string | number | undefined>): string {
  const sortedKeys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort();

  return sortedKeys
    .map((key) => {
      const encodedKey = encodeURIComponent(key);
      const encodedVal = encodeURIComponent(String(params[key])).replace(/%20/g, '+');
      return `${encodedKey}=${encodedVal}`;
    })
    .join('&');
}

/**
 * Compute HMAC-SHA512 signature for VNPay query string.
 */
export function signVnpayData(signData: string, hashSecret: string): string {
  return crypto.createHmac('sha512', hashSecret).update(Buffer.from(signData, 'utf-8')).digest('hex');
}

/**
 * Generate a signed VNPay Sandbox payment URL and transaction reference.
 */
export function createVnpayPaymentUrl(params: CreateVnpayUrlParams): {
  paymentUrl: string;
  txnRef: string;
  signData: string;
  secureHash: string;
} {
  const cfg = getVnpayConfig(params.config);
  if (!cfg.tmnCode || !cfg.hashSecret) {
    throw new Error('VNPAY_TMN_CODE và VNPAY_HASH_SECRET chưa được cấu hình');
  }

  const now = params.now || new Date();
  const createDate = formatVnpayDate(now);
  const expireDate = formatVnpayDate(new Date(now.getTime() + 15 * 60 * 1000));
  const txnRef = `${params.invoiceId}__${Date.now()}`;

  const vnpParams: Record<string, string | number> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: cfg.tmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: params.orderInfo,
    vnp_OrderType: 'billpayment',
    vnp_Amount: Math.round(params.amountVnd * 100),
    vnp_ReturnUrl: cfg.returnUrl,
    vnp_IpAddr: params.ipAddr || '127.0.0.1',
    vnp_CreateDate: createDate,
    vnp_ExpireDate: expireDate,
  };

  const signData = buildSortedVnpayQuery(vnpParams);
  const secureHash = signVnpayData(signData, cfg.hashSecret);
  const paymentUrl = `${cfg.vnpUrl}?${signData}&vnp_SecureHash=${secureHash}`;

  return { paymentUrl, txnRef, signData, secureHash };
}

/**
 * Verify VNPay ReturnURL / IPN signature using constant-time comparison.
 */
export function verifyVnpaySignature(
  queryParams: Record<string, string | undefined>,
  hashSecret: string
): boolean {
  const receivedHash = queryParams.vnp_SecureHash;
  if (!receivedHash || !hashSecret) return false;

  const filtered: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(queryParams)) {
    if (key === 'vnp_SecureHash' || key === 'vnp_SecureHashType') continue;
    if (key.startsWith('vnp_')) {
      filtered[key] = value;
    }
  }

  const signData = buildSortedVnpayQuery(filtered);
  const expectedHash = signVnpayData(signData, hashSecret);

  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), 'utf-8');
  const expectedBuf = Buffer.from(expectedHash.toLowerCase(), 'utf-8');
  if (receivedBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(receivedBuf, expectedBuf);
}

/**
 * Extract invoiceId from our `${invoiceId}__${timestamp}` vnp_TxnRef format.
 */
export function extractInvoiceIdFromTxnRef(txnRef: string | undefined): string | null {
  if (!txnRef) return null;
  const idx = txnRef.indexOf('__');
  if (idx <= 0) return txnRef;
  return txnRef.slice(0, idx);
}
